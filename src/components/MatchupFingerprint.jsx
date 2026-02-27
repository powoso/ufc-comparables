import { useRef } from "react";
import { motion, useInView } from "motion/react";

const AXES = [
  { key: "reach_diff", label: "Reach", short: "RCH" },
  { key: "slpm_diff", label: "Striking Volume", short: "SLpM" },
  { key: "str_acc_diff", label: "Strike Accuracy", short: "ACC" },
  { key: "str_def_diff", label: "Strike Defense", short: "DEF" },
  { key: "td_avg_diff", label: "Takedown Rate", short: "TD" },
  { key: "td_def_diff", label: "TD Defense", short: "TDD" },
  { key: "sub_avg_diff", label: "Submissions", short: "SUB" },
  { key: "elo_diff", label: "ELO Gap", short: "ELO" },
];

// Normalization ranges (approximate real-world max differentials)
const NORM_RANGES = {
  reach_diff: 12,
  slpm_diff: 5,
  str_acc_diff: 30,
  str_def_diff: 30,
  td_avg_diff: 5,
  td_def_diff: 50,
  sub_avg_diff: 2,
  elo_diff: 400,
};

export default function MatchupFingerprint({ fingerprint, fighterA, fighterB }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-30px" });

  const cx = 140;
  const cy = 130;
  const maxR = 90;
  const numAxes = AXES.length;

  // Compute normalized values (0 to 1 scale, where 0.5 = even)
  const values = AXES.map(({ key }) => {
    const raw = fingerprint[key];
    if (raw == null) return 0.5;
    const range = NORM_RANGES[key] || 1;
    return Math.max(0.05, Math.min(0.95, 0.5 + (raw / range) * 0.5));
  });

  // Compute polygon points
  const getPoint = (index, value) => {
    const angle = (Math.PI * 2 * index) / numAxes - Math.PI / 2;
    const r = value * maxR;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  };

  const polygonPoints = values.map((v, i) => getPoint(i, v).join(",")).join(" ");
  const gridLevels = [0.25, 0.5, 0.75, 1.0];

  // Determine which side each axis favors
  const getAxisColor = (key) => {
    const raw = fingerprint[key];
    if (raw == null) return "#2a2a2a";
    if (Math.abs(raw) < 0.01) return "#8a8a8a";
    return raw > 0 ? "#d20a0a" : "#3b82f6";
  };

  return (
    <div ref={ref} className="bg-fight-card border border-fight-border rounded-xl p-4 md:p-5">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-[10px] uppercase tracking-widest text-fight-gray">Matchup Profile</h4>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-ufc-red" />
            <span className="text-fight-gray">{fighterA.split(" ").pop()} advantage</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-ufc-blue-light" />
            <span className="text-fight-gray">{fighterB.split(" ").pop()} advantage</span>
          </span>
        </div>
      </div>

      <svg viewBox="0 0 280 260" className="w-full max-w-xs mx-auto">
        {/* Grid rings */}
        {gridLevels.map((level) => (
          <polygon
            key={level}
            points={AXES.map((_, i) => getPoint(i, level).join(",")).join(" ")}
            fill="none"
            stroke="#2a2a2a"
            strokeWidth={level === 0.5 ? "1" : "0.5"}
            strokeDasharray={level === 0.5 ? "none" : "2,2"}
          />
        ))}

        {/* Axis lines */}
        {AXES.map((_, i) => {
          const [ex, ey] = getPoint(i, 1);
          return (
            <line key={i} x1={cx} y1={cy} x2={ex} y2={ey} stroke="#1a1a1a" strokeWidth="0.5" />
          );
        })}

        {/* Data polygon */}
        <motion.polygon
          points={
            isInView
              ? polygonPoints
              : AXES.map((_, i) => getPoint(i, 0.5).join(",")).join(" ")
          }
          fill="rgba(210, 10, 10, 0.12)"
          stroke="#d20a0a"
          strokeWidth="1.5"
          initial={false}
          animate={{
            points: isInView
              ? polygonPoints
              : AXES.map((_, i) => getPoint(i, 0.5).join(",")).join(" "),
          }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
        />

        {/* Data points */}
        {values.map((v, i) => {
          const [px, py] = getPoint(i, v);
          return (
            <motion.circle
              key={i}
              r="3"
              fill={getAxisColor(AXES[i].key)}
              stroke="#0a0a0a"
              strokeWidth="1.5"
              initial={{ cx, cy, opacity: 0 }}
              animate={isInView ? { cx: px, cy: py, opacity: 1 } : {}}
              transition={{ duration: 0.6, delay: 0.3 + i * 0.05 }}
            />
          );
        })}

        {/* Labels */}
        {AXES.map((axis, i) => {
          const [lx, ly] = getPoint(i, 1.2);
          return (
            <text
              key={axis.key}
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              className="text-[9px] font-mono"
              fill={getAxisColor(axis.key)}
            >
              {axis.short}
            </text>
          );
        })}

        {/* Center dot */}
        <circle cx={cx} cy={cy} r="2" fill="#2a2a2a" />
      </svg>

      {/* Stat values */}
      <div className="grid grid-cols-4 gap-2 mt-3">
        {AXES.map(({ key, label }) => {
          const raw = fingerprint[key];
          if (raw == null) return null;
          const color = raw > 0 ? "text-ufc-red" : raw < 0 ? "text-ufc-blue-light" : "text-fight-gray";
          return (
            <div key={key} className="text-center">
              <span className={`text-xs font-mono font-semibold ${color}`}>
                {raw > 0 ? "+" : ""}{typeof raw === 'number' ? raw.toFixed(1) : raw}
              </span>
              <p className="text-[9px] text-fight-gray mt-0.5 leading-tight">{label}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
