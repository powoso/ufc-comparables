import { motion } from "motion/react";
import MatchupFingerprint from "./MatchupFingerprint";
import SummaryPanel from "./SummaryPanel";
import ComparableCard from "./ComparableCard";

export default function ResultsView({ results, fighterA, fighterB }) {
  const { target, comparables, summary } = results;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Matchup Header */}
      <motion.div
        className="text-center pt-6 mb-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-3 md:gap-6 mb-2">
          <h2 className="text-xl sm:text-2xl md:text-4xl font-heading font-bold text-white uppercase tracking-wide text-center">
            {target.fighter_a}
          </h2>
          <span className="text-xs sm:text-sm md:text-lg font-heading text-fight-gray shrink-0">vs</span>
          <h2 className="text-xl sm:text-2xl md:text-4xl font-heading font-bold text-white uppercase tracking-wide text-center">
            {target.fighter_b}
          </h2>
        </div>
        <p className="text-xs text-fight-gray font-mono">
          {comparables.length} comparable matchups found
        </p>
      </motion.div>

      {/* Summary + Fingerprint — side by side on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <SummaryPanel summary={summary} fighterA={target.fighter_a} fighterB={target.fighter_b} />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <MatchupFingerprint fingerprint={target.fingerprint} fighterA={target.fighter_a} fighterB={target.fighter_b} />
        </motion.div>
      </div>

      {/* Interpretation callout */}
      {summary.interpretation && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-8 p-4 md:p-5 rounded-xl bg-ufc-gold/5 border border-ufc-gold/20"
        >
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-lg bg-ufc-gold/15 flex items-center justify-center shrink-0 mt-0.5">
              <svg className="w-4 h-4 text-ufc-gold" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <div>
              <h4 className="text-xs font-heading font-semibold text-ufc-gold uppercase tracking-wider mb-1">Key Insight</h4>
              <p className="text-sm text-fight-light leading-relaxed">{summary.interpretation}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Comparable Fights */}
      <div className="mb-4">
        <h3 className="text-[10px] uppercase tracking-widest text-fight-gray mb-4">
          Comparable Historical Fights
        </h3>
      </div>

      <div className="space-y-3">
        {comparables.map((comp, i) => (
          <motion.div
            key={`${comp.event_date}-${comp.fighter_a}-${comp.fighter_b}`}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.4 + i * 0.06 }}
          >
            <ComparableCard
              comp={comp}
              index={i + 1}
              targetA={target.fighter_a}
              targetB={target.fighter_b}
            />
          </motion.div>
        ))}
      </div>

      {comparables.length === 0 && (
        <div className="text-center py-16">
          <p className="text-fight-gray">No comparable fights found. Try different fighters.</p>
        </div>
      )}
    </motion.div>
  );
}
