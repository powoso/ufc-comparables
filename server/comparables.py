"""
Historical Comparables Engine for UFC Fight Analysis.

Given two fighters with statistical profiles, finds past UFC fights where
the matchup dynamics were most similar — similar differentials in reach,
striking volume, accuracy, grappling, defense, and experience level.

The similarity metric uses z-score normalized Euclidean distance across
a matchup "fingerprint" vector of stat differentials.
"""

import sqlite3
from dataclasses import dataclass
from pathlib import Path

import numpy as np

DB_PATH = Path(__file__).parent / "ufc_fights.db"

# Dimensions of the matchup fingerprint and their relative importance.
# Higher weight = more influence on similarity score.
FEATURE_WEIGHTS = {
    "reach_diff":   1.5,   # physical reach advantage
    "slpm_diff":    1.2,   # striking volume gap
    "str_acc_diff": 1.0,   # striking precision gap
    "sapm_diff":    0.8,   # damage absorption gap
    "str_def_diff": 1.0,   # striking defense gap
    "td_avg_diff":  1.3,   # takedown threat gap
    "td_acc_diff":  0.8,   # takedown accuracy gap
    "td_def_diff":  1.5,   # takedown defense gap (key for style matchups)
    "sub_avg_diff":  1.0,  # submission threat gap
    "elo_diff":     0.7,   # skill level gap (lower weight to avoid overfit to ELO)
    "exp_diff":     0.5,   # experience gap (fight count)
}

FEATURE_NAMES = list(FEATURE_WEIGHTS.keys())


@dataclass
class FighterProfile:
    """Statistical profile for a fighter."""
    name: str
    reach: float | None = None     # inches
    slpm: float | None = None      # sig strikes landed per minute
    str_acc: float | None = None   # striking accuracy %
    sapm: float | None = None      # sig strikes absorbed per minute
    str_def: float | None = None   # striking defense %
    td_avg: float | None = None    # takedowns per 15 min
    td_acc: float | None = None    # takedown accuracy %
    td_def: float | None = None    # takedown defense %
    sub_avg: float | None = None   # submissions per 15 min
    elo: float | None = None       # current ELO rating
    fights: int | None = None      # total fight count


@dataclass
class ComparableFight:
    """A historical fight that's similar to the target matchup."""
    event_name: str
    event_date: str
    fighter_a: str
    fighter_b: str
    winner: str | None
    method: str
    method_detail: str
    weight_class: str
    is_title_fight: bool
    finish_round: int | None
    distance: float               # similarity distance (lower = more similar)
    similarity_pct: float         # similarity as 0-100%
    fingerprint: dict             # the matchup fingerprint for this fight
    # Which side maps to the "A" role in the target matchup
    a_is_fighter_a: bool


def _compute_fingerprint(a: FighterProfile, b: FighterProfile) -> dict[str, float | None]:
    """Compute the matchup fingerprint: stat differentials (A - B)."""
    def diff(va, vb):
        if va is None or vb is None:
            return None
        return va - vb

    return {
        "reach_diff":   diff(a.reach, b.reach),
        "slpm_diff":    diff(a.slpm, b.slpm),
        "str_acc_diff": diff(a.str_acc, b.str_acc),
        "sapm_diff":    diff(a.sapm, b.sapm),
        "str_def_diff": diff(a.str_def, b.str_def),
        "td_avg_diff":  diff(a.td_avg, b.td_avg),
        "td_acc_diff":  diff(a.td_acc, b.td_acc),
        "td_def_diff":  diff(a.td_def, b.td_def),
        "sub_avg_diff": diff(a.sub_avg, b.sub_avg),
        "elo_diff":     diff(a.elo, b.elo),
        "exp_diff":     diff(float(a.fights) if a.fights else None,
                             float(b.fights) if b.fights else None),
    }


def _load_fighter_profile(conn: sqlite3.Connection, name: str,
                          elo_type: str = "unified") -> FighterProfile | None:
    """Load a fighter's profile from the database."""
    row = conn.execute(
        """SELECT f.id, f.name, fs.reach_inches, fs.slpm, fs.str_acc, fs.sapm,
                  fs.str_def, fs.td_avg, fs.td_acc, fs.td_def, fs.sub_avg,
                  ce.rating, ce.fights_count
           FROM fighters f
           LEFT JOIN fighter_stats fs ON fs.fighter_id = f.id
           LEFT JOIN current_elo ce ON ce.fighter_id = f.id AND ce.elo_type = ?
           WHERE f.name = ?""",
        (elo_type, name),
    ).fetchone()

    if not row:
        return None

    return FighterProfile(
        name=row[1], reach=row[2], slpm=row[3], str_acc=row[4],
        sapm=row[5], str_def=row[6], td_avg=row[7], td_acc=row[8],
        td_def=row[9], sub_avg=row[10], elo=row[11], fights=row[12],
    )


def _load_historical_fights(conn: sqlite3.Connection,
                                 weight_class: str | None = None,
                                 min_date: str | None = None) -> list[dict]:
    """Load historical fights efficiently — pre-loads all stats, joins in Python.

    Avoids expensive correlated subqueries by doing bulk lookups.
    """
    # Load all fighter stats into memory
    stats_rows = conn.execute(
        """SELECT f.name, fs.reach_inches, fs.slpm, fs.str_acc, fs.sapm,
                  fs.str_def, fs.td_avg, fs.td_acc, fs.td_def, fs.sub_avg
           FROM fighter_stats fs
           JOIN fighters f ON f.id = fs.fighter_id"""
    ).fetchall()
    stats_by_name = {}
    for r in stats_rows:
        stats_by_name[r[0]] = {
            "reach": r[1], "slpm": r[2], "str_acc": r[3], "sapm": r[4],
            "str_def": r[5], "td_avg": r[6], "td_acc": r[7],
            "td_def": r[8], "sub_avg": r[9],
        }

    # Load ELO history into a dict: (fighter_name, fight_id) -> elo_before
    elo_rows = conn.execute(
        """SELECT f.name, eh.fight_id, eh.elo_before
           FROM elo_history eh
           JOIN fighters f ON f.id = eh.fighter_id
           WHERE eh.elo_type = 'unified'"""
    ).fetchall()
    elo_by_fight = {}
    for r in elo_rows:
        elo_by_fight[(r[0], r[1])] = r[2]

    # Count fights per fighter up to each date (cumulative experience)
    # Build from elo_history sorted by date
    exp_rows = conn.execute(
        """SELECT f.name, eh.fight_date, eh.fight_id
           FROM elo_history eh
           JOIN fighters f ON f.id = eh.fighter_id
           WHERE eh.elo_type = 'unified'
           ORDER BY f.name, eh.fight_date ASC, eh.id ASC"""
    ).fetchall()
    # exp_at_fight[(name, fight_id)] = fight count at that point
    exp_at_fight = {}
    cur_name = None
    count = 0
    for r in exp_rows:
        if r[0] != cur_name:
            cur_name = r[0]
            count = 0
        count += 1
        exp_at_fight[(r[0], r[2])] = count

    # Load fights
    wc_clause = "AND fi.weight_class = ?" if weight_class else ""
    date_clause = "AND fi.event_date >= ?" if min_date else ""
    params = []
    if weight_class:
        params.append(weight_class)
    if min_date:
        params.append(min_date)

    fight_rows = conn.execute(
        f"""SELECT fi.id, fi.event_name, fi.event_date, fi.weight_class,
                   fi.is_title_fight, fi.method, fi.method_detail,
                   fi.finish_round, fi.result,
                   fa.name as fighter_a_name, fb.name as fighter_b_name
            FROM fights fi
            JOIN fighters fa ON fa.id = fi.fighter_a_id
            JOIN fighters fb ON fb.id = fi.fighter_b_id
            WHERE fi.result IN ('win_a', 'draw')
            {wc_clause}
            {date_clause}
            ORDER BY fi.event_date DESC""",
        params,
    ).fetchall()

    fights = []
    for r in fight_rows:
        fid = r[0]
        a_name, b_name = r[9], r[10]

        # Skip fights where either fighter lacks stats
        a_stats = stats_by_name.get(a_name)
        b_stats = stats_by_name.get(b_name)
        if not a_stats or not b_stats:
            continue

        a_elo = elo_by_fight.get((a_name, fid))
        b_elo = elo_by_fight.get((b_name, fid))
        a_exp = exp_at_fight.get((a_name, fid))
        b_exp = exp_at_fight.get((b_name, fid))

        fights.append({
            "fight_id": fid, "event_name": r[1], "event_date": r[2],
            "weight_class": r[3], "is_title_fight": bool(r[4]),
            "method": r[5], "method_detail": r[6],
            "finish_round": r[7], "result": r[8],
            "fighter_a_name": a_name, "fighter_b_name": b_name,
            "a": FighterProfile(
                name=a_name, elo=a_elo, fights=a_exp, **a_stats,
            ),
            "b": FighterProfile(
                name=b_name, elo=b_elo, fights=b_exp, **b_stats,
            ),
        })

    return fights


def find_comparables(
    fighter_a: str | FighterProfile,
    fighter_b: str | FighterProfile,
    *,
    top_n: int = 10,
    weight_class: str | None = None,
    same_class_only: bool = False,
    min_date: str | None = None,
    db_path: str | Path = DB_PATH,
) -> dict:
    """
    Find historical UFC fights with similar matchup dynamics.

    Args:
        fighter_a: Fighter name (str) or FighterProfile with stats.
        fighter_b: Fighter name (str) or FighterProfile with stats.
        top_n: Number of comparables to return.
        weight_class: Target weight class (used if same_class_only=True).
        same_class_only: Only compare against fights in the same weight class.
        min_date: Only consider fights after this date (YYYY-MM-DD).
        db_path: Path to the SQLite database.

    Returns:
        {
            "target": {fingerprint, fighter_a, fighter_b},
            "comparables": [ComparableFight, ...],
            "summary": {a_wins, b_wins, draws, finish_rate, ...},
        }
    """
    conn = sqlite3.connect(db_path)
    conn.row_factory = None  # use tuples for speed

    # Resolve fighter profiles
    if isinstance(fighter_a, str):
        conn2 = sqlite3.connect(db_path)
        conn2.row_factory = sqlite3.Row
        profile_a = _load_fighter_profile(conn2, fighter_a)
        conn2.close()
        if not profile_a:
            conn.close()
            raise ValueError(f"Fighter not found: {fighter_a!r}")
        fighter_a = profile_a

    if isinstance(fighter_b, str):
        conn2 = sqlite3.connect(db_path)
        conn2.row_factory = sqlite3.Row
        profile_b = _load_fighter_profile(conn2, fighter_b)
        conn2.close()
        if not profile_b:
            conn.close()
            raise ValueError(f"Fighter not found: {fighter_b!r}")
        fighter_b = profile_b

    # Compute target matchup fingerprint
    target_fp = _compute_fingerprint(fighter_a, fighter_b)

    # Load historical fights
    wc_filter = weight_class if same_class_only else None
    historical = _load_historical_fights(conn, weight_class=wc_filter, min_date=min_date)
    conn.close()

    if not historical:
        return {
            "target": {"fingerprint": target_fp, "fighter_a": fighter_a.name,
                       "fighter_b": fighter_b.name},
            "comparables": [],
            "summary": {},
        }

    # Build fingerprint vectors for all historical fights (both orientations)
    # For each fight, we try both (A vs B) and (B vs A) to find the best match
    # since the "role" assignment (striker vs grappler) should match the target.
    target_vec = np.array([target_fp.get(f, 0.0) or 0.0 for f in FEATURE_NAMES])
    weight_vec = np.array([FEATURE_WEIGHTS[f] for f in FEATURE_NAMES])

    # Compute all fingerprints and find which features have valid data
    valid_features = [i for i, f in enumerate(FEATURE_NAMES)
                      if target_fp.get(f) is not None]

    if not valid_features:
        return {
            "target": {"fingerprint": target_fp, "fighter_a": fighter_a.name,
                       "fighter_b": fighter_b.name},
            "comparables": [],
            "summary": {"error": "No valid stat dimensions to compare on"},
        }

    # Collect all fingerprints for normalization
    all_fps_ab = []  # (A-B orientation)
    all_fps_ba = []  # (B-A orientation)
    for fight in historical:
        fp_ab = _compute_fingerprint(fight["a"], fight["b"])
        fp_ba = _compute_fingerprint(fight["b"], fight["a"])
        all_fps_ab.append(fp_ab)
        all_fps_ba.append(fp_ba)

    # Build numpy arrays for vectorized computation
    n = len(historical)
    mat_ab = np.zeros((n, len(FEATURE_NAMES)))
    mat_ba = np.zeros((n, len(FEATURE_NAMES)))

    for i, (fp_ab, fp_ba) in enumerate(zip(all_fps_ab, all_fps_ba)):
        for j, f in enumerate(FEATURE_NAMES):
            mat_ab[i, j] = fp_ab.get(f, 0.0) or 0.0
            mat_ba[i, j] = fp_ba.get(f, 0.0) or 0.0

    # Compute z-score normalization parameters from ALL historical fingerprints
    all_mat = np.vstack([mat_ab, mat_ba])
    means = np.mean(all_mat, axis=0)
    stds = np.std(all_mat, axis=0)
    stds[stds == 0] = 1.0  # avoid division by zero

    # Normalize everything
    norm_target = (target_vec - means) / stds
    norm_ab = (mat_ab - means) / stds
    norm_ba = (mat_ba - means) / stds

    # Apply feature weights
    norm_target_w = norm_target * weight_vec
    norm_ab_w = norm_ab * weight_vec
    norm_ba_w = norm_ba * weight_vec

    # Mask to only valid features (where target has data)
    mask = np.zeros(len(FEATURE_NAMES))
    mask[valid_features] = 1.0

    # Compute weighted Euclidean distance for both orientations
    diff_ab = (norm_ab_w - norm_target_w) * mask
    diff_ba = (norm_ba_w - norm_target_w) * mask
    dist_ab = np.sqrt(np.sum(diff_ab ** 2, axis=1))
    dist_ba = np.sqrt(np.sum(diff_ba ** 2, axis=1))

    # For each fight, take the orientation with the smaller distance
    candidates = []
    for i, fight in enumerate(historical):
        if dist_ab[i] <= dist_ba[i]:
            best_dist = dist_ab[i]
            a_is_fighter_a = True
            fp = all_fps_ab[i]
        else:
            best_dist = dist_ba[i]
            a_is_fighter_a = False
            fp = all_fps_ba[i]

        candidates.append((best_dist, i, a_is_fighter_a, fp))

    # Sort by distance and take top N
    candidates.sort(key=lambda x: x[0])
    top_candidates = candidates[:top_n]

    # Convert distance to similarity percentage (inverse exponential)
    max_dist = candidates[-1][0] if candidates else 1.0
    if max_dist == 0:
        max_dist = 1.0

    comparables = []
    for dist, idx, a_is_a, fp in top_candidates:
        fight = historical[idx]
        # Similarity: 100% at distance 0, decays exponentially
        sim_pct = 100.0 * np.exp(-dist / (max_dist * 0.3))

        # Determine winner name
        if fight["result"] == "win_a":
            winner = fight["fighter_a_name"]
        elif fight["result"] == "draw":
            winner = None
        else:
            winner = None

        comparables.append(ComparableFight(
            event_name=fight["event_name"],
            event_date=fight["event_date"],
            fighter_a=fight["fighter_a_name"] if a_is_a else fight["fighter_b_name"],
            fighter_b=fight["fighter_b_name"] if a_is_a else fight["fighter_a_name"],
            winner=winner,
            method=fight["method"] or "",
            method_detail=fight["method_detail"] or "",
            weight_class=fight["weight_class"] or "",
            is_title_fight=fight["is_title_fight"],
            finish_round=fight["finish_round"],
            distance=round(float(dist), 4),
            similarity_pct=round(float(sim_pct), 1),
            fingerprint={k: round(v, 2) if v is not None else None
                         for k, v in fp.items()},
            a_is_fighter_a=a_is_a,
        ))

    # Generate summary statistics
    summary = _compute_summary(comparables, fighter_a.name, fighter_b.name)

    return {
        "target": {
            "fingerprint": {k: round(v, 2) if v is not None else None
                           for k, v in target_fp.items()},
            "fighter_a": fighter_a.name,
            "fighter_b": fighter_b.name,
        },
        "comparables": comparables,
        "summary": summary,
    }


def _compute_summary(comparables: list[ComparableFight],
                     target_a: str, target_b: str) -> dict:
    """Compute aggregate stats from comparable fights."""
    if not comparables:
        return {}

    total = len(comparables)
    # "A-role wins" = the fighter in the same role as target fighter A won
    a_role_wins = 0
    b_role_wins = 0
    draws = 0
    finishes = 0
    methods = {}

    for c in comparables:
        if c.winner is None:
            draws += 1
        elif c.winner == c.fighter_a:
            a_role_wins += 1
        else:
            b_role_wins += 1

        if c.method in ("KO/TKO", "SUB"):
            finishes += 1

        methods[c.method] = methods.get(c.method, 0) + 1

    return {
        "total": total,
        "a_role_wins": a_role_wins,
        "b_role_wins": b_role_wins,
        "draws": draws,
        "a_role_win_pct": round(a_role_wins / total * 100, 1),
        "b_role_win_pct": round(b_role_wins / total * 100, 1),
        "finish_rate": round(finishes / total * 100, 1),
        "methods": methods,
        "interpretation": _build_interpretation(
            target_a, target_b, a_role_wins, b_role_wins, draws, total, methods,
        ),
    }


def _build_interpretation(a_name: str, b_name: str, a_wins: int, b_wins: int,
                          draws: int, total: int, methods: dict) -> str:
    """Build a natural-language interpretation of the comparables."""
    parts = []

    # Win rate insight
    if a_wins > b_wins:
        parts.append(
            f"In {a_wins} of {total} similar matchups, the fighter in the "
            f"{a_name} role (comparable statistical profile) won."
        )
    elif b_wins > a_wins:
        parts.append(
            f"In {b_wins} of {total} similar matchups, the fighter in the "
            f"{b_name} role (comparable statistical profile) won."
        )
    else:
        parts.append(f"Similar matchups were evenly split ({a_wins}-{b_wins}).")

    # Method breakdown
    top_method = max(methods, key=methods.get) if methods else None
    if top_method:
        count = methods[top_method]
        parts.append(f"Most common outcome: {top_method} ({count}/{total}).")

    # Finish rate
    finish_ct = methods.get("KO/TKO", 0) + methods.get("SUB", 0)
    if finish_ct > total * 0.5:
        parts.append(f"High finish rate ({finish_ct}/{total}) — these matchups tend to produce stoppages.")

    return " ".join(parts)


def format_comparables(result: dict) -> str:
    """Format comparables result as a readable text table."""
    lines = []
    target = result["target"]
    comps = result["comparables"]
    summary = result["summary"]

    lines.append(f"{'═' * 80}")
    lines.append(f"  HISTORICAL COMPARABLES: {target['fighter_a']} vs {target['fighter_b']}")
    lines.append(f"{'═' * 80}")

    # Target fingerprint
    fp = target["fingerprint"]
    fp_parts = [f"{k.replace('_diff', '')}: {v:+.1f}" for k, v in fp.items()
                if v is not None]
    lines.append(f"  Matchup fingerprint (A - B): {', '.join(fp_parts)}")
    lines.append(f"{'─' * 80}")

    if not comps:
        lines.append("  No comparable fights found.")
        return "\n".join(lines)

    # Table header
    lines.append(f"  {'#':<3} {'Sim%':>5} {'Date':<12} {'Fighter A':<22} {'Fighter B':<22} {'Winner':<15} {'Method'}")
    lines.append(f"  {'─' * 76}")

    for i, c in enumerate(comps, 1):
        winner_str = c.winner or "Draw"
        title_marker = " 🏆" if c.is_title_fight else ""
        lines.append(
            f"  {i:<3} {c.similarity_pct:>4.0f}% {c.event_date:<12} "
            f"{c.fighter_a:<22} {c.fighter_b:<22} {winner_str:<15} "
            f"{c.method}{title_marker}"
        )

    # Summary
    lines.append(f"{'─' * 80}")
    if summary:
        lines.append(f"  A-role wins: {summary['a_role_wins']}/{summary['total']} "
                      f"({summary['a_role_win_pct']}%)")
        lines.append(f"  B-role wins: {summary['b_role_wins']}/{summary['total']} "
                      f"({summary['b_role_win_pct']}%)")
        lines.append(f"  Finish rate: {summary['finish_rate']}%")
        lines.append(f"  Methods: {summary['methods']}")
        lines.append(f"\n  {summary.get('interpretation', '')}")

    lines.append(f"{'═' * 80}")
    return "\n".join(lines)
