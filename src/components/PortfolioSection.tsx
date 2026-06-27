import React, { useState, useEffect, useRef } from "react";
import { LineChart, BarChart2, PieChart, TrendingUp, DollarSign, Eye, EyeOff, Info, RefreshCw, Layers, Calculator } from "lucide-react";
import { Investment } from "../types";

interface PortfolioSectionProps {
  investments: Investment[];
}

export default function PortfolioSection({ investments }: PortfolioSectionProps) {
  const [activeTab, setActiveTab] = useState<"ASSETS" | "SIMULATOR">("ASSETS");
  
  // Standalone Simulator States
  const [simAmount, setSimAmount] = useState<number>(200000);
  const [simMonths, setSimMonths] = useState<number>(12);
  const [simPlan, setSimPlan] = useState<"short" | "long">("long");

  const pieCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const growthCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const simChartCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Filter out pending and group investments
  const activeAndMatured = investments.filter(inv => inv.status !== "pending");
  
  // Computations
  const totalInvested = activeAndMatured.reduce((sum, current) => sum + current.amount, 0);
  const totalReturns = activeAndMatured.reduce((sum, current) => sum + current.expectedReturns, 0);
  const portfolioValue = totalInvested + totalReturns;
  const numActive = activeAndMatured.filter(inv => inv.status === "active").length;

  const shortTermAllocation = activeAndMatured
    .filter(inv => inv.plan === "short")
    .reduce((sum, current) => sum + current.amount, 0);
  const longTermAllocation = activeAndMatured
    .filter(inv => inv.plan === "long")
    .reduce((sum, current) => sum + current.amount, 0);

  // Standalone Simulator Results
  const simRate = simPlan === "short" ? 0.11 : 0.17;
  const simReturns = Math.round(simAmount * simRate * (simMonths / 12));
  const simMaturity = simAmount + simReturns;
  
  const simTable: Array<{ month: number; runningReturns: number; runningTotal: number }> = [];
  const monthlyRate = simRate / 12;
  for (let i = 1; i <= simMonths; i++) {
    const rInt = Math.round(simAmount * monthlyRate * i);
    simTable.push({
      month: i,
      runningReturns: rInt,
      runningTotal: simAmount + rInt
    });
  }

  // Draw local charts when data is modified
  useEffect(() => {
    if (activeTab === "ASSETS") {
      drawPieChart();
      drawGrowthBarChart();
    } else if (activeTab === "SIMULATOR") {
      drawSimLineChart();
    }
  }, [activeTab, investments, numActive, shortTermAllocation, longTermAllocation, simAmount, simMonths, simPlan]);

  // Visual pie chart renderer (using canvas context)
  const drawPieChart = () => {
    const canvas = pieCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear previous drawings
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const total = shortTermAllocation + longTermAllocation;
    ctx.font = "bold 11px var(--font-mono)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (total === 0) {
      // Empty state circular ring
      ctx.beginPath();
      ctx.arc(80, 80, 50, 0, 2 * Math.PI);
      ctx.strokeStyle = "#1F1F21";
      ctx.lineWidth = 14;
      ctx.stroke();
      
      ctx.fillStyle = "#A0A0AB";
      ctx.fillText("No Deposits", 80, 80);
      return;
    }

    const shortPct = shortTermAllocation / total;
    const longPct = longTermAllocation / total;

    // Draw long term segment (Gold / Blue)
    const longAngle = longPct * 2 * Math.PI;

    // Ring 1: Short Term (Mint Green: #00F09E)
    ctx.beginPath();
    ctx.arc(80, 80, 50, 0, longAngle);
    ctx.strokeStyle = "#00A3FF"; // Long Term = Blue
    ctx.lineWidth = 14;
    ctx.stroke();

    // Ring 2: Long term
    ctx.beginPath();
    ctx.arc(80, 80, 50, longAngle, 2 * Math.PI);
    ctx.strokeStyle = "#00F09E"; // Short Term = Emerald
    ctx.lineWidth = 14;
    ctx.stroke();

    // Text details in center
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(`${(longPct * 100).toFixed(0)}% LT`, 80, 72);
    ctx.fillStyle = "#A0A0AB";
    ctx.fillText(`${(shortPct * 100).toFixed(0)}% ST`, 80, 88);
  };

  // Visual growth bar chart renderer
  const drawGrowthBarChart = () => {
    const canvas = growthCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dynamic scale depending on holdings
    const maxVal = Math.max(portfolioValue * 1.2, 500000);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    // Simulate historic month-by-month progress
    const historicGrowth = [
      totalInvested * 0.75,
      totalInvested * 0.82,
      totalInvested * 0.88,
      totalInvested * 0.93,
      totalInvested * 0.97,
      portfolioValue
    ];

    ctx.strokeStyle = "#1F1F21";
    ctx.lineWidth = 1;
    
    // Y Axis guides
    for (let i = 0; i < 4; i++) {
      const y = 30 + i * 40;
      ctx.beginPath();
      ctx.moveTo(35, y);
      ctx.lineTo(280, y);
      ctx.stroke();
    }

    // Bars
    ctx.font = "9px var(--font-mono)";
    ctx.textAlign = "center";

    for (let i = 0; i < 6; i++) {
      const val = historicGrowth[i] || 0;
      const pct = val / maxVal;
      const barHeight = Math.max(pct * 120, 4);
      const x = 50 + i * 42;
      const y = 150 - barHeight;

      // Draw rounded column
      ctx.fillStyle = i === 5 ? "#00F09E" : "#1F1F21";
      ctx.fillRect(x, y, 20, barHeight);

      // Label
      ctx.fillStyle = "#6B7280";
      ctx.fillText(months[i], x + 10, 165);
      
      // Value above bar
      if (val > 0) {
        ctx.fillStyle = i === 5 ? "#99FCE1" : "#A0A0AB";
        ctx.fillText(`₹${Math.round(val/1000)}k`, x + 10, y - 6);
      }
    }
  };

  // Visual line chart simulator renderer
  const drawSimLineChart = () => {
    const canvas = simChartCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const steps = simTable.length;
    if (steps === 0) return;

    ctx.strokeStyle = "#1F1F21";
    ctx.lineWidth = 1;

    // Draw Grid Rows
    for (let i = 0; i < 4; i++) {
      const y = 20 + i * 45;
      ctx.beginPath();
      ctx.moveTo(30, y);
      ctx.lineTo(285, y);
      ctx.stroke();
    }

    // Line plotting
    ctx.beginPath();
    ctx.strokeStyle = "#00F09E";
    ctx.lineWidth = 3;

    const widthX = 240 / (steps - 1 || 1);
    const maxVal = simMaturity * 1.1;

    simTable.forEach((row, idx) => {
      const pct = row.runningTotal / maxVal;
      const x = 35 + idx * widthX;
      const y = 160 - pct * 130;

      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);

      // Draw circular nodes on first, mid, and last month
      if (idx === 0 || idx === Math.floor(steps/2) || idx === steps - 1) {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, 2*Math.PI);
        ctx.fill();
      }
    });
    ctx.stroke();

    // Month details
    ctx.fillStyle = "#6B7280";
    ctx.font = "9px var(--font-mono)";
    ctx.textAlign = "center";
    ctx.fillText("Start", 35, 175);
    ctx.fillText(`M.${Math.floor(steps/2)}`, 35 + Math.floor(steps/2)*widthX, 175);
    ctx.fillText(`End (${simMonths}m)`, 35 + (steps-1)*widthX, 175);
  };

  return (
    <div className="space-y-6">
      
      {/* SECTION TABS HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-900 pb-3 gap-3">
        <div className="text-left">
          <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-1.5 font-mono">
            <BarChart2 className="w-5 h-5 text-[#00F09E]" />
            LEDGER PORTFOLIO
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">Audit allocations, returns index, and active interest timelines dynamically.</p>
        </div>

        <div className="flex bg-[#0E0E10] border border-gray-900 rounded-xl p-1 gap-1 select-none font-mono text-[10px]">
          <button
            onClick={() => setActiveTab("ASSETS")}
            className={`px-3 py-1.5 rounded-lg transition font-bold uppercase cursor-pointer ${
              activeTab === "ASSETS" ? "bg-emerald-500/10 text-[#00F09E]" : "text-gray-400 hover:text-white"
            }`}
          >
            My Assets
          </button>
          <button
            onClick={() => setActiveTab("SIMULATOR")}
            className={`px-3 py-1.5 rounded-lg transition font-bold uppercase cursor-pointer ${
              activeTab === "SIMULATOR" ? "bg-emerald-500/10 text-[#00F09E]" : "text-gray-400 hover:text-white"
            }`}
          >
            Terminal Simulator
          </button>
        </div>
      </div>

      {activeTab === "ASSETS" ? (
        /* ASSETS TAB - PORTFOLIO VIEW */
        <div className="space-y-6">
          
          {/* SUMMARY ROW COUNTERS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-[#0E0E10] border border-gray-850 p-4 rounded-2xl text-left space-y-1">
              <span className="text-[10px] text-gray-500 uppercase font-mono font-bold">Total Enlisted Capital</span>
              <div className="text-lg font-black text-white font-mono">₹{totalInvested.toLocaleString("en-IN")}</div>
              <div className="text-[9px] text-[#00F09E] font-mono font-bold uppercase">Principle Invested</div>
            </div>

            <div className="bg-[#0E0E10] border border-gray-850 p-4 rounded-2xl text-left space-y-1">
              <span className="text-[10px] text-gray-500 uppercase font-mono font-bold">Estimated Returns (Yield)</span>
              <div className="text-lg font-black text-emerald-400 font-mono">+₹{totalReturns.toLocaleString("en-IN")}</div>
              <div className="text-[9px] text-emerald-400 font-mono font-bold uppercase">Locked Accruals</div>
            </div>

            <div className="bg-[#0E5136]/10 border border-emerald-500/25 p-4 rounded-2xl text-left space-y-1 relative overflow-hidden">
              <span className="text-[10px] text-emerald-400 uppercase font-mono font-bold">Holding Target Net Worth</span>
              <div className="text-lg font-black text-[#00F09E] font-mono">₹{portfolioValue.toLocaleString("en-IN")}</div>
              <div className="text-[9px] text-[#00F09E] font-mono font-semibold uppercase">Locked Value at Maturity</div>
            </div>

            <div className="bg-[#0E0E10] border border-gray-850 p-4 rounded-2xl text-left space-y-1">
              <span className="text-[10px] text-gray-500 uppercase font-mono font-bold">Active Subscribed Plans</span>
              <div className="text-lg font-black text-blue-400 font-mono">{numActive}</div>
              <div className="text-[9px] text-gray-500 font-mono font-bold uppercase">Validated Deposits</div>
            </div>

          </div>

          {/* VISUALIZATIONS SECTION (SIDE BY SIDE GRAPH) */}
          {activeAndMatured.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              
              {/* PIE CHART BLOCK */}
              <div className="md:col-span-4 bg-gray-950 border border-gray-900 rounded-3xl p-5 flex flex-col justify-between h-[250px]">
                <div className="text-left">
                  <h4 className="text-xs font-bold font-mono text-white uppercase tracking-tight">Portfolio Allocation</h4>
                  <p className="text-[10px] text-gray-500">Separation by short term vs long term options.</p>
                </div>

                <div className="flex justify-center items-center py-2">
                  <canvas ref={pieCanvasRef} width={160} height={160} className="w-[160px] h-[160px]" />
                </div>
              </div>

              {/* GROWTH COLUMN CHART */}
              <div className="md:col-span-8 bg-gray-950 border border-gray-900 rounded-3xl p-5 flex flex-col justify-between h-[250px]">
                <div className="text-left">
                  <h4 className="text-xs font-bold font-mono text-white uppercase tracking-tight">Cumulative Growth Curve</h4>
                  <p className="text-[10px] text-gray-500">6-month simulated asset evaluations.</p>
                </div>

                <div className="flex justify-center items-center py-1">
                  <canvas ref={growthCanvasRef} width={300} height={170} className="w-full max-w-[400px] h-[170px]" />
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-gray-950 border border-gray-900 rounded-3xl p-12 text-center text-gray-500 text-xs font-mono">
              <Layers className="w-10 h-10 text-gray-700 mx-auto mb-3" />
              NO ASSETS SEEDED YET
              <p className="text-[10px] text-gray-600 mt-1 max-w-sm mx-auto leading-relaxed">Your deposit history is empty. Go to the **Invest** section to schedule your first premium grow interest term deposit.</p>
            </div>
          )}

          {/* ACTIVE INVESTMENTS LIST TABLE */}
          <div className="bg-gray-950 border border-gray-900 rounded-3xl p-6 text-left space-y-4">
            <h4 className="text-xs font-bold font-mono text-white uppercase tracking-wider">Subscribed Assets Ledger ({investments.length})</h4>
            
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full border-collapse text-[11px] font-mono">
                <thead>
                  <tr className="border-b border-gray-900 text-gray-500 font-bold uppercase pb-2">
                    <th className="py-2.5 text-left">Plan details</th>
                    <th className="py-2.5 text-right font-mono">Principal amount</th>
                    <th className="py-2.5 text-right font-mono">Expected Returns</th>
                    <th className="py-2.5 text-center">Start date / Maturity</th>
                    <th className="py-2.5 text-center">Duration</th>
                    <th className="py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-900 text-gray-300">
                  {investments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-600 font-bold uppercase">
                        Zero custom investment logs recorded in local sandbox.
                      </td>
                    </tr>
                  ) : (
                    investments.map((inv) => {
                      const isPending = inv.status === "pending";
                      const isActive = inv.status === "active";
                      const isMatured = inv.status === "matured";
                      
                      return (
                        <tr key={inv.id} className="hover:bg-slate-900/40 duration-150">
                          <td className="py-3 font-extrabold text-white uppercase tracking-tight">
                            {inv.plan === "short" ? "🌱 Short Term Growth" : "🏆 Long Term Wealth"}
                          </td>
                          <td className="py-3 text-right font-bold text-white">
                            ₹{inv.amount.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3 text-right text-emerald-400 font-bold">
                            +₹{inv.expectedReturns.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3 text-center text-gray-400">
                            <span className="block">{new Date(inv.startDate).toLocaleDateString("en-IN")}</span>
                            <span className="block text-[9px] text-gray-650 font-bold">Target: {new Date(inv.maturityDate).toLocaleDateString("en-IN")}</span>
                          </td>
                          <td className="py-3 text-center font-bold text-white">
                            {inv.duration}m
                          </td>
                          <td className="py-3 text-right">
                            <span className={`inline-block text-[9px] font-black uppercase px-2 py-0.5 rounded tracking-wide ${
                              isPending ? "bg-amber-300/10 text-amber-400" :
                              isActive ? "bg-emerald-500/15 text-[#00F09E]" :
                              "bg-[#00A3FF]/15 text-[#00A3FF]"
                            }`}>
                              {inv.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      ) : (
        /* STANDALONE PROPOSAL SIMULATOR TAB */
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 text-left">
          
          {/* SIM INPUTS FORM */}
          <div className="md:col-span-5 bg-gray-950 border border-gray-900 p-6 rounded-3xl space-y-4 font-mono text-[11px]">
            <div className="flex gap-1.5 items-center pb-2 border-b border-gray-900 mb-2">
              <Calculator className="w-4 h-4 text-[#00F09E]" />
              <h4 className="text-xs font-bold text-white uppercase font-mono">Visual Sandbox Simulator</h4>
            </div>

            <div>
              <label className="block text-gray-500 mb-1 font-semibold uppercase">Symmetric Allocation Strategy</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSimPlan("short");
                    setSimMonths(6);
                  }}
                  className={`py-2 px-3 rounded-xl border text-center font-bold font-mono transition text-xs cursor-pointer ${
                    simPlan === "short"
                      ? "bg-emerald-500/10 border-[#00F09E] text-[#00F09E]"
                      : "bg-[#0E0E10] border-gray-900 text-gray-400 hover:border-gray-800"
                  }`}
                >
                  Short Term (11%)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSimPlan("long");
                    setSimMonths(18);
                  }}
                  className={`py-2 px-3 rounded-xl border text-center font-bold font-mono transition text-xs cursor-pointer ${
                    simPlan === "long"
                      ? "bg-emerald-500/10 border-[#00F09E] text-[#00F09E]"
                      : "bg-[#0E0E10] border-gray-900 text-gray-400 hover:border-gray-800"
                  }`}
                >
                  Long Term (17%)
                </button>
              </div>
            </div>

            {/* CAPITAL INPUT RANGE */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-gray-500 font-semibold uppercase">Capital Capitalization (₹)</label>
                <span className="text-[#00F09E] font-bold">₹{simAmount.toLocaleString("en-IN")}</span>
              </div>
              <input
                type="range"
                min="50000"
                max="5000000"
                step="25000"
                value={simAmount}
                onChange={e => setSimAmount(Number(e.target.value))}
                className="w-full accent-[#00F09E]"
              />
              <div className="flex justify-between text-[9px] text-gray-600 font-bold uppercase">
                <span>₹50,000</span>
                <span>₹5,000,000</span>
              </div>
            </div>

            {/* DURATION RANGE */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-gray-500 font-semibold uppercase">Target Term (months)</label>
                <span className="text-white font-bold">{simMonths} Months</span>
              </div>
              <input
                type="range"
                min={simPlan === "short" ? 4 : 12}
                max={simPlan === "short" ? 8 : 36}
                step="1"
                value={simMonths}
                onChange={e => setSimMonths(Number(e.target.value))}
                className="w-full accent-[#00F09E]"
              />
              <div className="flex justify-between text-[9px] text-gray-600 font-bold uppercase">
                <span>{simPlan === "short" ? "4m" : "12m"}</span>
                <span>{simPlan === "short" ? "8m" : "36m"}</span>
              </div>
            </div>

            {/* COMPUTED OUTS */}
            <div className="bg-[#0E0E10] border border-gray-900 p-4 rounded-2xl space-y-2 text-[10px] uppercase">
              <div className="flex justify-between text-gray-500">
                <span>Annual Percentage Rate</span>
                <span className="text-[#00F09E] font-bold">{(simRate * 100).toFixed(0)}% p.a.</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Projected Yield Gain</span>
                <span className="text-[#00F09E] font-bold">+₹{simReturns.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between border-t border-gray-900 pt-2 text-xs font-bold text-white uppercase">
                <span>Estimated Redemption</span>
                <span className="text-[#00F09E]">₹{simMaturity.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* SIM TIMELINE VISUAL OUTS */}
          <div className="md:col-span-7 bg-gray-950 border border-gray-900 p-6 rounded-3xl flex flex-col justify-between h-[360px] font-mono select-none">
            <div className="flex justify-between items-center pb-2 border-b border-gray-900">
              <h4 className="text-xs font-bold text-white uppercase tracking-tight">Compound Timeline Projections</h4>
              <span className="text-[10px] text-gray-500">Linear Growth Trend</span>
            </div>

            <div className="flex justify-center items-center py-2">
              <canvas ref={simChartCanvasRef} width={300} height={180} className="w-full max-w-[360px] h-[180px]" />
            </div>

            <div className="text-[9px] text-gray-500 leading-normal flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-gray-655 shrink-0" />
              <span>Projected gains evaluate linear monthly intervals. Tax and exit load deductions are not represented.</span>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
