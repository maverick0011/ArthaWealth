import React, { useState, useEffect } from "react";
import { ShieldCheck, Mail, Lock, User, Eye, EyeOff, AlertCircle, Copy, Check, Sparkles } from "lucide-react";
import { User as UserType } from "../types";

interface AuthScreenProps {
  onLoginSuccess: (user: UserType) => void;
  isDarkMode?: boolean;
}

export default function AuthScreen({ onLoginSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  
  // Login fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  
  // Register fields
  const [regFirstName, setRegFirstName] = useState("");
  const [regLastName, setRegLastName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Admin Credentials Modal State
  const [showAdminSetupModal, setShowAdminSetupModal] = useState(false);
  const [generatedAdminPw, setGeneratedAdminPw] = useState("");
  const [isCopied, setIsCopied] = useState(false);

  // Auto-generate admin account on first boot if not present
  useEffect(() => {
    try {
      const usersRaw = localStorage.getItem("aw_users");
      const users: UserType[] = usersRaw ? JSON.parse(usersRaw) : [];
      
      const adminExists = users.some(u => u.email === "mavbharath01@gmail.com");
      
      if (!adminExists) {
        // Generate random 12-char secure password
        const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const lower = "abcdefghijklmnopqrstuvwxyz";
        const digits = "0123456789";
        const spec = "!@#$%^&*()_+-=";
        const all = upper + lower + digits + spec;
        
        let pw = "";
        // Ensure at least one of each class is present
        pw += upper[Math.floor(Math.random() * upper.length)];
        pw += lower[Math.floor(Math.random() * lower.length)];
        pw += digits[Math.floor(Math.random() * digits.length)];
        pw += spec[Math.floor(Math.random() * spec.length)];
        
        for (let i = 4; i < 12; i++) {
          pw += all[Math.floor(Math.random() * all.length)];
        }
        
        // Shuffle password
        const shuffledPw = pw.split("").sort(() => Math.random() - 0.5).join("");

        const passwordHash = btoa(shuffledPw + "_salt_secret");
        
        const adminUser: UserType = {
          id: "u_admin_" + Math.random().toString(36).substr(2, 9),
          firstName: "Admin",
          lastName: "Master",
          email: "mavbharath01@gmail.com",
          passwordHash: passwordHash,
          role: "admin",
          registeredAt: new Date().toISOString(),
          referralCode: "ADM123"
        };
        
        users.push(adminUser);
        localStorage.setItem("aw_users", JSON.stringify(users));
        
        // Check if shown before
        const isShownBefore = localStorage.getItem("aw_admin_pw_shown");
        if (!isShownBefore) {
          setGeneratedAdminPw(shuffledPw);
          setShowAdminSetupModal(true);
        }
      }
    } catch (err) {
      console.error("Failed to seed admin registry index. Local data corrupted.", err);
    }
  }, []);

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(generatedAdminPw);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDismissAdminModal = () => {
    localStorage.setItem("aw_admin_pw_shown", "true");
    setShowAdminSetupModal(false);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    
    if (!loginEmail || !loginPassword) {
      setError("Please complete all credentials fields.");
      return;
    }
    
    try {
      const usersRaw = localStorage.getItem("aw_users");
      const users: UserType[] = usersRaw ? JSON.parse(usersRaw) : [];
      
      const foundUser = users.find(u => u.email.toLowerCase() === loginEmail.toLowerCase());
      if (!foundUser) {
        setError("Invalid email or password.");
        return;
      }
      
      const hashedProvided = btoa(loginPassword + "_salt_secret");
      if (foundUser.passwordHash !== hashedProvided) {
        setError("Invalid email or password.");
        return;
      }
      
      // Store session
      sessionStorage.setItem("aw_session", JSON.stringify(foundUser));
      onLoginSuccess(foundUser);
    } catch {
      setError("Database parse mismatch. System reset might be needed.");
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    
    if (!regFirstName || !regLastName || !regEmail || !regPassword || !regConfirmPassword) {
      setError("Please complete all core registry fields.");
      return;
    }
    
    if (regPassword !== regConfirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    
    if (regPassword.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      const usersRaw = localStorage.getItem("aw_users");
      const users: UserType[] = usersRaw ? JSON.parse(usersRaw) : [];
      
      const emailExists = users.some(u => u.email.toLowerCase() === regEmail.toLowerCase());
      if (emailExists) {
        setError("An account with this email already exists.");
        return;
      }
      
      const referCode = (regFirstName.substring(0, 3) + Math.floor(100 + Math.random() * 900)).toUpperCase();
      const hashedPw = btoa(regPassword + "_salt_secret");
      
      const newUser: UserType = {
        id: "u_usr_" + Math.random().toString(36).substr(2, 9),
        firstName: regFirstName,
        lastName: regLastName,
        email: regEmail,
        passwordHash: hashedPw,
        role: regEmail.toLowerCase() === "mavbharath01@gmail.com" ? "admin" : "user",
        registeredAt: new Date().toISOString(),
        referralCode: referCode
      };
      
      users.push(newUser);
      localStorage.setItem("aw_users", JSON.stringify(users));
      
      setSuccessMessage("Registration successful! You may now sign in.");
      setMode("LOGIN");
      
      // Clear out fields
      setLoginEmail(regEmail);
      setLoginPassword("");
      
      setRegFirstName("");
      setRegLastName("");
      setRegEmail("");
      setRegPassword("");
      setRegConfirmPassword("");
    } catch {
      setError("Error writing registration credentials. Contact helpdesk.");
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-white flex items-center justify-center p-4">
      {/* SPINNER/LOAD OVERLAY */}
      <div className="absolute top-6 left-6 flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center font-bold text-[#00F09E] text-xs font-mono">
          AW
        </div>
        <span className="text-xs font-extrabold font-mono uppercase tracking-widest text-white">ARTHA<span className="text-[#00F09E]">WEALTH</span></span>
      </div>

      <div className="max-w-md w-full my-12 bg-gray-950 p-8 rounded-3xl border border-gray-900 shadow-2xl relative space-y-6 text-center select-none">
        
        {/* APP TITLE HEADER */}
        <div>
          <div className="mx-auto w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/20 mb-3 animate-pulse">
            <ShieldCheck className="w-9 h-9 text-[#00F09E]" />
          </div>
          <h2 className="text-2xl font-black font-sans text-white tracking-tight">ARTHA<span className="text-[#00F09E]">WEALTH</span></h2>
          <p className="text-[10px] text-gray-400 font-mono font-bold tracking-widest uppercase mt-1">Smart Wealth Management for Visionaries</p>
        </div>

        {/* FEEDBACK STATUS */}
        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 px-3 py-2.5 rounded-xl text-rose-400 text-xs flex items-center gap-2 font-mono text-left">
            <AlertCircle className="w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMessage && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 px-3 py-2.5 rounded-xl text-emerald-400 text-xs flex items-center gap-2 font-mono text-left">
            <ShieldCheck className="w-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {mode === "LOGIN" ? (
          /* LOGIN PANEL */
          <form onSubmit={handleLogin} className="space-y-4 text-left font-mono text-[11px]">
            <div>
              <label className="block text-gray-400 mb-1 font-semibold uppercase tracking-wider">Investor Account Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 w-4 h-4 text-gray-500" />
                <input
                  type="email"
                  required
                  placeholder="E.g., investor@artha.in"
                  value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                  className="w-full bg-[#0E0E10] border border-gray-900 rounded-2xl py-2.5 pl-10 pr-4 text-xs font-mono focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-400 mb-1 font-semibold uppercase tracking-wider">Access Pass Key</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-gray-500" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Enter access passphrase"
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  className="w-full bg-[#0E0E10] border border-gray-900 rounded-2xl py-2.5 pl-10 pr-10 text-xs font-mono focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3.5 text-gray-500 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#00F09E] hover:bg-[#00D08A] text-slate-950 font-bold text-xs uppercase tracking-wider rounded-2xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/10 mt-6"
            >
              Sign In to Portfolio
            </button>
            
            <div className="text-center pt-2">
              <span className="text-gray-500">New around here? </span>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setMode("REGISTER");
                }}
                className="text-[#00F09E] hover:underline font-bold"
              >
                Create Account
              </button>
            </div>
          </form>
        ) : (
          /* REGISTRATION PANEL */
          <form onSubmit={handleRegister} className="space-y-3.5 text-left font-mono text-[11px]">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-gray-400 mb-1 font-semibold uppercase tracking-wider">First Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-500" />
                  <input
                    type="text"
                    required
                    placeholder="First"
                    value={regFirstName}
                    onChange={e => setRegFirstName(e.target.value)}
                    className="w-full bg-[#0E0E10] border border-gray-900 rounded-2xl py-2 pl-8 pr-2 text-xs font-mono focus:border-emerald-500 focus:outline-none text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-gray-400 mb-1 font-semibold uppercase tracking-wider">Last Name</label>
                <input
                  type="text"
                  required
                  placeholder="Last"
                  value={regLastName}
                  onChange={e => setRegLastName(e.target.value)}
                  className="w-full bg-[#0E0E10] border border-gray-900 rounded-2xl py-2 px-3 text-xs font-mono focus:border-emerald-500 focus:outline-none text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-400 mb-1 font-semibold uppercase tracking-wider">Valid Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-500" />
                <input
                  type="email"
                  required
                  placeholder="investor@artha.in"
                  value={regEmail}
                  onChange={e => setRegEmail(e.target.value)}
                  className="w-full bg-[#0E0E10] border border-gray-900 rounded-2xl py-2 pl-9 pr-2 text-xs font-mono focus:border-emerald-500 focus:outline-none text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-400 mb-1 font-semibold uppercase tracking-wider">Choose Strong Pass Key</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-500" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Min. 8 chars"
                  value={regPassword}
                  onChange={e => setRegPassword(e.target.value)}
                  className="w-full bg-[#0E0E10] border border-gray-900 rounded-2xl py-2 pl-9 pr-10 text-xs font-mono focus:border-emerald-500 focus:outline-none text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-gray-500 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-gray-400 mb-1 font-semibold uppercase tracking-wider">Confirm Your Password</label>
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="Match password above"
                value={regConfirmPassword}
                onChange={e => setRegConfirmPassword(e.target.value)}
                className="w-full bg-[#0E0E10] border border-gray-900 rounded-2xl py-2 px-3 text-xs font-mono focus:border-emerald-500 focus:outline-none text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#00F09E] hover:bg-[#00D08A] text-slate-950 font-bold text-xs uppercase tracking-wider rounded-2xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/10 mt-6"
            >
              Sign Up For Access
            </button>
            
            <div className="text-center pt-2">
              <span className="text-gray-500">Registered member? </span>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setMode("LOGIN");
                }}
                className="text-[#00F09E] hover:underline font-bold"
              >
                Sign In
              </button>
            </div>
          </form>
        )}

      </div>

      {/* ADMIN CONSOLE CREATION MODAL */}
      {showAdminSetupModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="max-w-md w-full bg-slate-900 border border-emerald-500/30 p-8 rounded-3xl shadow-2xl space-y-6 text-center text-white relative">
            <div className="mx-auto w-16 h-16 bg-[#00F09E]/10 rounded-2xl flex items-center justify-center border border-[#00F09E]/30 mb-2">
              <Sparkles className="w-8 h-8 text-[#00F09E]" />
            </div>
            
            <div className="space-y-1">
              <h3 className="text-xl font-black font-mono tracking-tight text-white uppercase">Platform Administrator Seeded</h3>
              <p className="text-xs text-gray-400">Generated automatically for administrative audit actions.</p>
            </div>

            <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl text-left text-xs leading-relaxed font-mono text-emerald-300">
              ⚡ **Admin Username:** `mavbharath01@gmail.com`
              <p className="mt-2">The system has generated a 12-character high-entropy pass key. Store this immediately. It is shown **once** and never cached in plain text.</p>
            </div>

            <div className="bg-slate-950 border border-gray-800 rounded-2xl p-4 flex items-center justify-between font-mono gap-4">
              <span className="text-[#00F09E] font-bold text-lg select-all tracking-wider md:tracking-widest">{generatedAdminPw}</span>
              <button
                onClick={handleCopyPassword}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-gray-400 hover:text-white transition cursor-pointer shrink-0"
                title="Copy Password"
              >
                {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>

            <button
              onClick={handleDismissAdminModal}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-2xl transition cursor-pointer"
            >
              I Have Saved This Password Properly
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
