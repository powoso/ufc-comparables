import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";

function SimilarityBadge({ pct }) {
  let color, bg, border;
  if (pct >= 85) {
    color = "text-win-green"; bg = "bg-win-green/10"; border = "border-win-green/30";
  } else if (pct >= 70) {
    color = "text-ufc-gold"; bg = "bg-ufc-gold/10"; border = "border-ufc-gold/30";
  } else {
    color = "text-fight-light"; bg = "bg-fight-dark"; border = "border-fight-border";
  }

  return (
    <span className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded ${bg} ${color} border ${border}`}>
      {Math.round(pct)}% match
    </span>
  );
}

function MethodBadge({ method }) {
  const colors = {
    "KO/TKO": "bg-ufc-red/15 text-ufc-red border-ufc-red/30",
    "SUB": "bg-ufc-blue-light/15 text-ufc-blue-light border-ufc-blue-light/30",
    "U-DEC": "bg-fight-dark text-fight-light border-fight-border",
    "S-DEC": "bg-fight-dark text-fight-gray border-fight-border",
    "M-DEC": "bg-fight-dark text-fight-gray border-fight-border",
    "DQ": "bg-fight-dark text-fight-gray border-fight-border",
  };
  const cls = colors[method] || "bg-fight-dark text-fight-gray border-fight-border";

  return (
    <span className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded border ${cls}`}>
      {method}
    </span>
  );
}

function WinnerIndicator({ isWinner, corner }) {
  if (!isWinner) return null;
  const color = corner === "a" ? "text-ufc-red" : "text-ufc-blue-light";
  return (
    <svg className={`w-3 h-3 ${color} shrink-0`} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}

export default function ComparableCard({ comp, index, targetA, targetB }) {
  const [expanded, setExpanded] = useState(false);

  const winnerIsA = comp.winner === comp.fighter_a;
  const winnerIsB = comp.winner === comp.fighter_b;
  const isDraw = !comp.winner;

  return (
    <div className="bg-fight-card border border-fight-border rounded-xl overflow-hidden hover:border-fight-gray/30 transition-colors">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-3 text-left hover:bg-fight-card-hover transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3">
          {/* Rank */}
          <span className="text-xs font-mono text-fight-gray w-5 shrink-0 text-right">
            {index}
          </span>

          {/* Similarity */}
          <SimilarityBadge pct={comp.similarity_pct} />

          {/* Fighters */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <WinnerIndicator isWinner={winnerIsA} corner="a" />
            <span className={`text-sm font-heading uppercase truncate ${winnerIsA ? "text-white font-bold" : "text-fight-light"}`}>
              {comp.fighter_a}
            </span>
            <span className="text-[10px] text-fight-gray font-mono shrink-0">vs</span>
            <WinnerIndicator isWinner={winnerIsB} corner="b" />
            <span className={`text-sm font-heading uppercase truncate ${winnerIsB ? "text-white font-bold" : "text-fight-light"}`}>
              {comp.fighter_b}
            </span>
          </div>

          {/* Method + Title */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <MethodBadge method={comp.method} />
            {comp.is_title_fight && (
              <span className="text-ufc-gold text-xs">&#9733;</span>
            )}
          </div>

          {/* Date */}
          <span className="text-[10px] font-mono text-fight-gray shrink-0 hidden md:block">
            {comp.event_date}
          </span>

          {/* Chevron */}
          <motion.svg
            animate={{ rotate: expanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            className="w-3.5 h-3.5 text-fight-gray shrink-0"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          >
            <path d="M19 9l-7 7-7-7" />
          </motion.svg>
        </div>
      </button>

      {/* Expanded detail */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-0">
              <div className="h-px bg-fight-border mb-3" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Fight details */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase tracking-widest text-fight-gray w-16">Event</span>
                    <span className="text-xs text-fight-light">{comp.event_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase tracking-widest text-fight-gray w-16">Date</span>
                    <span className="text-xs text-fight-light font-mono">{comp.event_date}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase tracking-widest text-fight-gray w-16">Division</span>
                    <span className="text-xs text-fight-light">{comp.weight_class}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase tracking-widest text-fight-gray w-16">Winner</span>
                    <span className={`text-xs font-semibold ${isDraw ? "text-draw-gray" : "text-win-green"}`}>
                      {comp.winner || "Draw"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase tracking-widest text-fight-gray w-16">Method</span>
                    <span className="text-xs text-fight-light">
                      {comp.method}{comp.method_detail ? ` (${comp.method_detail})` : ""}
                      {comp.finish_round ? ` R${comp.finish_round}` : ""}
                    </span>
                  </div>
                </div>

                {/* Role mapping */}
                <div className="bg-fight-dark rounded-lg p-3 border border-fight-border">
                  <h5 className="text-[9px] uppercase tracking-widest text-fight-gray mb-2">Role Mapping</h5>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-ufc-red font-mono font-semibold">{targetA.split(" ").pop()}</span>
                      <svg className="w-3 h-3 text-fight-gray" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                      <span className="text-white">{comp.fighter_a}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-ufc-blue-light font-mono font-semibold">{targetB.split(" ").pop()}</span>
                      <svg className="w-3 h-3 text-fight-gray" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                      <span className="text-white">{comp.fighter_b}</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-fight-gray mt-2 leading-relaxed">
                    {comp.fighter_a} had a similar statistical profile to {targetA},
                    while {comp.fighter_b} matched the {targetB} role.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
