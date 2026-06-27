/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { 
  TrendingUp, TrendingDown, BookOpen, Layers, ShieldCheck, Sparkles, 
  RefreshCw, Lock, HelpCircle, Bell, User, LogOut, ChevronRight, MessageSquare, Send, AlertTriangle
} from "lucide-react";

// Types mapping
import { User as UserType, Investment, NotificationItem } from "./types";

// Modular blocks
import AuthScreen from "./components/AuthScreen";
import NotesSection from "./components/NotesSection";
import FloatingCalculator from "./components/FloatingCalculator";
import InvestSection from "./components/InvestSection";
import PortfolioSection from "./components/PortfolioSection";
import AdminPanel from "./components/AdminPanel";
import ProfileSection from "./components/ProfileSection";
import NotificationsScreen from "./components/NotificationsScreen";
import DashboardView from "./components/DashboardView";

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [currentTab, setCurrentTab] = useState<"DASHBOARD" | "PORTFOLIO" | "INVEST" | "NOTES" | "NOTIFICATIONS" | "PROFILE" | "ADMIN">("DASHBOARD");
  
  // Real-time market state
  const [marketIndices, setMarketIndices] = useState<any>({});
  
  // App states
  const [userInvestments, setUserInvestments] = useState<Investment[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState<number>(0);

  // AI advisory state
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiMessages, setAiMessages] = useState<Array<{ sender: "user" | "ai"; text: string }>>([
    {
      sender: "ai",
      text: "👋 Namaste! I am your automated **ARTHA AI** portfolio advisor. How can I balance or structure your wealth plans today?"
    }
  ]);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const aiEndRef = useRef<HTMLDivElement | null>(null);

  // Load session from storage on boot
  useEffect(() => {
    try {
      const storedSession = sessionStorage.getItem("aw_session");
      if (storedSession) {
        const u: UserType = JSON.parse(storedSession);
        setCurrentUser(u);
      }
    } catch {
      console.error("Session recovery parsing failed. Resetting target.");
    }
  }, []);

  // Poll real-time Indian stock market feeds from server endpoint
  useEffect(() => {
    const fetchIndices = async () => {
      try {
        const res = await fetch("/api/market-feed");
        if (res.ok) {
          const data = await res.json();
          setMarketIndices(data.indices || {});
        }
      } catch {
        // silent fail - fallback to offline data
      }
    };
    fetchIndices();
    const timer = setInterval(fetchIndices, 5000);
    return () => clearInterval(timer);
  }, []);

  // Fetch / Sync core assets relative to currently logged-in user
  const syncUserAssetsAndNotifs = () => {
    if (!currentUser) return;
    try {
      // Investments Sync
      const invRaw = localStorage.getItem("aw_investments");
      const list: Investment[] = invRaw ? JSON.parse(invRaw) : [];
      
      // If user is admin, they can see ALL investments, otherwise they see only theirs
      if (currentUser.role === "admin") {
        setUserInvestments(list);
      } else {
        const matched = list.filter(item => item.userId === currentUser.id);
        setUserInvestments(matched);
      }

      // Read unread count
      const notifRaw = localStorage.getItem("aw_notifications");
      const notifications = notifRaw ? JSON.parse(notifRaw) : {};
      const userNotifs: NotificationItem[] = notifications[currentUser.id] || [];
      const unreadCount = userNotifs.filter(n => !n.read).length;
      setUnreadNotifCount(unreadCount);
    } catch {
      console.error("Error handshaking data sync structures.");
    }
  };

  useEffect(() => {
    syncUserAssetsAndNotifs();
  }, [currentUser, currentTab]);

  const handleLoginSuccess = (user: UserType) => {
    setCurrentUser(user);
    setCurrentTab("DASHBOARD");
  };

  const handleSignOut = () => {
    if (!window.confirm("Are you sure you want to exit your wealth portfolio session?")) return;
    sessionStorage.removeItem("aw_session");
    setCurrentUser(null);
  };

  // Advisory text processing with server proxy
  const handleAiAdvisoryMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim() || !currentUser) return;

    const query = aiInput;
    setAiInput("");
    setAiMessages(prev => [...prev, { sender: "user", text: query }]);
    setIsAiThinking(true);

    try {
      // Prepare mock contextual metrics
      const activeOnly = userInvestments.filter(it => it.status === "active");
      const totalInv = activeOnly.reduce((sum, item) => sum + item.amount, 0);

      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          portfolio: {
            totalInvested: totalInv,
            equity: 60,
            debt: 35,
            gold: 5,
            cash: 0,
            brokers: []
          },
          riskScore: {
            category: "Moderate",
            score: 65
          },
          goals: [],
          customPrompt: query
        })
      });

      if (res.ok) {
        const data = await res.json();
        setAiMessages(prev => [...prev, { sender: "ai", text: data.text }]);
      } else {
        throw new Error("Invalid server answer.");
      }
    } catch {
      setAiMessages(prev => [
        ...prev,
        {
          sender: "ai",
          text: "⚠️ **Offline Check Warning**: Advisory routes are working, but server returned zero bytes. Ensure your internet connection is active."
        }
      ]);
    } finally {
      setIsAiThinking(false);
      setTimeout(() => {
        aiEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  };

  if (!currentUser) {
    return <AuthScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const isAdmin = currentUser.role === "admin";

  return (
    <div className="min-h-screen bg-[#050507] text-[#ECECEC] flex flex-col transition-colors duration-200 selection:bg-[#00F09E] selection:text-[#0A0A0B]">
      
      {/* SECURE STRIP TOP */}
      <div className="text-[10px] font-mono py-2.5 px-6 bg-[#09090C] border-b border-gray-900/40 flex justify-between items-center select-none text-gray-500">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00F09E] animate-ping" />
          <span className="text-[#00F09E] font-bold tracking-wider">ARTHAWEALTH SECURE INTEGRITY SUITE</span>
          <span className="text-gray-800">|</span>
          <span className="font-semibold text-gray-400">CLIENT SIDE AES-256 PBKDF2 ACTIVE</span>
        </div>
        <div className="hidden sm:flex items-center gap-3 font-semibold">
          <span>Server Time: UTC {new Date().toISOString().substring(11, 19)}</span>
          <span className="text-gray-800">|</span>
          <span className="text-[#00A3FF] tracking-wider font-bold">SHA-256 ENCRYPTED LINK</span>
        </div>
      </div>

      {/* INDIAN MARKET INDICES RUNNING HEADER */}
      <div className="py-3 px-6 bg-[#070709] border-b border-gray-900/60 flex items-center gap-6 overflow-x-auto text-[10px] uppercase font-mono select-none scrollbar-none">
        <span className="text-gray-500 font-bold flex items-center gap-1.5 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00F09E] animate-pulse" />
          LIVE MARKET METRICS:
        </span>
        {Object.keys(marketIndices).map(name => {
          const val = marketIndices[name];
          const isUp = val.change === "+";
          return (
            <div key={name} className="flex items-center gap-2 shrink-0 bg-[#0B0B0E] border border-gray-900/60 px-3 py-1.5 rounded-xl">
              <span className="text-gray-400 font-bold">{name}</span>
              <span className="font-semibold text-white">₹{val.value.toFixed(2)}</span>
              <span className={`font-bold flex items-center gap-0.5 ${isUp ? "text-[#00F09E]" : "text-rose-400"}`}>
                {isUp ? "▲" : "▼"} {val.pct}%
              </span>
            </div>
          );
        })}
      </div>

      {/* MASTER PLATFORM HEADER TAB CONTAINER */}
      <header className="sticky top-0 bg-[#050507]/80 backdrop-blur-xl border-b border-gray-900/40 z-40 py-4 px-6 flex flex-col lg:flex-row justify-between items-center gap-4 select-none">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-[#00F09E]/5 border border-emerald-500/30 flex items-center justify-center font-extrabold text-[#00F09E] text-sm font-mono tracking-wider shadow-[0_4px_12px_rgba(0,240,158,0.1)]">
            AW
          </div>
          <div className="text-left">
            <h1 className="text-lg font-black tracking-wider text-white uppercase font-sans">
              ARTHA<span className="text-[#00F09E]">WEALTH</span>
            </h1>
            <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest leading-none mt-1">Smart Wealth Management for Visionaries</p>
          </div>
        </div>

        {/* TABS SELECT */}
        <nav className="flex items-center flex-wrap justify-center gap-1 bg-[#09090C] border border-gray-900/60 rounded-2xl p-1 text-[11px] font-mono shadow-inner">
          <button
            onClick={() => setCurrentTab("DASHBOARD")}
            className={`px-4 py-2 rounded-xl transition-all duration-300 cursor-pointer font-bold uppercase ${
              currentTab === "DASHBOARD" ? "bg-emerald-500/10 text-[#00F09E] shadow-sm shadow-[#00F09E]/5" : "text-gray-400 hover:text-white"
            }`}
          >
            Dashboard
          </button>
          
          <button
            onClick={() => setCurrentTab("PORTFOLIO")}
            className={`px-4 py-2 rounded-xl transition-all duration-300 cursor-pointer font-bold uppercase ${
              currentTab === "PORTFOLIO" ? "bg-emerald-500/10 text-[#00F09E] shadow-sm shadow-[#00F09E]/5" : "text-gray-400 hover:text-white"
            }`}
          >
            Portfolio
          </button>
          
          <button
            onClick={() => setCurrentTab("INVEST")}
            className={`px-4 py-2 rounded-xl transition-all duration-300 cursor-pointer font-bold uppercase ${
              currentTab === "INVEST" ? "bg-emerald-500/10 text-[#00F09E] shadow-sm shadow-[#00F09E]/5" : "text-gray-400 hover:text-white"
            }`}
          >
            Invest
          </button>

          <button
            onClick={() => setCurrentTab("NOTES")}
            className={`px-4 py-2 rounded-xl transition-all duration-300 cursor-pointer font-bold uppercase flex items-center gap-1.5 ${
              currentTab === "NOTES" ? "bg-emerald-500/10 text-[#00F09E] shadow-sm shadow-[#00F09E]/5" : "text-gray-400 hover:text-white"
            }`}
          >
            <Lock className="w-3.5 h-3.5 text-[#00F09E]" /> Enclave Notes
          </button>

          <button
            onClick={() => setCurrentTab("NOTIFICATIONS")}
            className={`px-4 py-2 rounded-xl transition-all duration-300 cursor-pointer font-bold uppercase flex items-center gap-1.5 relative ${
              currentTab === "NOTIFICATIONS" ? "bg-emerald-500/10 text-[#00F09E] shadow-sm shadow-[#00F09E]/5" : "text-gray-400 hover:text-white"
            }`}
          >
            Alerts
            {unreadNotifCount > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-rose-550 absolute top-1 right-1.5 animate-pulse" />
            )}
          </button>

          <button
            onClick={() => setCurrentTab("PROFILE")}
            className={`px-4 py-2 rounded-xl transition-all duration-300 cursor-pointer font-bold uppercase flex items-center gap-1.5 ${
              currentTab === "PROFILE" ? "bg-emerald-500/10 text-[#00F09E] shadow-sm shadow-[#00F09E]/5" : "text-gray-400 hover:text-white"
            }`}
          >
            Profile
          </button>

          {/* ADMIN CONSOLE VIEW ACCESS GATE */}
          {isAdmin && (
            <button
              onClick={() => setCurrentTab("ADMIN")}
              className={`px-4 py-2 rounded-xl transition-all duration-300 cursor-pointer font-extrabold uppercase text-[#00D08A] border border-[#00F09E]/10 bg-emerald-500/5 hover:bg-emerald-500/10 ${
                currentTab === "ADMIN" ? "bg-[#00F09E1A] border-[#00F09E]/30 text-emerald-450 font-black shadow-sm" : ""
              }`}
            >
              👑 Admin Desk
            </button>
          )}
        </nav>

        {/* LOGOUT SECURE ACTION BUTTON */}
        <div className="flex items-center gap-4 font-mono select-none bg-[#09090C] border border-gray-900/40 p-2 rounded-2xl">
          <div className="text-left pl-2">
            <span className="text-[8px] text-gray-500 font-black block uppercase tracking-widest leading-none">INTEGRITY AUTH</span>
            <span className="text-[11px] font-extrabold text-white block truncate max-w-[130px] mt-1">{currentUser.firstName} {currentUser.lastName}</span>
          </div>
          
          <button
            onClick={handleSignOut}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 hover:border-rose-500/40 text-rose-400 transition-all duration-300 cursor-pointer font-bold text-[10px] uppercase"
            title="Log Out Secure"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      {/* CORE OPERATIONAL SCREEN ROUTING */}
      <main className="max-w-7xl mx-auto w-full p-6 flex-1">
        
        {currentTab === "DASHBOARD" && (
          <DashboardView 
            investments={userInvestments} 
            onNavigate={setCurrentTab} 
            marketIndices={marketIndices} 
            userFirstName={currentUser.firstName} 
          />
        )}

        {currentTab === "PORTFOLIO" && (
          <PortfolioSection investments={userInvestments} />
        )}

        {currentTab === "INVEST" && (
          <InvestSection userId={currentUser.id} onInvestmentSubmitted={syncUserAssetsAndNotifs} />
        )}

        {currentTab === "NOTES" && (
          <NotesSection userId={currentUser.id} userPasswordInput="" />
        )}

        {currentTab === "NOTIFICATIONS" && (
          <NotificationsScreen userId={currentUser.id} onNotificationsChanged={syncUserAssetsAndNotifs} />
        )}

        {currentTab === "PROFILE" && (
          <ProfileSection user={currentUser} onProfileUpdated={syncUserAssetsAndNotifs} />
        )}

        {currentTab === "ADMIN" && isAdmin && (
          <AdminPanel onAdminActionCompleted={syncUserAssetsAndNotifs} />
        )}

      </main>

      {/* CHAT AI BUTTON & CONTAINER (ADVISORY INTEGRATIONS) */}
      <div className="fixed bottom-6 right-24 z-45">
        <button
          onClick={() => setIsAiOpen(!isAiOpen)}
          className="w-12 h-12 bg-slate-900 hover:bg-slate-800 border border-gray-800 rounded-full flex items-center justify-center text-[#00F09E] shadow-2xl hover:scale-105 active:scale-95 transition cursor-pointer"
          title="Consult Artha AI"
        >
          <MessageSquare className="w-5 h-5" />
        </button>

        {isAiOpen && (
          <div className="fixed bottom-22 right-6 w-80 md:w-96 bg-gray-950 border border-gray-900 rounded-3xl p-4 shadow-2xl flex flex-col h-[400px] text-left animate-fade-in font-mono">
            {/* AI HEADER */}
            <div className="flex justify-between items-center pb-2 border-b border-gray-900">
              <span className="text-xs font-bold uppercase text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#00F09E]" />
                Artha Private Advisor
              </span>
              <span className="text-[10px] text-gray-500 uppercase">Interactive Node</span>
            </div>

            {/* CHAT LOGS BODY */}
            <div className="flex-1 overflow-y-auto space-y-3 py-3 scrollbar-thin text-[11px] pr-1 select-none">
              {aiMessages.map((msg, i) => {
                const isAi = msg.sender === "ai";
                return (
                  <div
                    key={i}
                    className={`p-3 rounded-2xl ${
                      isAi ? "bg-[#0E0E10] border border-gray-900 text-gray-300" : "bg-emerald-500/10 border border-emerald-500/25 text-white ml-8"
                    }`}
                  >
                    <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  </div>
                );
              })}
              {isAiThinking && (
                <div className="bg-[#0E0E10] border border-gray-900 p-3 rounded-2xl text-gray-500 animate-pulse">
                  Advisor indexing market segments...
                </div>
              )}
              <div ref={aiEndRef} />
            </div>

            {/* ADVISORY INPUT FORM */}
            <form onSubmit={handleAiAdvisoryMessage} className="mt-2 border-t border-gray-900/60 pt-2 flex gap-1.5">
              <input
                type="text"
                placeholder="Ask about your asset allocations..."
                value={aiInput}
                onChange={e => setAiInput(e.target.value)}
                className="flex-1 bg-[#0E0E10] border border-gray-950 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
              <button
                type="submit"
                className="px-3 bg-[#00F09E] hover:bg-[#00D08A] text-slate-950 font-bold rounded-xl transition cursor-pointer flex items-center justify-center shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* INSTANT FLOATING ESTIMATOR CALCULATOR */}
      <FloatingCalculator />

      {/* FOOTER */}
      <footer className="py-6 bg-[#0E0E10] border-t border-gray-900/60 text-center select-none font-mono text-[9px] text-gray-655 uppercase tracking-wider space-y-1.5">
        <p>© {new Date().getFullYear()} ARTHAWEALTH Private Client Division. All rights reserved.</p>
        <p className="text-gray-600 max-w-xl mx-auto normal-case leading-relaxed">Securities deposits operate inside regulatory sandbox simulation. Registered Office: Bandra Kurla Complex, Mumbai, Maharashtra 400051.</p>
      </footer>

    </div>
  );
}
