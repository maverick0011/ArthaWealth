import React, { useState, useEffect, useRef } from "react";
import { Lock, Unlock, Search, Plus, Trash2, Shield, Save, AlertCircle, RefreshCw } from "lucide-react";
import { EncryptedNote, DecryptedNote } from "../types";
import { encryptText, decryptText } from "../lib/encryption";

interface NotesSectionProps {
  userId: string;
  userPasswordInput: string; // fallback password helper
}

export default function NotesSection({ userId }: NotesSectionProps) {
  const [password, setPassword] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<DecryptedNote[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  
  // Note inputs
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  
  const [isSaving, setIsSaving] = useState(false);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Load encrypted notes from localStorage and decrypt them
  const loadAndDecryptNotes = async (decryptionPassword: string) => {
    try {
      setError("");
      const storedNotesRaw = localStorage.getItem("aw_notes");
      const allEncryptedNotes = storedNotesRaw ? JSON.parse(storedNotesRaw) : {};
      const userEncryptedNotes: EncryptedNote[] = allEncryptedNotes[userId] || [];
      
      const decryptedList: DecryptedNote[] = [];
      
      for (const enc of userEncryptedNotes) {
        try {
          const rawText = await decryptText(enc.encryptedData, enc.iv, enc.salt, decryptionPassword);
          const parsed = JSON.parse(rawText);
          decryptedList.push({
            id: enc.id,
            title: parsed.title,
            body: parsed.body,
            timestamp: enc.timestamp
          });
        } catch {
          throw new Error("Invalid decryption key or corrupted notes datastore.");
        }
      }

      setNotes(decryptedList);
      setIsUnlocked(true);
      setError("");
      
      if (decryptedList.length > 0) {
        setActiveNoteId(decryptedList[0].id);
        setNoteTitle(decryptedList[0].title);
        setNoteBody(decryptedList[0].body);
      }
    } catch (err: any) {
      setError(err.message || "Failed to unlock notes. Ensure your password is correct.");
    }
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError("Please enter your current platform password.");
      return;
    }
    loadAndDecryptNotes(password);
  };

  // Safe save function: encrypts note and writes user's encrypted notes array to localStorage
  const saveNoteToLocalStorage = async (id: string, title: string, body: string) => {
    try {
      setIsSaving(true);
      const plaintext = JSON.stringify({ title, body });
      const encrypted = await encryptText(plaintext, password);
      
      const storedNotesRaw = localStorage.getItem("aw_notes");
      const allEncryptedNotes = storedNotesRaw ? JSON.parse(storedNotesRaw) : {};
      const userEncryptedNotes: EncryptedNote[] = allEncryptedNotes[userId] || [];
      
      // Update existing or add new
      const index = userEncryptedNotes.findIndex(n => n.id === id);
      const encItem: EncryptedNote = {
        id,
        encryptedData: encrypted.ciphertext,
        iv: encrypted.iv,
        salt: encrypted.salt,
        timestamp: new Date().toISOString()
      };
      
      if (index >= 0) {
        userEncryptedNotes[index] = encItem;
      } else {
        userEncryptedNotes.push(encItem);
      }
      
      allEncryptedNotes[userId] = userEncryptedNotes;
      localStorage.setItem("aw_notes", JSON.stringify(allEncryptedNotes));
      
      // Update decrypyted list too
      setNotes(prev => {
        const idx = prev.findIndex(n => n.id === id);
        const item = { id, title, body, timestamp: encItem.timestamp };
        if (idx >= 0) {
          const c = [...prev];
          c[idx] = item;
          return c;
        } else {
          return [...prev, item];
        }
      });
    } catch {
      setError("Failed to encrypt and save notes keyframes.");
    } finally {
      setTimeout(() => setIsSaving(false), 300);
    }
  };

  const handleCreateNote = async () => {
    if (!isUnlocked) return;
    const newId = "note_" + Math.random().toString(36).substr(2, 9);
    const title = "Untitled Note";
    const body = "";
    
    await saveNoteToLocalStorage(newId, title, body);
    setActiveNoteId(newId);
    setNoteTitle(title);
    setNoteBody(body);
  };

  const handleDeleteNote = (id: string) => {
    if (!window.confirm("Are you sure you want to delete this encrypted note?")) return;
    
    const storedNotesRaw = localStorage.getItem("aw_notes");
    const allEncryptedNotes = storedNotesRaw ? JSON.parse(storedNotesRaw) : {};
    const userEncryptedNotes: EncryptedNote[] = allEncryptedNotes[userId] || [];
    
    const updated = userEncryptedNotes.filter((n: EncryptedNote) => n.id !== id);
    allEncryptedNotes[userId] = updated;
    localStorage.setItem("aw_notes", JSON.stringify(allEncryptedNotes));
    
    const decryptedUpdated = notes.filter(n => n.id !== id);
    setNotes(decryptedUpdated);
    
    if (activeNoteId === id) {
      if (decryptedUpdated.length > 0) {
        setActiveNoteId(decryptedUpdated[0].id);
        setNoteTitle(decryptedUpdated[0].title);
        setNoteBody(decryptedUpdated[0].body);
      } else {
        setActiveNoteId(null);
        setNoteTitle("");
        setNoteBody("");
      }
    }
  };

  // Debounced Auto-save triggers when noteTitle or noteBody updates
  useEffect(() => {
    if (!isUnlocked || !activeNoteId) return;
    
    // Find active note on list to check if values actually changed
    const activeNote = notes.find(n => n.id === activeNoteId);
    if (activeNote && activeNote.title === noteTitle && activeNote.body === noteBody) {
      return;
    }

    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    
    autoSaveTimerRef.current = setTimeout(() => {
      saveNoteToLocalStorage(activeNoteId, noteTitle, noteBody);
    }, 1000);
    
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [noteTitle, noteBody]);

  // Load right note into editor when activeNoteId changes
  useEffect(() => {
    if (!activeNoteId) return;
    const current = notes.find(n => n.id === activeNoteId);
    if (current) {
      setNoteTitle(current.title);
      setNoteBody(current.body);
    }
  }, [activeNoteId]);

  const filteredNotes = notes.filter(note =>
    note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.body.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isUnlocked) {
    return (
      <div className="max-w-md mx-auto my-12 bg-gray-950 p-6 rounded-3xl border border-gray-900 shadow-xl text-center">
        <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-500/20">
          <Lock className="w-8 h-8 text-[#00F09E]" />
        </div>
        
        <h3 className="text-xl font-bold text-white tracking-tight">End-to-End Encrypted Storage</h3>
        <p className="text-xs text-gray-400 mt-2 mb-6 leading-relaxed">
          Your private ledger notes are encrypted with **AES-GCM**. They are protected locally. We derive a 256-bit symmetric key in-memory via **PBKDF2** using your login password.
        </p>

        <form onSubmit={handleUnlock} className="space-y-4 text-left">
          <div className="font-mono text-xs">
            <label className="block text-gray-400 mb-1 font-semibold uppercase tracking-wider">Confirm Your Platform Password</label>
            <input
              type="password"
              required
              placeholder="Enter password to unlock"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-slate-900 border border-gray-800 rounded-2xl py-2.5 px-4 text-xs font-mono focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-white"
            />
          </div>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 px-3 py-2.5 rounded-xl text-rose-400 text-xs flex items-center gap-2 font-mono">
              <AlertCircle className="w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 bg-[#00F09E] hover:bg-[#00D08A] text-slate-950 font-bold text-xs uppercase tracking-wider rounded-2xl transition cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10"
          >
            <Unlock className="w-4 h-4" />
            Unlock Encrypted Vault
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="bg-gray-950 border border-gray-900 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row h-[550px] overflow-hidden gap-6">
      
      {/* SIDEBAR NOTES LIST */}
      <div className="w-full md:w-80 flex flex-col h-full border-r border-gray-900 pr-0 md:pr-6 gap-4">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-bold text-white uppercase tracking-tight flex items-center gap-1.5 font-mono">
            <Shield className="text-[#00F09E] w-4 h-4" />
            E2E Encrypted Notes 🔒
          </h3>
          <button
            onClick={handleCreateNote}
            className="bg-emerald-500/10 hover:bg-emerald-500/20 text-[#00F09E] border border-emerald-500/25 px-2.5 py-1.5 rounded-xl transition text-xs font-mono font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> New Note
          </button>
        </div>

        {/* SEARCH BAR */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search private vaults..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-[#0E0E10] border border-gray-900 rounded-xl py-2 pl-9 pr-4 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {/* NOTES ROWS */}
        <div className="flex-1 overflow-y-auto space-y-2 select-none scrollbar-thin">
          {filteredNotes.length === 0 ? (
            <div className="text-center py-12 text-gray-500 text-xs font-mono">
              No private notes found.
            </div>
          ) : (
            filteredNotes.map(n => (
              <div
                key={n.id}
                onClick={() => setActiveNoteId(n.id)}
                className={`p-3 rounded-2xl border transition text-left cursor-pointer relative group ${
                  activeNoteId === n.id
                    ? "bg-emerald-500/5 border-emerald-500/35 text-white"
                    : "bg-[#0E0E10] border-gray-900 hover:border-gray-800 text-gray-300"
                }`}
              >
                <h4 className="text-xs font-bold font-mono truncate pr-6">{n.title || "Untitled"}</h4>
                <p className="text-[10px] text-gray-500 font-mono truncate mt-1">
                  {n.body || "No additional text..."}
                </p>
                <span className="text-[9px] text-gray-600 font-mono block mt-2">
                  {new Date(n.timestamp).toLocaleDateString("en-IN")} @ {new Date(n.timestamp).toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit' })}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteNote(n.id);
                  }}
                  className="absolute right-2 top-2.5 opacity-0 group-hover:opacity-100 text-gray-500 hover:text-rose-500 p-1 rounded-lg transition"
                  title="Wipe Note"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* NOTE EDITOR CONTAINER */}
      <div className="flex-1 flex flex-col h-full bg-[#0E0E10] rounded-2xl border border-gray-900 p-5 gap-4">
        {activeNoteId ? (
          <div className="flex flex-col h-full gap-3 text-left">
            <div className="flex justify-between items-center border-b border-gray-900 pb-2">
              <span className="text-[10px] uppercase font-mono text-gray-500 flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-[#00F09E]" />
                Enclave Safe Handshake
              </span>
              
              <div className="flex items-center gap-2">
                {isSaving && (
                  <span className="text-[9px] text-[#00F09E] font-mono flex items-center gap-1 animate-pulse">
                    <RefreshCw className="w-3 h-3 animate-spin" /> Saving...
                  </span>
                )}
                <span className="text-[10px] text-gray-500 font-mono">
                  AES-256 Enabled
                </span>
              </div>
            </div>

            <input
              type="text"
              placeholder="Note Title..."
              value={noteTitle}
              onChange={e => setNoteTitle(e.target.value)}
              className="w-full bg-transparent text-sm font-bold font-mono text-white tracking-tight border-b border-transparent focus:border-emerald-500/20 pb-1.5 focus:outline-none"
            />

            <textarea
              placeholder="Start drafting your private investment thesis, strategy notes, or private observations..."
              value={noteBody}
              onChange={e => setNoteBody(e.target.value)}
              className="w-full flex-1 bg-transparent text-xs font-mono text-gray-300 placeholder-gray-600 resize-none focus:outline-none leading-relaxed"
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-[#0B0B0C] rounded-xl border border-gray-900/40">
            <Lock className="w-8 h-8 text-gray-700 mb-3" />
            <h4 className="text-xs font-bold font-mono text-gray-400 uppercase tracking-wider">No Active Enclave Slate</h4>
            <p className="text-[10px] text-gray-500 font-mono max-w-sm mt-1 mb-4 leading-normal">
              Select an existing ciphertext note from the sidebar or initiate a clean slate to begin writing.
            </p>
            <button
              onClick={handleCreateNote}
              className="px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/15 text-[#00F09E] border border-emerald-500/30 rounded-xl transition font-mono text-xs font-bold cursor-pointer"
            >
              ➕ Draft Setup
            </button>
          </div>
        )}
      </div>

    </div>
  );
}
