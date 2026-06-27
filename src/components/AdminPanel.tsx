import React, { useState, useEffect } from "react";
import { Database, Landmark, UserCheck, ShieldCheck, Mail, Calendar, Sparkles, Filter, ChevronRight, CheckCircle, AlertCircle, Eye, RefreshCw, Send, Check } from "lucide-react";
import { User, Investment, NotificationItem, KYCData } from "../types";

interface AdminPanelProps {
  onAdminActionCompleted: () => void;
}

export default function AdminPanel({ onAdminActionCompleted }: AdminPanelProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  
  // Deposit manual entry
  const [targetUserId, setTargetUserId] = useState("");
  const [depositAmount, setDepositAmount] = useState<string>("100000");
  const [depositPlan, setDepositPlan] = useState<"short" | "long">("short");
  const [depositNotes, setDepositNotes] = useState("");
  const [depositDate, setDepositDate] = useState(new Date().toISOString().substring(0, 10));

  // Filters
  const [filterPlan, setFilterPlan] = useState<"all" | "short" | "long">("all");
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "active" | "matured">("all");
  const [userSearchText, setUserSearchText] = useState("");

  const [selectedKycUserId, setSelectedKycUserId] = useState<string | null>(null);

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  // Load registered data
  const loadData = () => {
    try {
      const uRaw = localStorage.getItem("aw_users");
      const iRaw = localStorage.getItem("aw_investments");
      
      const parsedUsers: User[] = uRaw ? JSON.parse(uRaw) : [];
      let parsedInvestments: Investment[] = iRaw ? JSON.parse(iRaw) : [];

      setUsers(parsedUsers);
      setInvestments(parsedInvestments);

      if (parsedUsers.length > 0 && !targetUserId) {
        setTargetUserId(parsedUsers[0].id);
      }
    } catch {
      console.error("Local data load error inside Admin Panel module.");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute Platform Metrics
  const totalPlatformUsers = users.length;
  const activeAndMaturedAll = investments.filter(i => i.status !== "pending");
  const platformTotalInvested = activeAndMaturedAll.reduce((sum, item) => sum + item.amount, 0);
  const activeCount = investments.filter(i => i.status === "active").length;
  const pendingCount = investments.filter(i => i.status === "pending").length;

  // KYC pending verification counts
  const getKycData = (userId: string): KYCData | null => {
    try {
      const kRaw = localStorage.getItem("aw_kyc");
      if (!kRaw) return null;
      const parsed = JSON.parse(kRaw);
      return parsed[userId] || null;
    } catch {
      return null;
    }
  };

  // Confirm Deposit handshaker
  const handleConfirmDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess("");
    setError("");

    if (!targetUserId) {
      setError("Please select a valid user target.");
      return;
    }

    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt <= 0) {
      setError("Please enter a valid deposit amount.");
      return;
    }

    try {
      // 1. Create investment record
      const start = new Date(depositDate);
      const months = depositPlan === "short" ? 6 : 18;
      const rate = depositPlan === "short" ? 0.11 : 0.17;
      const expectedReturns = Math.round(amt * rate * (months / 12));

      const maturity = new Date(start);
      maturity.setMonth(start.getMonth() + months);

      const newInv: Investment = {
        id: "inv_adm_" + Math.random().toString(36).substr(2, 9),
        userId: targetUserId,
        plan: depositPlan,
        amount: amt,
        duration: months,
        startDate: start.toISOString(),
        maturityDate: maturity.toISOString(),
        status: "active",
        expectedReturns,
        confirmedByAdmin: true,
        adminNote: depositNotes || "Deposited via Admin Panel Office"
      };

      const updatedInvs = [...investments, newInv];
      localStorage.setItem("aw_investments", JSON.stringify(updatedInvs));

      // 2. Dispatch a notification to the user
      const nRaw = localStorage.getItem("aw_notifications");
      const notifications = nRaw ? JSON.parse(nRaw) : {};
      const userNotifs: NotificationItem[] = notifications[targetUserId] || [];

      const planNameStr = depositPlan === "short" ? "Short Term Growth 🌱" : "Long Term Wealth 🏆";
      
      const newNotif: NotificationItem = {
        id: "notif_" + Math.random().toString(36).substr(2, 9),
        icon: "💰",
        message: `✅ Your deposit of ₹${amt.toLocaleString("en-IN")} for ${planNameStr} has been confirmed and your investment is now active!`,
        timestamp: new Date().toISOString(),
        read: false,
        type: "deposit"
      };

      userNotifs.unshift(newNotif);
      notifications[targetUserId] = userNotifs;
      localStorage.setItem("aw_notifications", JSON.stringify(notifications));

      setSuccess(`Deposit of ₹${amt.toLocaleString("en-IN")} successfully created for selected client! Alert sent.`);
      setDepositNotes("");
      
      // Reload states
      loadData();
      onAdminActionCompleted();
    } catch (err) {
      setError("Failed to record admin manual deposit transaction.");
    }
  };

  // Confirm / verify pending user requested investments that are of status "pending"
  const handleApprovePendingInvestment = (invId: string) => {
    try {
      const updatedList = investments.map(inv => {
        if (inv.id === invId) {
          return {
            ...inv,
            status: "active" as const,
            confirmedByAdmin: true
          };
        }
        return inv;
      });

      localStorage.setItem("aw_investments", JSON.stringify(updatedList));

      // Find the investment to send user notification
      const item = investments.find(inv => inv.id === invId);
      if (item) {
        const nRaw = localStorage.getItem("aw_notifications");
        const notifications = nRaw ? JSON.parse(nRaw) : {};
        const userNotifs: NotificationItem[] = notifications[item.userId] || [];

        const planNameStr = item.plan === "short" ? "Short Term Growth 🌱" : "Long Term Wealth 🏆";
        const newNotif: NotificationItem = {
          id: "notif_" + Math.random().toString(36).substr(2, 9),
          icon: "📈",
          message: `📊 Your requested investment subscription of ₹${item.amount.toLocaleString("en-IN")} for ${planNameStr} has been activated by the support desk.`,
          timestamp: new Date().toISOString(),
          read: false,
          type: "activation"
        };
        
        userNotifs.unshift(newNotif);
        notifications[item.userId] = userNotifs;
        localStorage.setItem("aw_notifications", JSON.stringify(notifications));
      }

      setSuccess("Asset subscription activated. Notice sent to user.");
      loadData();
      onAdminActionCompleted();
    } catch {
      setError("Execution error approving pending records.");
    }
  };

  // Perform KYC verification Approval/rejection
  const handleVerifyKyc = (userId: string, approve: boolean) => {
    try {
      const kRaw = localStorage.getItem("aw_kyc");
      if (!kRaw) return;
      const parsed = JSON.parse(kRaw);
      
      if (parsed[userId]) {
        parsed[userId].status = approve ? "Verified" : "Not Submitted";
        localStorage.setItem("aw_kyc", JSON.stringify(parsed));
        
        // Notify user
        const nRaw = localStorage.getItem("aw_notifications");
        const notifications = nRaw ? JSON.parse(nRaw) : {};
        const userNotifs: NotificationItem[] = notifications[userId] || [];

        const msg = approve 
          ? "🎉 Congratulations! Your identity credentials KYC has been successfully verified by our compliance officer."
          : "⚠️ We noticed a discrepancy in your submitted identity documents. Your KYC has been rejected. Please re-submit.";

        userNotifs.unshift({
          id: "notif_kyc_" + Date.now(),
          icon: approve ? "✅" : "⚠️",
          message: msg,
          timestamp: new Date().toISOString(),
          read: false,
          type: "general"
        });

        notifications[userId] = userNotifs;
        localStorage.setItem("aw_notifications", JSON.stringify(notifications));
        
        setSuccess(`KYC verified successfully. Client alert successfully queued.`);
        loadData();
        onAdminActionCompleted();
      }
    } catch {
      setError("KYC record operation failed.");
    }
  };

  // Clean filtered lists
  const filteredInvestments = investments.filter(inv => {
    const matchesPlan = filterPlan === "all" || inv.plan === filterPlan;
    const matchesStatus = filterStatus === "all" || inv.status === filterStatus;
    
    // Find target user details for search matches
    const user = users.find(u => u.id === inv.userId);
    const matchesUser = !userSearchText || 
      (user && (
        user.firstName.toLowerCase().includes(userSearchText.toLowerCase()) ||
        user.lastName.toLowerCase().includes(userSearchText.toLowerCase()) ||
        user.email.toLowerCase().includes(userSearchText.toLowerCase())
      ));

    return matchesPlan && matchesStatus && matchesUser;
  });

  return (
    <div className="space-y-6 text-left">
      
      {/* Platform Summary Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-[#0E0E10] border border-gray-900 p-4 rounded-2xl relative">
          <div className="text-[10px] text-gray-500 uppercase font-mono font-bold">TOTAL REGISTERED USERS</div>
          <div className="text-xl font-black text-white font-mono">{totalPlatformUsers}</div>
          <div className="text-[9px] text-emerald-400 font-mono font-bold uppercase">Members Count</div>
        </div>

        <div className="bg-[#0E0E10] border border-gray-900 p-4 rounded-2xl relative">
          <div className="text-[10px] text-gray-500 uppercase font-mono font-bold">CAPITAL ENGAGEMENT VALUE</div>
          <div className="text-xl font-black text-emerald-400 font-mono">₹{platformTotalInvested.toLocaleString("en-IN")}</div>
          <div className="text-[9px] text-[#00F09E] font-mono font-bold uppercase">Active allocations index</div>
        </div>

        <div className="bg-[#0E0E10] border border-gray-900 p-4 rounded-2xl relative animate-pulse">
          <div className="text-[10px] text-gray-500 uppercase font-mono font-bold">ACTIVE ALLOCATIONS</div>
          <div className="text-xl font-black text-blue-400 font-mono">{activeCount}</div>
          <div className="text-[9px] text-gray-550 font-mono font-bold uppercase">Confirmed Terms</div>
        </div>

        <div className="bg-[#0E0E10] border border-gray-900 p-4 rounded-2xl relative">
          <div className="text-[10px] text-gray-500 uppercase font-mono font-bold">PENDING COMPLIANCE AUDITS</div>
          <div className="text-xl font-black text-amber-400 font-mono">{pendingCount}</div>
          <div className="text-[9px] text-amber-500 font-mono font-bold uppercase">Unconfirmed deposits</div>
        </div>

      </div>

      {/* FEEDBACK SYSTEM FOR ACTION FEEDBACK */}
      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 px-3 py-2.5 rounded-xl text-emerald-400 text-xs flex items-center gap-2 font-mono">
          <ShieldCheck className="w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 px-3 py-2.5 rounded-xl text-rose-400 text-xs flex items-center gap-2 font-mono">
          <AlertCircle className="w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* THREE LAYERS CORE PANEL SYSTEM */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* DEPOSIT MANAGEMENT FORM (3-COLS SPAN) */}
        <div className="xl:col-span-4 bg-gray-950 border border-gray-900 p-5 rounded-3xl space-y-4">
          <div className="border-b border-gray-900 pb-2.5 flex items-center gap-1.5 font-mono">
            <Landmark className="text-[#00F09E] w-4.5 h-4.5" />
            <span className="text-xs font-bold text-white uppercase">Confirm User Deposit</span>
          </div>

          <form onSubmit={handleConfirmDeposit} className="space-y-3 font-mono text-[11px]">
            <div>
              <label className="block text-gray-400 mb-1 font-semibold uppercase">Target Registered Client</label>
              <select
                required
                value={targetUserId}
                onChange={e => setTargetUserId(e.target.value)}
                className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white"
              >
                <option value="">Select User Account</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.firstName} {u.lastName} ({u.email})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-gray-400 mb-1 font-semibold uppercase">Amount Deposited (₹)</label>
                <input
                  type="number"
                  required
                  min="1000"
                  step="any"
                  value={depositAmount}
                  onChange={e => setDepositAmount(e.target.value)}
                  className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-gray-400 mb-1 font-semibold uppercase">Plan Type</label>
                <select
                  value={depositPlan}
                  onChange={e => setDepositPlan(e.target.value as any)}
                  className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none text-white"
                >
                  <option value="short">Short Term (11%)</option>
                  <option value="long">Long Term (17%)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-gray-400 mb-1 font-semibold uppercase">Deposit Date</label>
              <input
                type="date"
                required
                value={depositDate}
                onChange={e => setDepositDate(e.target.value)}
                className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-gray-400 mb-1 font-semibold uppercase">Reference Notes</label>
              <input
                type="text"
                placeholder="E.g., Bank IMPS: Ref. 827419"
                value={depositNotes}
                onChange={e => setDepositNotes(e.target.value)}
                className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#00F09E] hover:bg-[#00D08A] text-slate-950 font-extrabold text-[10px] uppercase rounded-xl tracking-wider transition cursor-pointer flex items-center justify-center gap-1.5 mt-2"
            >
              <Landmark className="w-3.5 h-3.5" />
              Inject Confirmed Deposit
            </button>
          </form>
        </div>

        {/* LEDGER OVERVIEW AND AUDITS (8-COLS SPAN) */}
        <div className="xl:col-span-8 bg-gray-950 border border-gray-900 p-5 rounded-3xl space-y-4">
          
          <div className="border-b border-gray-900 pb-2 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
            <div className="flex items-center gap-1.5 font-mono">
              <Database className="text-[#00F09E] w-4.5 h-4.5" />
              <span className="text-xs font-bold text-white uppercase font-mono">Platform Assets Grid</span>
            </div>

            {/* SEPARATE CONTROLS FILTERS */}
            <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] select-none text-gray-400">
              <div className="flex items-center gap-1 bg-[#0E0E10] px-2.5 py-1 rounded-xl border border-gray-900">
                <Filter className="w-3" />
                <select
                  value={filterPlan}
                  onChange={e => setFilterPlan(e.target.value as any)}
                  className="bg-transparent border-none text-gray-300 focus:outline-none"
                >
                  <option value="all">Plans: All</option>
                  <option value="short">Short Term</option>
                  <option value="long">Long Term</option>
                </select>
              </div>

              <div className="flex items-center gap-1 bg-[#0E0E10] px-2.5 py-1 rounded-xl border border-gray-900">
                <select
                  value={filterStatus}
                  onChange={e => setFilterStatus(e.target.value as any)}
                  className="bg-transparent border-none text-gray-300 focus:outline-none"
                >
                  <option value="all">Status: All</option>
                  <option value="pending">Pending</option>
                  <option value="active">Active</option>
                  <option value="matured">Matured</option>
                </select>
              </div>

              <input
                type="text"
                placeholder="Search user email..."
                value={userSearchText}
                onChange={e => setUserSearchText(e.target.value)}
                className="bg-[#0E0E10] border border-gray-900 rounded-xl px-2.5 py-1.5 text-[9px] text-white focus:outline-none focus:border-emerald-500 w-28 md:w-36 font-mono"
              />
            </div>
          </div>

          {/* LIST GRID */}
          <div className="overflow-x-auto max-h-[360px] scrollbar-thin">
            <table className="w-full border-collapse text-[11px] font-mono">
              <thead>
                <tr className="border-b border-gray-900 text-gray-500 uppercase font-bold text-left">
                  <th className="py-2.5 pr-2">User / Email</th>
                  <th className="py-2.5 pr-2">Plan</th>
                  <th className="py-2.5 pr-2 text-right">Principal</th>
                  <th className="py-2.5 pr-2 text-center">Duration</th>
                  <th className="py-2.5 pr-2 text-right">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-900 text-gray-300">
                {filteredInvestments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500 font-bold uppercase">
                      No matching assets found on active filters.
                    </td>
                  </tr>
                ) : (
                  filteredInvestments.map(inv => {
                    const client = users.find(u => u.id === inv.userId);
                    return (
                      <tr key={inv.id} className="hover:bg-slate-900/40 transition">
                        <td className="py-3 pr-2">
                          <span className="block font-bold text-white truncate max-w-[120px]">{client ? `${client.firstName} ${client.lastName}` : "Client Deleted"}</span>
                          <span className="block text-[9px] text-gray-500 truncate max-w-[120px]">{client ? client.email : ""}</span>
                        </td>
                        <td className="py-3 pr-2 uppercase font-extrabold text-[#00F09E] text-[10px]">
                          {inv.plan}
                        </td>
                        <td className="py-3 pr-2 text-right font-bold text-white">
                          ₹{inv.amount.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 pr-2 text-center text-gray-400">
                          {inv.duration}m
                        </td>
                        <td className="py-3 pr-2 text-center">
                          <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                            inv.status === "pending" ? "bg-amber-300/10 text-amber-400" :
                            inv.status === "active" ? "bg-emerald-500/15 text-[#00F09E]" :
                            "bg-blue-400/15 text-blue-400"
                          }`}>
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          {inv.status === "pending" ? (
                            <button
                              onClick={() => handleApprovePendingInvestment(inv.id)}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-[9px] uppercase rounded-lg transition tracking-wide cursor-pointer flex items-center gap-1"
                              title="Acknowledge & Activate Deposit"
                            >
                              <Check className="w-3 h-3" /> Approve
                            </button>
                          ) : (
                            <span className="text-[9px] text-gray-650 font-bold uppercase">Confirmed</span>
                          )}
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

      {/* SECURE REGISTERED USER KYC VERIFICATIONS GRID */}
      <div className="bg-gray-950 border border-gray-900 p-6 rounded-3xl space-y-4">
        <div className="border-b border-gray-900 pb-2.5 flex items-center gap-1.5 font-mono">
          <UserCheck className="text-[#00F09E] w-4.5 h-4.5" />
          <span className="text-xs font-bold text-white uppercase">Client KYC Compliance Desk</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[11px] font-mono text-left">
            <thead>
              <tr className="border-b border-gray-900 text-gray-500 uppercase font-bold">
                <th className="py-2.5">User Details</th>
                <th className="py-2.5">Reg. Date</th>
                <th className="py-2.5">PAN / ID details</th>
                <th className="py-2.5">DOB / Address</th>
                <th className="py-2.5">Status</th>
                <th className="py-2.5 text-right">Verification Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-900 text-gray-300">
              {users.filter(u => u.role !== "admin").map(u => {
                const kyc = getKycData(u.id);
                const hasKyc = !!kyc && kyc.status !== "Not Submitted";
                
                return (
                  <tr key={u.id} className="hover:bg-slate-900/40 transition">
                    <td className="py-3">
                      <span className="block font-bold text-white">{u.firstName} {u.lastName}</span>
                      <span className="block text-[9px] text-gray-500">{u.email}</span>
                    </td>
                    <td className="py-3 text-gray-400">
                      {new Date(u.registeredAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="py-3 text-gray-300 font-bold">
                      {hasKyc ? kyc.pan : <span className="text-gray-600 font-normal">No Pan</span>}
                    </td>
                    <td className="py-3 text-gray-450 text-[10px] max-w-[150px] truncate">
                      {hasKyc ? `${kyc.dob} — ${kyc.address}` : "Not uploaded"}
                    </td>
                    <td className="py-3">
                      <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                        !hasKyc ? "bg-gray-800 text-gray-400" :
                        kyc.status === "Pending Review" ? "bg-amber-300/10 text-amber-400 animate-pulse" :
                        "bg-emerald-500/15 text-[#00F09E]"
                      }`}>
                        {hasKyc ? kyc.status : "Not Submitted"}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      {hasKyc && kyc.status === "Pending Review" ? (
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => handleVerifyKyc(u.id, true)}
                            className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 px-2 py-1 rounded text-[9px] font-bold uppercase cursor-pointer"
                          >
                            Verify Correct
                          </button>
                          <button
                            onClick={() => handleVerifyKyc(u.id, false)}
                            className="bg-slate-900 hover:bg-slate-800 text-rose-400 border border-gray-900 px-2 py-1 rounded text-[9px] font-bold uppercase cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[9px] text-gray-600 font-semibold uppercase">Review Closed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
