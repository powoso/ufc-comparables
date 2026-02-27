import { useRef } from "react";
import { motion, useInView } from "motion/react";

function WinRateRing({ pct, label, color, delay = 0 }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  const r = 36;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - pct / 100);

  return (
    <div ref={ref} className="flex flex-col items-center">
      <div className="relative w-20 h-20">
        <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
          <circle cx="40" cy="40" r={r} fill="none" stroke="#1a1a1a" strokeWidth="6" />
          <motion.circle
            cx="40" cy="40" r={r}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={isInView ? { strokeDashoffset: dashOffset } : {}}
            transition={{ duration: 1, ease: "easeOut", delay }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.span
            className="text-lg font-mono font-bold text-white"
            initial={{ opacity: 0 }}
            animate={isInView ? { opacity: 1 } : {}}
            transition={{ delay: delay + 0.5 }}
          >
            {pct}%
          </motion.span>
        </div>
      </div>
      <span className="text-[10px] text-fight-gray mt-1.5 text-center leading-tight">{label}</span>
    </div>
  );
}

function MethodBar({ method, count, total, delay }) {
  const pct = (count / total) * 100;
  const colors = {
    "KO/TKO": "bg-ufc-red",
    "SUB": "bg-ufc-blue-light",
    "U-DEC": "bg-fight-gray",
    "S-DEC": "bg-fight-gray/60",
    "M-DEC": "bg-fight-gray/40",
  };
  const color = colors[method] || "bg-fight-border";

  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-fight-gray w-14 text-right font-mono shrink-0">{method}</span>
      <div className="flex-1 h-2 bg-fight-dark rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          whileInView={{ width: `${pct}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay, ease: "easeOut" }}
        />
      </div>
      <span className="text-[10px] font-mono text-fight-light w-8">{count}/{total}</span>
    </div>
  );
}

export default function SummaryPanel({ summary, fighterA, fighterB }) {
  if (!summary || !summary.total) return null;

  const aName = fighterA.split(" ").pop();
  const bName = fighterB.split(" ").pop();

  // Sort methods by count
  const sortedMethods = Object.entries(summary.methods || {})
    .sort(([, a], [, b]) => b - a);

  return (
    <div className="bg-fight-card border border-fight-border rounded-xl p-4 md:p-5 h-full">
      <h4 className="text-[10px] uppercase tracking-widest text-fight-gray mb-4">
        Outcome Analysis — {summary.total} Comparables
      </h4>

      {/* Win rate rings */}
      <div className="flex items-center justify-center gap-6 md:gap-10 mb-6">
        <WinRateRing
          pct={summary.a_role_win_pct}
          label={`${aName} role wins`}
          color="#d20a0a"
          delay={0.2}
        />
        <div className="flex flex-col items-center text-center">
          <span className="text-2xl font-mono font-bold text-white">
            {summary.a_role_wins}-{summary.b_role_wins}
            {summary.draws > 0 && `-${summary.draws}`}
          </span>
          <span className="text-[9px] text-fight-gray mt-1">W-L{summary.draws > 0 ? "-D" : ""}</span>
        </div>
        <WinRateRing
          pct={summary.b_role_win_pct}
          label={`${bName} role wins`}
          color="#3b82f6"
          delay={0.3}
        />
      </div>

      {/* Method breakdown */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between mb-2">
          <h5 className="text-[10px] uppercase tracking-widest text-fight-gray">Method Breakdown</h5>
          <span className="text-[10px] font-mono text-fight-gray">
            Finish rate: <span className="text-white font-semibold">{summary.finish_rate}%</span>
          </span>
        </div>
        {sortedMethods.map(([method, count], i) => (
          <MethodBar
            key={method}
            method={method}
            count={count}
            total={summary.total}
            delay={0.3 + i * 0.08}
          />
        ))}
      </div>
    </div>
  );
}
