import React, { useState, useEffect } from "react";
import { Plus, CheckCircle2, TrendingUp, Sparkles, Sliders, ChevronRight, X, Info } from "lucide-react";
import { PlanConfig, Investment } from "../types";

interface InvestSectionProps {
  userId: string;
  onInvestmentSubmitted: () => void;
}

const INVESTMENT_PLANS: PlanConfig[] = [
  {
    id: "short",
    name: "Short Term Growth",
    durationText: "4 – 8 Months",
    returnsText: "10% – 12% Per Annum",
    minMonths: 4,
    maxMonths: 8,
    rate: 0.11, // midpoint / simulated returns
    icon: "🌱"
  },
  {
    id: "long",
    name: "Long Term Wealth",
    durationText: "12+ Months",
    returnsText: "16% – 18% Per Annum",
    minMonths: 12,
    maxMonths: 36,
    rate: 0.17,
    icon: "🏆"
  },
  {
    id: "reit",
    name: "REIT (Real estate Trust)",
    durationText: "Coming Soon",
    returnsText: "Coming Soon",
    minMonths: 0,
    maxMonths: 0,
    rate: 0.0,
    icon: "🏢",
    isComingSoon: true
  }
];

export default function InvestSection({ userId, onInvestmentSubmitted }: InvestSectionProps) {
  const [activePlan, setActivePlan] = useState<PlanConfig | null>(null);
  const [amount, setAmount] = useState<number>(100000);
  const [months, setMonths] = useState<number>(6);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Initialize selected plan defaults
  const handleSelectPlan = (plan: PlanConfig) => {
    if (plan.isComingSoon) return;
    setActivePlan(plan);
    setAmount(100000);
    setMonths(plan.id === "short" ? 6 : 18);
    setIsSuccess(false);
  };

  // Computations
  const getSimResults = () => {
    if (!activePlan) return { interest: 0, total: 0, table: [] };
    const r = activePlan.rate;
    const interest = Math.round(amount * r * (months / 12));
    const total = amount + interest;
    
    // Monthly breakdown list
    const table: Array<{ month: number; runningInterest: number; runningTotal: number }> = [];
    const monthlyRate = r / 12;
    let runningTotal = amount;
    
    for (let i = 1; i <= months; i++) {
      const monthInterest = Math.round(amount * monthlyRate);
      runningTotal += monthInterest;
      table.push({
        month: i,
        runningInterest: monthInterest * i,
        runningTotal: amount + (monthInterest * i)
      });
    }

    return { interest, total, table };
  };

  const { interest, total, table } = getSimResults();

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlan) return;
    
    setIsSubmitting(true);
    
    setTimeout(() => {
      try {
        const investmentsRaw = localStorage.getItem("aw_investments");
        const list: Investment[] = investmentsRaw ? JSON.parse(investmentsRaw) : [];
        
        // Calculate maturity date
        const start = new Date();
        const maturity = new Date();
        maturity.setMonth(start.getMonth() + months);

        const newInvestment: Investment = {
          id: "inv_" + Math.random().toString(36).substr(2, 9),
          userId,
          plan: activePlan.id,
          amount,
          duration: months,
          startDate: start.toISOString(),
          maturityDate: maturity.toISOString(),
          status: "pending",
          expectedReturns: interest,
          confirmedByAdmin: false,
          adminNote: ""
        };

        list.push(newInvestment);
        localStorage.setItem("aw_investments", JSON.stringify(list));
        
        setIsSubmitting(false);
        setIsSuccess(true);
        onInvestmentSubmitted();
      } catch (err) {
        setIsSubmitting(false);
        console.error("Local investment write error: ", err);
      }
    }, 1200);
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER SECTION */}
      <div className="text-left py-2">
        <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-1.5 font-mono">
          <Sparkles className="w-5 h-5 text-[#00F09E]" />
          INVESTMENT PLANS
        </h3>
        <p className="text-xs text-gray-400 mt-1">Acquire allocation entries customized to your target investment durations. Rates are fully lock-in protected.</p>
      </div>

      {/* PLAN SELECTOR CONTAINER (CARDS GRID) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {INVESTMENT_PLANS.map((plan) => {
          const isComing = plan.isComingSoon;
          return (
            <div
              key={plan.id}
              className={`p-6 rounded-3xl border transition flex flex-col justify-between text-left relative overflow-hidden h-[240px] select-none ${
                isComing
                  ? "bg-slate-900/40 border-gray-900/60 opacity-50"
                  : "bg-gray-950 border-gray-900 hover:border-emerald-500/30 shadow-xl group cursor-pointer"
              }`}
              onClick={() => handleSelectPlan(plan)}
            >
              {isComing && (
                <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center z-10">
                  <span className="text-[10px] font-bold font-mono tracking-widest bg-gray-900 border border-gray-800 text-gray-400 px-3 py-1.5 rounded-full uppercase">🏢 Coming Soon</span>
                </div>
              )}

              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <span className="text-3xl filter drop-shadow">{plan.icon}</span>
                  {!isComing && (
                    <span className="text-[9px] font-bold font-mono tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
                      SELECTABLE
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="text-sm font-bold font-mono text-white uppercase">{plan.name}</h4>
                  <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5 font-mono">
                    <span>Rate:</span>
                    <span className="text-white font-bold">{plan.returnsText}</span>
                  </p>
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-gray-900/60">
                <div className="font-mono text-[10px] text-gray-500 uppercase font-bold">
                  Duration: <span className="text-white">{plan.durationText}</span>
                </div>

                {!isComing && (
                  <button
                    type="button"
                    className="p-2 rounded-xl bg-slate-900 group-hover:bg-emerald-600 group-hover:text-slate-950 text-[#00F09E] scroll-smooth duration-300"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* PLAN DEDICATED MODAL SIMULATOR */}
      {activePlan && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-gray-950 border border-gray-900 rounded-3xl p-6 md:p-8 max-w-2xl w-full relative space-y-6 animate-fade-in text-left my-8">
            
            <button
              onClick={() => setActivePlan(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-white p-1 rounded-full hover:bg-white/5 transition"
              title="Close simulator modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* TITLE HEADER */}
            <div className="flex items-center gap-3 border-b border-gray-900 pb-4">
              <span className="text-3xl">{activePlan.icon}</span>
              <div>
                <h3 className="text-md font-bold text-white uppercase font-mono tracking-tight">{activePlan.name} Simulator</h3>
                <p className="text-xs text-gray-400">Configure deposit metrics below to check projected interest yields recursively.</p>
              </div>
            </div>

            {isSuccess ? (
              /* SUCCESS STATE SCREEN */
              <div className="py-12 text-center space-y-4 font-mono">
                <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/20 mx-auto">
                  <CheckCircle2 className="w-9 h-9 text-[#00F09E]" />
                </div>
                <h4 className="text-lg font-black text-white uppercase tracking-tight">Investment Requested!</h4>
                <div className="max-w-md mx-auto text-xs text-gray-400 leading-relaxed space-y-1.5">
                  <p>Your deposit interest for **₹{amount.toLocaleString("en-IN")}** has been queued for verification with status **Pending**.</p>
                  <p>Please log in with the administrator portal (`mavbharath01@gmail.com`) to acknowledge and activate this deposit ledger.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePlan(null)}
                  className="px-6 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/15 text-[#00F09E] border border-emerald-500/30 rounded-xl transition font-bold text-xs uppercase cursor-pointer"
                >
                  Return to Dashboard
                </button>
              </div>
            ) : (
              /* ACTIVE CALCULATOR BODY */
              <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* CALC INPUTS */}
                <div className="space-y-4 font-mono text-[11px]">
                  
                  {/* AMOUNT INPUT */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <label className="text-gray-400 font-bold uppercase">Funding Target Capital</label>
                      <span className="text-[#00F09E] font-extrabold text-sm">₹{amount.toLocaleString("en-IN")}</span>
                    </div>
                    <input
                      type="number"
                      required
                      min="10000"
                      max="50000000"
                      step="5000"
                      value={amount}
                      onChange={e => setAmount(Math.max(10000, Number(e.target.value)))}
                      className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs font-mono focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white"
                    />
                    <div className="flex gap-1.5 pt-1 overflow-x-auto scrollbar-none">
                      {[50000, 100000, 500000, 1000000].map(val => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setAmount(val)}
                          className="px-2.5 py-1 text-[9px] bg-slate-900 text-gray-400 hover:text-white rounded border border-gray-800 transition cursor-pointer"
                        >
                          +₹{val.toLocaleString("en-IN")}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* DURATION INPUT */}
                  <div className="space-y-1.5 pt-2">
                    <div className="flex justify-between items-center text-xs">
                      <label className="text-gray-400 font-bold uppercase">Term Duration (Months)</label>
                      <span className="text-white font-extrabold text-sm">{months} Months</span>
                    </div>
                    <input
                      type="range"
                      min={activePlan.minMonths}
                      max={activePlan.maxMonths}
                      step="1"
                      value={months}
                      onChange={e => setMonths(Number(e.target.value))}
                      className="w-full accent-[#00F09E] cursor-pointer opacity-90 hover:opacity-100 transition"
                    />
                    <div className="flex justify-between text-[9px] text-gray-600 font-bold uppercase">
                      <span>Min: {activePlan.minMonths}m</span>
                      <span>Max: {activePlan.maxMonths}m</span>
                    </div>
                  </div>

                  {/* COMPUTED INSIGHTS */}
                  <div className="bg-[#0E0E10] border border-gray-900 rounded-2xl p-4 space-y-2 text-[10px] uppercase">
                    <div className="flex justify-between text-gray-500">
                      <span>Annum Yield Code</span>
                      <span className="text-[#00F09E] font-bold">{(activePlan.rate * 100).toFixed(1)}% p.a.</span>
                    </div>
                    <div className="flex justify-between text-gray-500">
                      <span>Pro-rated Return</span>
                      <span className="text-emerald-400 font-bold">+₹{interest.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between border-t border-gray-900 pt-2 text-xs font-bold text-white uppercase">
                      <span>Redemption Target</span>
                      <span className="text-[#00F09E]">₹{total.toLocaleString("en-IN")}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 bg-[#00F09E] hover:bg-[#00D08A] disabled:bg-emerald-800 text-slate-950 font-black text-xs uppercase tracking-wider rounded-2xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/15"
                  >
                    {isSubmitting ? "Submitting Ledger Entry..." : "Submit Investment Interest"}
                  </button>
                </div>

                {/* MONTHLY GROW LIST PREVIEW */}
                <div className="flex flex-col h-[320px] bg-[#0E0E10] rounded-2xl border border-gray-900 p-4 font-mono select-none">
                  <div className="flex gap-1.5 items-center pb-2 border-b border-gray-900 text-left">
                    <Info className="w-3.5 h-3.5 text-gray-500" />
                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Plan Amortization Growth Table</span>
                  </div>

                  <div className="flex-1 overflow-y-auto divide-y divide-gray-900 scrollbar-thin text-[10px] mt-2">
                    <div className="grid grid-cols-3 font-bold text-gray-500 pb-1.5 py-1 uppercase text-left">
                      <span>Month</span>
                      <span className="text-right">Accumulated Gain</span>
                      <span className="text-right">Running Total</span>
                    </div>
                    {table.map(row => (
                      <div key={row.month} className="grid grid-cols-3 py-2 text-left text-gray-300">
                        <span className="font-bold text-gray-500">Month {row.month}</span>
                        <span className="text-right text-emerald-400 font-bold">₹{row.runningInterest.toLocaleString("en-IN")}</span>
                        <span className="text-right text-white font-bold">₹{row.runningTotal.toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
