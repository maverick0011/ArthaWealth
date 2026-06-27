import React, { useState, useEffect } from "react";
import { Calculator, X, Sparkles, TrendingUp, HelpCircle } from "lucide-react";

interface FloatingCalculatorProps {
  onClose?: () => void;
}

export default function FloatingCalculator() {
  const [isOpen, setIsOpen] = useState(false);
  
  // Inputs
  const [amount, setAmount] = useState<number>(50000);
  const [duration, setDuration] = useState<number>(6); // months
  const [planType, setPlanType] = useState<"short" | "long">("short");

  // Plan parameters
  const getRate = () => (planType === "short" ? 0.11 : 0.17); // 11% Short Term pa, 17% Long Term pa

  // Computations
  const expectedRate = getRate();
  const projectedReturns = Math.round(amount * expectedRate * (duration / 12));
  const totalValue = amount + projectedReturns;

  const handleToggle = () => setIsOpen(!isOpen);

  return (
    <>
      {/* FLOATING ACTION TRIGGER */}
      <button
        onClick={handleToggle}
        className="fixed bottom-6 right-6 w-14 h-14 bg-[#00F09E] hover:bg-[#00D08A] text-slate-950 rounded-full flex items-center justify-center shadow-2xl transition hover:scale-105 active:scale-95 duration-200 cursor-pointer z-50 group border border-emerald-400/35"
        title="Quick Investment Calculator"
      >
        {isOpen ? <X className="w-6 h-6 animate-spin-once" /> : <Calculator className="w-6 h-6 group-hover:rotate-12 transition-transform duration-200" />}
      </button>

      {/* QUICK MODAL STAGE */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in text-left">
          <div className="bg-gray-950 border border-gray-900 rounded-3xl p-6 shadow-2xl max-w-sm w-full relative space-y-4">
            
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-white p-1 rounded-full hover:bg-white/5 transition"
              title="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 border-b border-gray-900 pb-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center text-[#00F09E]">
                <Calculator className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-tight font-mono">Quick Wealth Estimator</h4>
                <p className="text-[10px] text-gray-500">Live return calculator & maturity preview.</p>
              </div>
            </div>

            <div className="space-y-3 font-mono text-[11px]">
              {/* PLAN TYPE */}
              <div>
                <label className="block text-gray-500 mb-1 font-semibold uppercase">Investment Plan</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPlanType("short");
                      setDuration(6);
                    }}
                    className={`py-2 px-3 rounded-xl border text-center font-bold font-mono transition text-xs cursor-pointer ${
                      planType === "short"
                        ? "bg-emerald-500/10 border-[#00F09E] text-[#00F09E]"
                        : "bg-[#0E0E10] border-gray-900 text-gray-400 hover:border-gray-800"
                    }`}
                  >
                    Short Term (11%)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlanType("long");
                      setDuration(18);
                    }}
                    className={`py-2 px-3 rounded-xl border text-center font-bold font-mono transition text-xs cursor-pointer ${
                      planType === "long"
                        ? "bg-emerald-500/10 border-[#00F09E] text-[#00F09E]"
                        : "bg-[#0E0E10] border-gray-900 text-gray-400 hover:border-gray-800"
                    }`}
                  >
                    Long Term (17%)
                  </button>
                </div>
              </div>

              {/* INVESTMENT AMOUNT */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-gray-500 font-semibold uppercase">Investment Capital (₹)</label>
                  <span className="text-[#00F09E] font-bold">₹{amount.toLocaleString("en-IN")}</span>
                </div>
                <input
                  type="range"
                  min="20000"
                  max="10000000"
                  step="10000"
                  value={amount}
                  onChange={e => setAmount(Number(e.target.value))}
                  className="w-full accent-[#00F09E] opacity-90 hover:opacity-100 transition cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-gray-600 font-bold uppercase">
                  <span>₹20,000</span>
                  <span>₹10,000,000</span>
                </div>
              </div>

              {/* DURATION (MONTHS) */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-gray-500 font-semibold uppercase">Duration (Months)</label>
                  <span className="text-white font-bold">{duration} Months</span>
                </div>
                <input
                  type="range"
                  min={planType === "short" ? 4 : 12}
                  max={planType === "short" ? 8 : 36}
                  step="1"
                  value={duration}
                  onChange={e => setDuration(Number(e.target.value))}
                  className="w-full accent-[#00F09E] opacity-90 hover:opacity-100 transition cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-gray-600 font-bold uppercase">
                  <span>{planType === "short" ? "4m" : "12m"}</span>
                  <span>{planType === "short" ? "8m" : "36m"}</span>
                </div>
              </div>
            </div>

            {/* LIVE DISPLAY */}
            <div className="bg-[#0E0E10] border border-gray-900 p-4 rounded-2xl flex flex-col gap-2">
              <div className="flex justify-between items-center text-[10px] uppercase font-mono">
                <span className="text-gray-500">Gross Return Rate</span>
                <span className="text-[#00F09E] font-bold">{(expectedRate * 100).toFixed(0)}% p.a.</span>
              </div>
              <div className="flex justify-between items-center text-[10px] uppercase font-mono">
                <span className="text-gray-500">Projected Interest</span>
                <span className="text-[#00F09E] font-bold">+₹{projectedReturns.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between items-center text-xs uppercase font-mono pt-2 border-t border-gray-900/60 font-bold">
                <span className="text-white">Maturity Value</span>
                <span className="text-[#00F09E]">₹{totalValue.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div className="text-[9px] text-gray-500 text-center uppercase tracking-wider font-mono">
              ⚡ Live estimation based on active rate codes.
            </div>

          </div>
        </div>
      )}
    </>
  );
}
