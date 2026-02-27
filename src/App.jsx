import { useState, useCallback } from "react";
import { AnimatePresence, motion } from "motion/react";
import FighterSearch from "./components/FighterSearch";
import ResultsView from "./components/ResultsView";
import LoadingState from "./components/LoadingState";

const API_BASE = "/api";

export default function App() {
  const [fighterA, setFighterA] = useState(null);
  const [fighterB, setFighterB] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const searchFighters = useCallback(async (query) => {
    if (query.length < 2) return [];
    const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}`);
    if (!res.ok) return [];
    return res.json();
  }, []);

  const findComparables = useCallback(async () => {
    if (!fighterA || !fighterB) return;
    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const res = await fetch(
        `${API_BASE}/comparables?a=${encodeURIComponent(fighterA.name)}&b=${encodeURIComponent(fighterB.name)}&top=10`
      );
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to find comparables");
      }
      const data = await res.json();
      setResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fighterA, fighterB]);

  const handleReset = () => {
    setResults(null);
    setError(null);
    setFighterA(null);
    setFighterB(null);
  };

  return (
    <div className="min-h-screen bg-fight-black text-white font-body">
      {/* Header */}
      <header className="border-b border-fight-border bg-fight-black/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-ufc-red flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-heading font-bold uppercase tracking-wider text-white leading-none">
              Historical <span className="text-ufc-red">Comparables</span>
            </h1>
            <p className="text-[10px] text-fight-gray">UFC Fight Analysis Engine</p>
          </div>
          {results && (
            <button
              onClick={handleReset}
              className="ml-auto text-xs text-fight-gray hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 12a9 9 0 019-9 9.75 9.75 0 016.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
                <path d="M21 12a9 9 0 01-9 9 9.75 9.75 0 01-6.74-2.74L3 16" />
                <path d="M8 16H3v5" />
              </svg>
              New Search
            </button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 pb-16">
        <AnimatePresence mode="wait">
          {!results && !loading ? (
            <motion.div
              key="search"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {/* Hero */}
              <div className="text-center pt-8 md:pt-16 mb-10 md:mb-14">
                <motion.h2
                  className="text-4xl md:text-6xl font-heading font-bold uppercase tracking-wider text-white"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6 }}
                >
                  Find the <span className="text-ufc-red">Pattern</span>
                </motion.h2>
                <motion.p
                  className="text-fight-gray mt-3 text-sm md:text-base max-w-xl mx-auto leading-relaxed"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                >
                  Select two fighters and discover historical matchups with similar dynamics.
                  See how comparable fights played out to identify base rates and patterns.
                </motion.p>
              </div>

              {/* Fighter Selection */}
              <FighterSearch
                fighterA={fighterA}
                fighterB={fighterB}
                onSelectA={setFighterA}
                onSelectB={setFighterB}
                onSearch={searchFighters}
                onSubmit={findComparables}
              />

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="max-w-2xl mx-auto mt-6 p-4 rounded-lg bg-loss-red/10 border border-loss-red/30 text-loss-red text-sm text-center"
                >
                  {error}
                </motion.div>
              )}

              {/* How it works */}
              <motion.div
                className="mt-16 md:mt-24 max-w-3xl mx-auto"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
              >
                <h3 className="text-[10px] uppercase tracking-widest text-fight-gray text-center mb-6">
                  How it works
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { icon: "M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01", title: "Matchup Fingerprint", desc: "We compute stat differentials between the two fighters — reach, striking, grappling, defense, experience." },
                    { icon: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z", title: "Search History", desc: "We scan 8,500+ UFC fights to find matchups where the same dynamics existed between fighters." },
                    { icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z", title: "Base Rates", desc: "See which side won in similar matchups, the finish rate, and most common methods — real data, not opinion." },
                  ].map((item, i) => (
                    <motion.div
                      key={item.title}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6 + i * 0.1 }}
                      className="bg-fight-card border border-fight-border rounded-xl p-5"
                    >
                      <div className="w-9 h-9 rounded-lg bg-fight-dark border border-fight-border flex items-center justify-center mb-3">
                        <svg className="w-4.5 h-4.5 text-ufc-red" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                        </svg>
                      </div>
                      <h4 className="text-sm font-heading font-semibold text-white uppercase tracking-wide mb-1.5">{item.title}</h4>
                      <p className="text-xs text-fight-gray leading-relaxed">{item.desc}</p>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          ) : loading ? (
            <LoadingState
              key="loading"
              fighterA={fighterA?.name}
              fighterB={fighterB?.name}
            />
          ) : results ? (
            <ResultsView
              key="results"
              results={results}
              fighterA={fighterA}
              fighterB={fighterB}
            />
          ) : null}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-fight-border py-6 text-center text-xs text-fight-gray">
        <p>Historical comparables based on {">"}8,500 UFC fights. Career stats from ufcstats.com.</p>
        <p className="mt-1 text-fight-border">Similarity computed via normalized Euclidean distance across 11 matchup dimensions.</p>
      </footer>
    </div>
  );
}
