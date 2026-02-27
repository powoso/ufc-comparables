import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";

function SearchInput({ label, corner, selected, onSelect, onSearch, placeholder }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);
  const timerRef = useRef(null);

  const borderColor = corner === "red" ? "border-ufc-red/40" : "border-ufc-blue-light/40";
  const accentColor = corner === "red" ? "text-ufc-red" : "text-ufc-blue-light";
  const bgAccent = corner === "red" ? "bg-ufc-red/10" : "bg-ufc-blue-light/10";

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleInput = useCallback((value) => {
    setQuery(value);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (value.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    setLoading(true);
    timerRef.current = setTimeout(async () => {
      const res = await onSearch(value);
      setResults(res);
      setOpen(true);
      setLoading(false);
    }, 250);
  }, [onSearch]);

  const handleSelect = (fighter) => {
    onSelect(fighter);
    setQuery(fighter.name);
    setOpen(false);
  };

  const handleClear = () => {
    onSelect(null);
    setQuery("");
    setResults([]);
  };

  if (selected) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`bg-fight-card border ${borderColor} rounded-xl p-4 relative`}
      >
        <button
          onClick={handleClear}
          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-fight-dark border border-fight-border flex items-center justify-center text-fight-gray hover:text-white hover:border-fight-gray transition-colors cursor-pointer"
        >
          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
        <span className={`text-[9px] uppercase tracking-widest ${accentColor} mb-1 block`}>{label}</span>
        <h3 className="text-lg md:text-xl font-heading font-bold text-white uppercase tracking-wide">
          {selected.name}
        </h3>
        <div className="flex items-center gap-3 mt-2 text-xs text-fight-gray font-mono">
          {selected.elo && <span>ELO {Math.round(selected.elo)}</span>}
          {selected.fights > 0 && (
            <>
              <span className="w-1 h-1 rounded-full bg-fight-border" />
              <span>{selected.fights} fights</span>
            </>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <label className={`text-[9px] uppercase tracking-widest ${accentColor} mb-1.5 block`}>{label}</label>
      <div className={`flex items-center gap-2 bg-fight-card border ${open ? borderColor : "border-fight-border"} rounded-xl px-4 py-3 transition-colors`}>
        <svg className="w-4 h-4 text-fight-gray shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => handleInput(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder={placeholder}
          className="flex-1 bg-transparent outline-none text-white text-sm placeholder:text-fight-gray/60"
        />
        {loading && (
          <div className="w-4 h-4 border-2 border-fight-border border-t-fight-gray rounded-full animate-spin" />
        )}
      </div>

      {/* Dropdown */}
      <AnimatePresence>
        {open && results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 top-full mt-1 w-full bg-fight-dark border border-fight-border rounded-xl overflow-hidden shadow-2xl shadow-black/50"
          >
            {results.map((fighter) => (
              <button
                key={fighter.name}
                onClick={() => handleSelect(fighter)}
                className="w-full px-4 py-2.5 text-left hover:bg-fight-card transition-colors flex items-center justify-between cursor-pointer"
              >
                <span className="text-sm text-white">{fighter.name}</span>
                <span className="text-xs font-mono text-fight-gray">
                  {fighter.elo ? `${Math.round(fighter.elo)} ELO` : ""} {fighter.fights > 0 ? `· ${fighter.fights}F` : ""}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FighterSearch({ fighterA, fighterB, onSelectA, onSelectB, onSearch, onSubmit }) {
  const ready = fighterA && fighterB;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-end">
        {/* Fighter A */}
        <SearchInput
          label="Fighter A"
          corner="red"
          selected={fighterA}
          onSelect={onSelectA}
          onSearch={onSearch}
          placeholder="Search fighter..."
        />

        {/* VS divider */}
        <div className="hidden md:flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-fight-dark border border-fight-border flex items-center justify-center">
            <span className="text-xs font-heading font-bold text-fight-gray uppercase">vs</span>
          </div>
        </div>

        {/* Fighter B */}
        <SearchInput
          label="Fighter B"
          corner="blue"
          selected={fighterB}
          onSelect={onSelectB}
          onSearch={onSearch}
          placeholder="Search opponent..."
        />
      </div>

      {/* Submit button */}
      <motion.div
        className="mt-6 flex justify-center"
        animate={{ opacity: ready ? 1 : 0.3 }}
      >
        <button
          onClick={onSubmit}
          disabled={!ready}
          className={`
            px-8 py-3 rounded-xl font-heading font-bold uppercase tracking-wider text-sm
            transition-all duration-300 cursor-pointer
            ${ready
              ? "bg-ufc-red text-white hover:bg-ufc-red-glow hover:shadow-lg hover:shadow-ufc-red/25 active:scale-[0.98]"
              : "bg-fight-dark text-fight-gray border border-fight-border cursor-not-allowed"
            }
          `}
        >
          Find Comparables
        </button>
      </motion.div>
    </div>
  );
}
