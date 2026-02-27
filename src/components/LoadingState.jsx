import { motion } from "motion/react";

export default function LoadingState({ fighterA, fighterB }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col items-center justify-center py-24"
    >
      {/* Animated octagon spinner */}
      <div className="relative w-20 h-20 mb-8">
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <motion.polygon
            points="50,2 79,11 98,38 98,62 79,89 50,98 21,89 2,62 2,38 21,11"
            fill="none"
            stroke="#d20a0a"
            strokeWidth="2"
            initial={{ pathLength: 0, opacity: 0.3 }}
            animate={{ pathLength: 1, opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.polygon
            points="50,15 70,22 83,42 83,58 70,78 50,85 30,78 17,58 17,42 30,22"
            fill="none"
            stroke="#2a2a2a"
            strokeWidth="1"
            initial={{ rotate: 0 }}
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            style={{ transformOrigin: "50px 50px" }}
          />
        </svg>
      </div>

      <motion.p
        className="text-lg font-heading font-bold text-white uppercase tracking-wide"
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        Searching History
      </motion.p>
      <p className="text-sm text-fight-gray mt-2 font-mono">
        {fighterA} vs {fighterB}
      </p>

      {/* Animated scan lines */}
      <div className="mt-8 w-64 space-y-2">
        {[0, 1, 2, 3].map((i) => (
          <motion.div
            key={i}
            className="h-1 rounded-full"
            style={{
              background: "linear-gradient(90deg, transparent 0%, #d20a0a 50%, transparent 100%)",
              backgroundSize: "200% 100%",
            }}
            animate={{ backgroundPosition: ["-200% 0", "200% 0"] }}
            transition={{ duration: 1.5, delay: i * 0.2, repeat: Infinity }}
          />
        ))}
      </div>

      <p className="text-xs text-fight-gray/60 mt-6">
        Comparing across 8,500+ historical fights...
      </p>
    </motion.div>
  );
}
