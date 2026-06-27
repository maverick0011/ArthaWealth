import React, { useState, useEffect } from "react";
import { Bell, CheckSquare, ShieldCheck, Mail, Calendar, Info, RefreshCw, Layers } from "lucide-react";
import { NotificationItem } from "../types";

interface NotificationsScreenProps {
  userId: string;
  onNotificationsChanged: () => void;
}

export default function NotificationsScreen({ userId, onNotificationsChanged }: NotificationsScreenProps) {
  const [items, setItems] = useState<NotificationItem[]>([]);

  const loadNotifications = () => {
    try {
      const nRaw = localStorage.getItem("aw_notifications");
      if (!nRaw) return;
      const parsed = JSON.parse(nRaw);
      const userNotifs: NotificationItem[] = parsed[userId] || [];
      setItems(userNotifs);
    } catch {
      console.error("Failed to load notifications registry.");
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [userId]);

  const handleMarkAsRead = (id: string) => {
    try {
      const nRaw = localStorage.getItem("aw_notifications");
      if (!nRaw) return;
      const parsed = JSON.parse(nRaw);
      const userNotifs: NotificationItem[] = parsed[userId] || [];

      const updated = userNotifs.map(it => {
        if (it.id === id) {
          return { ...it, read: true };
        }
        return it;
      });

      parsed[userId] = updated;
      localStorage.setItem("aw_notifications", JSON.stringify(parsed));
      setItems(updated);
      onNotificationsChanged();
    } catch {
      console.error("Alert modification failed.");
    }
  };

  const handleMarkAllAsRead = () => {
    try {
      const nRaw = localStorage.getItem("aw_notifications");
      if (!nRaw) return;
      const parsed = JSON.parse(nRaw);
      const userNotifs: NotificationItem[] = parsed[userId] || [];

      const updated = userNotifs.map(it => ({ ...it, read: true }));

      parsed[userId] = updated;
      localStorage.setItem("aw_notifications", JSON.stringify(parsed));
      setItems(updated);
      onNotificationsChanged();
    } catch {
      console.error("Marking all read failed.");
    }
  };

  return (
    <div className="bg-gray-950 border border-gray-900 rounded-3xl p-6 shadow-xl text-left space-y-4">
      
      {/* HEADER BAR FOR ALERTS */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-900 pb-3 gap-3">
        <div className="flex items-center gap-2 font-mono">
          <Bell className="text-[#00F09E] w-5 h-5 animate-bounce-slow" />
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-tight">System Alerts Log</h3>
            <p className="text-[10px] text-gray-400">Transaction handshakes and compliance reports.</p>
          </div>
        </div>

        {items.some(it => !it.read) && (
          <button
            onClick={handleMarkAllAsRead}
            className="text-[10px] font-bold font-mono text-[#00F09E] bg-[#00F09E]/10 hover:bg-[#00F09E]/15 border border-[#00F09E]/25 px-2.5 py-1.5 rounded-xl transition cursor-pointer"
          >
            Mark All Read
          </button>
        )}
      </div>

      {/* NOTIFICATIONS CONTAINER */}
      <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1 scrollbar-thin select-none">
        {items.length === 0 ? (
          <div className="text-center py-16 text-gray-500 text-xs font-mono">
            <Bell className="w-8 h-8 text-gray-700 mx-auto mb-2" />
            No new notifications inside your log vault.
          </div>
        ) : (
          items.map(it => (
            <div
              key={it.id}
              onClick={() => {
                if (!it.read) handleMarkAsRead(it.id);
              }}
              className={`p-4 rounded-2xl border transition relative flex items-start gap-3 text-left ${
                it.read
                  ? "bg-[#0A0A0C] border-gray-900 text-gray-400"
                  : "bg-emerald-500/5 border-emerald-500/20 text-white cursor-pointer hover:border-emerald-500/35"
              }`}
            >
              <span className="text-xl shrink-0 pt-0.5 filter drop-shadow">{it.icon || "🔔"}</span>

              <div className="flex-1 space-y-1 font-mono text-[11px]">
                <p className="leading-relaxed">{it.message}</p>
                <span className="text-[9px] text-gray-500 block">
                  {new Date(it.timestamp).toLocaleDateString("en-IN")} @ {new Date(it.timestamp).toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              {!it.read && (
                <div className="w-1.5 h-1.5 rounded-full bg-[#00F09E] shrink-0 mt-2" title="Unread" />
              )}
            </div>
          ))
        )}
      </div>

    </div>
  );
}
