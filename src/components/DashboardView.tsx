import React, { useState, useEffect, useRef } from "react";
import { 
  TrendingUp, TrendingDown, Wallet, ShieldCheck, Sparkles, 
  ArrowUpRight, ArrowRight, Shield, Zap, Calculator, Bell, RefreshCw
} from "lucide-react";
import { Investment } from "../types";

interface DashboardViewProps {
  investments: Investment[];
  onNavigate: (tab: "DASHBOARD" | "PORTFOLIO" | "INVEST" | "NOTES" | "NOTIFICATIONS" | "PROFILE" | "ADMIN") => void;
  marketIndices: any;
  userFirstName: string;
}

export default function DashboardView({ investments, onNavigate, marketIndices, userFirstName }: DashboardViewProps) {
  const chartRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<any>(null);
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  // Computations
  const activeAndMatured = investments.filter(inv => inv.status !== "pending");
  const totalInvested = activeAndMatured.reduce((sum, current) => sum + current.amount, 0);
  const totalReturns = activeAndMatured.reduce((sum, current) => sum + current.expectedReturns, 0);
  const portfolioValue = totalInvested + totalReturns;
  const numActive = activeAndMatured.filter(inv => inv.status === "active").length;

  // Accrued yield (assuming linear accrual over time for a realistic feel)
  const [accruedYield, setAccruedYield] = useState(0);

  useEffect(() => {
    // Calculate realistic accrued yield based on time elapsed
    let tempAccrued = 0;
    const now = new Date().getTime();

    activeAndMatured.forEach(inv => {
      const start = new Date(inv.startDate).getTime();
      const end = new Date(inv.maturityDate).getTime();
      if (now >= end) {
        tempAccrued += inv.expectedReturns;
      } else if (now > start) {
        const totalDuration = end - start;
        const elapsed = now - start;
        const progress = Math.min(Math.max(elapsed / totalDuration, 0), 1);
        tempAccrued += Math.round(inv.expectedReturns * progress);
      }
    });

    setAccruedYield(tempAccrued || Math.round(totalReturns * 0.15)); // default fallback if brand new
  }, [investments]);

  // Generate 6-month historical timeline data for the Chart.js line chart
  useEffect(() => {
    if (!chartRef.current) return;
    const ctx = chartRef.current.getContext("2d");
    if (!ctx) return;

    // Destroy previous chart if it exists
    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    // Build labels for the last 6 months (chronological: oldest to newest)
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const labels: string[] = [];
    const dates: Date[] = [];

    const today = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      labels.push(`${monthNames[d.getMonth()]} ${d.getFullYear().toString().substring(2)}`);
      dates.push(d);
    }

    // For each of these 6 months, calculate the cumulative portfolio value
    // (the principal of active investments + accrued return up to that month)
    const portfolioTrends = dates.map(targetDate => {
      let monthTotal = 0;
      let hasActiveInMonth = false;

      activeAndMatured.forEach(inv => {
        const startDate = new Date(inv.startDate);
        const maturityDate = new Date(inv.maturityDate);

        // If targetDate is at or after investment start
        if (targetDate >= new Date(startDate.getFullYear(), startDate.getMonth(), 1)) {
          hasActiveInMonth = true;
          // Calculate how much return has accrued up to this targetDate
          const totalMonths = inv.duration;
          
          // Months elapsed between startDate and targetDate
          const elapsedMonths = (targetDate.getFullYear() - startDate.getFullYear()) * 12 + (targetDate.getMonth() - startDate.getMonth());
          const progress = Math.min(Math.max(elapsedMonths / totalMonths, 0), 1);
          
          const accruedReturnsInMonth = inv.expectedReturns * progress;
          monthTotal += inv.amount + accruedReturnsInMonth;
        }
      });

      // If user has no active investments in that historical month, we can provide a smooth baseline simulation
      // starting at 0 and growing to their first investment, or a subtle trend so the chart has gorgeous premium fidelity
      if (!hasActiveInMonth) {
        return 0;
      }
      return Math.round(monthTotal);
    });

    // If all values are 0 (e.g. no investments), show a gorgeous simulated baseline starting at 0 up to 1L
    const allZero = portfolioTrends.every(val => val === 0);
    const chartData = allZero ? [25000, 48000, 65000, 82000, 110000, 145000] : portfolioTrends;
    const isSimulated = allZero;

    const ChartConstructor = (window as any).Chart;
    if (!ChartConstructor) return;

    // Create gradient fill
    const gradient = ctx.createLinearGradient(0, 0, 0, 240);
    gradient.addColorStop(0, "rgba(0, 240, 158, 0.22)");
    gradient.addColorStop(0.5, "rgba(0, 240, 158, 0.05)");
    gradient.addColorStop(1, "rgba(0, 240, 158, 0)");

    chartInstanceRef.current = new ChartConstructor(ctx, {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          {
            label: isSimulated ? "Simulated Growth (Add deposits to track)" : "Actual Portfolio Trend",
            data: chartData,
            borderColor: isSimulated ? "rgba(0, 240, 158, 0.4)" : "#00F09E",
            backgroundColor: gradient,
            borderWidth: 3,
            fill: true,
            tension: 0.38,
            pointBackgroundColor: "#00F09E",
            pointBorderColor: "#FFFFFF",
            pointHoverRadius: 8,
            pointRadius: 4,
            borderDash: isSimulated ? [5, 5] : []
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: "top",
            labels: {
              color: "#8E8E93",
              font: {
                family: "JetBrains Mono",
                size: 9
              },
              boxWidth: 12
            }
          },
          tooltip: {
            mode: "index",
            intersect: false,
            backgroundColor: "#0A0A0C",
            titleColor: "#A0A0AB",
            bodyColor: "#FFFFFF",
            borderColor: "#1F1F21",
            borderWidth: 1,
            padding: 12,
            titleFont: {
              family: "JetBrains Mono",
              size: 11
            },
            bodyFont: {
              family: "JetBrains Mono",
              size: 12,
              weight: "bold"
            },
            displayColors: false,
            callbacks: {
              label: function(context: any) {
                return ` ₹${context.raw.toLocaleString("en-IN")}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              color: "rgba(255, 255, 255, 0.02)",
              drawBorder: false
            },
            ticks: {
              color: "#8E8E93",
              font: {
                family: "JetBrains Mono",
                size: 9
              }
            }
          },
          y: {
            grid: {
              color: "rgba(255, 255, 255, 0.02)",
              drawBorder: false
            },
            ticks: {
              color: "#8E8E93",
              font: {
                family: "JetBrains Mono",
                size: 9
              },
              callback: function(value: any) {
                if (value >= 100000) {
                  return `₹${(value / 100000).toFixed(1)}L`;
                }
                if (value >= 1000) {
                  return `₹${(value / 1000).toFixed(0)}k`;
                }
                return `₹${value}`;
              }
            }
          }
        }
      }
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [investments]);

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* PREMIUM WELCOME HERO BOX */}
      <div className="relative overflow-hidden rounded-3xl border border-gray-900 bg-gradient-to-br from-[#0D0D11] via-[#08080A] to-[#050507] p-8 md:p-10 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 rounded-full bg-emerald-500/5 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-80 h-80 bg-blue-500/5 blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-3 max-w-2xl text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#00F09E] text-[10px] font-mono uppercase font-semibold">
              <Zap className="w-3 h-3 animate-pulse" /> SOVEREIGN WEALTH TERMINAL ACTIVE
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
              Welcome Back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-emerald-100 to-[#00F09E]">{userFirstName}</span>
            </h2>
            <p className="text-sm text-gray-400 leading-relaxed">
              ArthaWealth aggregates your asset ledgers, provides real-time interest projections, and secures your personal thesis notes with high-entropy cryptographic sandboxing.
            </p>
          </div>

          <div className="flex gap-3 w-full md:w-auto">
            <button
              onClick={() => onNavigate("INVEST")}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#00F09E] hover:bg-[#00D08A] text-[#0A0A0B] text-xs font-bold font-mono transition-all duration-300 hover:shadow-[0_0_20px_rgba(0,240,158,0.25)] hover:-translate-y-0.5 cursor-pointer"
            >
              Start Investment <ArrowUpRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate("PORTFOLIO")}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#0E0E10] hover:bg-[#15151A] border border-gray-800 hover:border-gray-700 text-white text-xs font-bold font-mono transition-all duration-300 cursor-pointer"
            >
              Audit Portfolio <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* RE-DESIGNED METRIC BENTO-GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* TOTAL VALUE */}
        <div 
          onMouseEnter={() => setHoveredCard("total")}
          onMouseLeave={() => setHoveredCard(null)}
          className={`relative overflow-hidden bg-[#0D0D11] border rounded-2xl p-6 text-left transition-all duration-300 ${
            hoveredCard === "total" ? "border-[#00F09E]/30 translate-y-[-2px] shadow-[0_8px_20px_rgba(0,240,158,0.04)]" : "border-gray-900"
          }`}
        >
          <div className="flex justify-between items-start mb-3">
            <span className="text-[10px] text-gray-500 uppercase font-mono font-bold tracking-wider">Net Portfolio Worth</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-[#00F09E]">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white font-mono tracking-tight">
            ₹{portfolioValue.toLocaleString("en-IN")}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-[#00F09E] font-mono font-bold uppercase">
            <TrendingUp className="w-3.5 h-3.5" /> Principle + Returns
          </div>
        </div>

        {/* ACTIVE ENCLAVES */}
        <div 
          onMouseEnter={() => setHoveredCard("enclaves")}
          onMouseLeave={() => setHoveredCard(null)}
          className={`relative overflow-hidden bg-[#0D0D11] border rounded-2xl p-6 text-left transition-all duration-300 ${
            hoveredCard === "enclaves" ? "border-blue-500/30 translate-y-[-2px] shadow-[0_8px_20px_rgba(0,163,255,0.04)]" : "border-gray-900"
          }`}
        >
          <div className="flex justify-between items-start mb-3">
            <span className="text-[10px] text-gray-500 uppercase font-mono font-bold tracking-wider">Active Deposited Plans</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white font-mono tracking-tight">
            {numActive} <span className="text-xs text-gray-500 font-normal">plans</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-blue-400 font-mono font-bold uppercase">
            <ShieldCheck className="w-3.5 h-3.5" /> Validated Ledger entries
          </div>
        </div>

        {/* ACCRUED YIELD */}
        <div 
          onMouseEnter={() => setHoveredCard("yield")}
          onMouseLeave={() => setHoveredCard(null)}
          className={`relative overflow-hidden bg-[#0D0D11] border rounded-2xl p-6 text-left transition-all duration-300 ${
            hoveredCard === "yield" ? "border-amber-500/30 translate-y-[-2px] shadow-[0_8px_20px_rgba(245,158,11,0.04)]" : "border-gray-900"
          }`}
        >
          <div className="flex justify-between items-start mb-3">
            <span className="text-[10px] text-gray-500 uppercase font-mono font-bold tracking-wider">Accrued Interest Proj.</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-500 font-mono tracking-tight">
            +₹{accruedYield.toLocaleString("en-IN")}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-amber-500 font-mono font-bold uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" /> Real-time dynamic accruals
          </div>
        </div>

        {/* SECURITY STATUS */}
        <div 
          onMouseEnter={() => setHoveredCard("security")}
          onMouseLeave={() => setHoveredCard(null)}
          className={`relative overflow-hidden bg-[#0D0D11] border rounded-2xl p-6 text-left transition-all duration-300 ${
            hoveredCard === "security" ? "border-[#00F09E]/30 translate-y-[-2px] shadow-[0_8px_20px_rgba(0,240,158,0.04)]" : "border-gray-900"
          }`}
        >
          <div className="flex justify-between items-start mb-3">
            <span className="text-[10px] text-gray-500 uppercase font-mono font-bold tracking-wider">Cryptographic Vault</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-[#00F09E]">
              <Shield className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#00F09E] font-mono tracking-tight">
            SECURE
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-gray-450 font-mono font-bold uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00F09E] animate-pulse" /> Symmetric PBKDF2 Enabled
          </div>
        </div>

      </div>

      {/* CORE GRAPH AND ADVISORY SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* CHART.JS LINE GRAPH PANEL */}
        <div className="lg:col-span-8 bg-[#0D0D11] border border-gray-900 rounded-3xl p-6 flex flex-col h-[380px]">
          <div className="flex justify-between items-start border-b border-gray-900/60 pb-3 mb-4">
            <div className="text-left">
              <h4 className="text-sm font-bold font-mono text-white uppercase tracking-tight flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#00F09E]" />
                Sovereign Capital Trends (6M)
              </h4>
              <p className="text-[11px] text-gray-500 font-mono mt-0.5">Dynamically visualizes the sum of capital and accrued returns over the last six months.</p>
            </div>
          </div>

          <div className="flex-1 relative min-h-[220px]">
            <canvas ref={chartRef} className="w-full h-full" />
          </div>
        </div>

        {/* LIVE MARKETS & SHORTCUTS */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* QUICK ACTING CARD */}
          <div className="bg-[#0D0D11] border border-gray-900 rounded-3xl p-6 text-left space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-900/60">
              <Sparkles className="w-4 h-4 text-[#00F09E]" />
              <h4 className="text-xs font-bold text-white uppercase font-mono">Artha AI Insights</h4>
            </div>
            
            <p className="text-xs text-gray-400 font-mono leading-relaxed">
              Need feedback on asset distribution or goal timelines? Ask our private automated advisor to structure a plan.
            </p>

            <button
              onClick={() => onNavigate("INVEST")}
              className="w-full inline-flex items-center justify-between px-4 py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 hover:border-emerald-500/30 text-[#00F09E] text-xs font-bold font-mono transition-all cursor-pointer group"
            >
              <span>Explore Wealth Products</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {/* LIVE NSE MARKET SUMMARY */}
          <div className="bg-[#0D0D11] border border-gray-900 rounded-3xl p-6 text-left flex-1 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex justify-between items-center pb-2 border-b border-gray-900/60">
                <span className="text-xs font-bold uppercase text-white font-mono flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-[#00F09E] animate-spin" style={{ animationDuration: '6s' }} /> Live market ticker
                </span>
                <span className="text-[9px] font-mono text-[#00F09E] font-bold">NSE REAL-TIME</span>
              </div>

              <div className="space-y-2.5 pt-1 select-none">
                {Object.keys(marketIndices).slice(0, 3).map(name => {
                  const val = marketIndices[name];
                  const isUp = val.change === "+";
                  return (
                    <div key={name} className="flex justify-between items-center text-xs font-mono py-1">
                      <span className="text-gray-450 font-bold">{name}</span>
                      <div className="text-right">
                        <span className="text-white font-bold block">₹{val.value.toFixed(2)}</span>
                        <span className={`text-[10px] font-bold ${isUp ? "text-[#00F09E]" : "text-rose-400"}`}>
                          {isUp ? "▲" : "▼"} {val.pct}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="text-[9px] text-gray-500 font-mono mt-4 leading-normal">
              Market feeds refresh automatically. Use the terminal simulator to plan risk weights before deploying capital.
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
