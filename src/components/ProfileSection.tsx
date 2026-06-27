import React, { useState, useEffect } from "react";
import { AlertCircle, ShieldCheck, UserCheck, Shield, Key } from "lucide-react";
import { User, KYCData } from "../types";

interface ProfileSectionProps {
  user: User;
  onProfileUpdated: () => void;
}

export default function ProfileSection({ user, onProfileUpdated }: ProfileSectionProps) {
  // Password modification
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  
  // KYC State
  const [kycFullname, setKycFullname] = useState("");
  const [kycPan, setKycPan] = useState("");
  const [kycDob, setKycDob] = useState("");
  const [kycAddress, setKycAddress] = useState("");
  const [kycStatusMsg, setKycStatusMsg] = useState<"Not Submitted" | "Pending Review" | "Verified">("Not Submitted");

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const initials = (user.firstName.substring(0, 1) + user.lastName.substring(0, 1)).toUpperCase();

  // Load current user's KYC details
  const loadKyc = () => {
    try {
      const kRaw = localStorage.getItem("aw_kyc");
      if (!kRaw) return;
      const parsed = JSON.parse(kRaw);
      const userKyc: KYCData = parsed[user.id];
      if (userKyc) {
        setKycFullname(userKyc.fullname || "");
        setKycPan(userKyc.pan || "");
        setKycDob(userKyc.dob || "");
        setKycAddress(userKyc.address || "");
        setKycStatusMsg(userKyc.status || "Not Submitted");
      }
    } catch {
      console.error("Failed to parse KYC local storage indexes.");
    }
  };

  useEffect(() => {
    loadKyc();
  }, [user]);

  // Submit KYC compliance form
  const handleKycSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess("");
    setError("");

    if (!kycFullname || !kycPan || !kycDob || !kycAddress) {
      setError("Please complete all KYC identity values.");
      return;
    }

    try {
      const kRaw = localStorage.getItem("aw_kyc");
      const parsed = kRaw ? JSON.parse(kRaw) : {};
      
      const updated: KYCData = {
        fullname: kycFullname,
        pan: kycPan.toUpperCase(),
        dob: kycDob,
        address: kycAddress,
        status: "Pending Review"
      };

      parsed[user.id] = updated;
      localStorage.setItem("aw_kyc", JSON.stringify(parsed));
      setKycStatusMsg("Pending Review");
      setSuccess("Your KYC files have been submitted successfully. Status is: Pending Review.");
      onProfileUpdated();
    } catch {
      setError("Failed to record KYC compliance details.");
    }
  };

  // Modify user password
  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess("");
    setError("");

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setError("Please complete all password modifiers.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError("Confirm password doesn't match new password.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    try {
      const usersRaw = localStorage.getItem("aw_users");
      const usersList: User[] = usersRaw ? JSON.parse(usersRaw) : [];
      
      const foundIdx = usersList.findIndex(u => u.id === user.id);
      if (foundIdx === -1) {
        setError("User validation failed. Log in again.");
        return;
      }

      // Check current password hashing
      const currentHashed = btoa(currentPassword + "_salt_secret");
      if (usersList[foundIdx].passwordHash !== currentHashed) {
        setError("The current password provided is incorrect.");
        return;
      }

      // Update password
      const newHashed = btoa(newPassword + "_salt_secret");
      usersList[foundIdx].passwordHash = newHashed;
      localStorage.setItem("aw_users", JSON.stringify(usersList));

      // Update sessionStorage
      const sessionUser = JSON.parse(sessionStorage.getItem("aw_session") || "{}");
      sessionUser.passwordHash = newHashed;
      sessionStorage.setItem("aw_session", JSON.stringify(sessionUser));

      setSuccess("Your platform password has been updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch {
      setError("Internal error committing password change.");
    }
  };

  return (
    <div className="space-y-6 text-left">
      
      {/* HEADER SECTION PROFILE */}
      <div className="bg-gray-950 border border-gray-900 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-center gap-6 select-none font-mono text-center md:text-left">
        <div className="w-20 h-20 bg-emerald-500/10 border-2 border-[#00F09E] text-[#00F09E] rounded-full flex items-center justify-center font-extrabold text-2xl tracking-tighter shadow-inner">
          {initials}
        </div>

        <div className="flex-1 space-y-1">
          <h3 className="text-xl font-bold font-sans text-white tracking-tight">{user.firstName} {user.lastName}</h3>
          
          <div className="flex flex-wrap justify-center md:justify-start items-center gap-2.5 text-[10px] text-gray-500 font-bold uppercase tracking-wider">
            <span>Email: <span className="text-gray-300 normal-case">{user.email}</span></span>
            <span className="text-gray-800">|</span>
            <span>Registered: <span className="text-gray-300">{new Date(user.registeredAt).toLocaleDateString("en-IN")}</span></span>
          </div>
          
          <div className="flex flex-wrap justify-center md:justify-start items-center gap-3 pt-2">
            <span className={`inline-block text-[10px] px-2.5 py-1 rounded-xl border font-bold uppercase ${
              kycStatusMsg === "Verified" ? "bg-emerald-500/10 border-emerald-500/20 text-[#00F09E]" :
              kycStatusMsg === "Pending Review" ? "bg-amber-300/10 border-amber-300/20 text-amber-500 animate-pulse" :
              "bg-rose-500/10 border-rose-500/20 text-rose-500"
            }`}>
              KYC: {kycStatusMsg}
            </span>

            <span className="text-[10px] bg-slate-900 border border-gray-900 px-2.5 py-1 rounded-xl text-gray-300 font-bold font-mono">
              Referral Code: <span className="text-[#00F09E] font-black">{user.referralCode}</span>
            </span>
          </div>
        </div>
      </div>

      {/* FEEDBACK POPUPS */}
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

      {/* CORE FORMS WRAPPER */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* COMPLIANCE IDENTITY VERIFICATION KYC (Form 1) */}
        <div className="bg-gray-950 border border-gray-900 p-6 rounded-3xl space-y-4">
          <div className="border-b border-gray-900 pb-2 flex items-center gap-1.5 font-mono">
            <UserCheck className="text-[#00F09E] w-4.5 h-4.5" />
            <h4 className="text-xs font-bold text-white uppercase">Client KYC Verification</h4>
          </div>

          {kycStatusMsg === "Verified" ? (
            <div className="py-12 text-center text-gray-500 text-xs font-mono select-none space-y-2">
              <ShieldCheck className="w-12 h-12 text-[#00F09E] mx-auto mb-2" />
              <span className="block font-bold text-white uppercase tracking-wider">KYC Compliance Verified</span>
              <p className="text-[10px] text-gray-600 max-w-xs mx-auto leading-normal">Your identity records have been reviewed and approved. Capital operations are fully activated.</p>
            </div>
          ) : (
            <form onSubmit={handleKycSubmit} className="space-y-3 font-mono text-[11px]">
              <div>
                <label className="block text-gray-400 mb-1 font-semibold uppercase">Legal Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="As written on PAN Identity Card"
                  value={kycFullname}
                  onChange={e => setKycFullname(e.target.value)}
                  className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-400 mb-1 font-semibold uppercase">PAN Number</label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    placeholder="ABCDE1234F"
                    value={kycPan}
                    onChange={e => setKycPan(e.target.value.toUpperCase())}
                    className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white uppercase font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1 font-semibold uppercase">Date of Birth</label>
                  <input
                    type="date"
                    required
                    value={kycDob}
                    onChange={e => setKycDob(e.target.value)}
                    className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-400 mb-1 font-semibold uppercase">Current Residential Address</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Complete current communication address"
                  value={kycAddress}
                  onChange={e => setKycAddress(e.target.value)}
                  className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white resize-none font-mono"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#00F09E] hover:bg-[#00D08A] text-slate-950 font-extrabold text-[10px] uppercase rounded-xl transition cursor-pointer flex items-center justify-center gap-1"
              >
                <Shield className="w-3.5 h-3.5" /> Submit Compliance KYC
              </button>
            </form>
          )}
        </div>

        {/* SECURITY PASSWORD CONTROLS (Form 2) */}
        <div className="bg-gray-950 border border-gray-900 p-6 rounded-3xl space-y-4">
          <div className="border-b border-gray-900 pb-2 flex items-center gap-1.5 font-mono">
            <Key className="text-[#00F09E] w-4.5 h-4.5" />
            <h4 className="text-xs font-bold text-white uppercase">Security Key Credentials</h4>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-3 font-mono text-[11px]">
            <div>
              <label className="block text-gray-400 mb-1 font-semibold uppercase">Current Platform Pass Key</label>
              <input
                type="password"
                required
                placeholder="Verify old platform password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white"
              />
            </div>

            <div>
              <label className="block text-gray-400 mb-1 font-semibold uppercase">New Platform Pass Key</label>
              <input
                type="password"
                required
                placeholder="Choose high complexity (min 8 chars)"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white"
              />
            </div>

            <div>
              <label className="block text-gray-400 mb-1 font-semibold uppercase">Confirm New Pass Key</label>
              <input
                type="password"
                required
                placeholder="Re-write your new pass key"
                value={confirmNewPassword}
                onChange={e => setConfirmNewPassword(e.target.value)}
                className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#00F09E] hover:bg-[#00D08A] text-slate-950 font-extrabold text-[10px] uppercase rounded-xl transition cursor-pointer flex items-center justify-center gap-1"
            >
              <Key className="w-3.5 h-3.5" /> Modify Passkey credentials
            </button>
          </form>
        </div>

      </div>

    </div>
  );
}
