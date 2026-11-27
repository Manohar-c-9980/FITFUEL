import React, { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { useTheme } from "../../context/ThemeContext";
import api from "../../utils/api";
import toast from "react-hot-toast";

const NAV_ITEMS = [
  { to: "/admin", label: "Dashboard", icon: "📊", end: true },
  { to: "/admin/orders", label: "Orders", icon: "📦" },
  { to: "/admin/foods", label: "Foods", icon: "🍽️" },
  { to: "/admin/customers", label: "Customers", icon: "👥" },
  { to: "/admin/feedback", label: "Feedback", icon: "⭐" },
  { to: "/admin/reports", label: "Reports", icon: "📈" },
  { to: "/admin/settings", label: "Settings", icon: "⚙️" },
];

function formatTimeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { adminNotifications, markAllRead } = useSocket() || {};
  const { isLight, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== "undefined" ? window.innerWidth >= 768 : true);
  const [notifOpen, setNotifOpen] = useState(false);
  const [dbNotifications, setDbNotifications] = useState([]);

  // Load persisted notifications from DB
  const fetchNotifications = () => {
    api.get("/api/admin/notifications")
      .then(({ data }) => setDbNotifications(data.data.notifications || []))
      .catch(() => {});
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Toast new real-time orders and refresh DB list
  useEffect(() => {
    if (adminNotifications?.length > 0) {
      const latest = adminNotifications[0];
      if (!latest.read) {
        toast.success(
          `🆕 ${latest.customerName || "Customer"} booked #${latest.orderNumber?.slice(-6)} — ₹${Number(latest.totalAmount).toFixed(0)}`,
          { duration: 5000 }
        );
        fetchNotifications();
      }
    }
  }, [adminNotifications?.length]);

  const unreadDbCount = dbNotifications.filter((n) => !n.isRead).length;

  const handleOpenNotif = async (notif) => {
    if (!notif.isRead) {
      try {
        await api.patch(`/api/admin/notifications/${notif.id}/read`);
        setDbNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
      } catch {}
    }
    setNotifOpen(false);
    if (notif.data?.orderId) {
      navigate(`/admin/orders/${notif.data.orderId}`);
    }
  };

  const handleMarkAllRead = async () => {
    markAllRead && markAllRead();
    const unread = dbNotifications.filter((n) => !n.isRead);
    await Promise.all(unread.map((n) => api.patch(`/api/admin/notifications/${n.id}/read`).catch(() => {})));
    setDbNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="flex h-screen bg-brand-dark overflow-hidden relative">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "translate-x-0 w-60" : "-translate-x-full md:translate-x-0 md:w-16 w-60"
        } fixed md:static inset-y-0 left-0 z-50 transition-all duration-300 bg-brand-card border-r border-brand-border flex flex-col shrink-0`}
      >
        {/* Logo */}
        <div className="p-4 border-b border-brand-border flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-green rounded-lg flex items-center justify-center shrink-0">
            <span className="text-brand-dark font-black text-sm">FF</span>
          </div>
          {sidebarOpen && <span className="font-black text-lg">Fit<span className="text-brand-green">Fuel</span></span>}
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors font-medium text-sm ${
                  isActive ? "bg-brand-green/15 text-brand-green border border-brand-green/30" : "text-brand-muted hover:bg-white/5 hover:text-white"
                }`
              }
            >
              <span className="text-base shrink-0">{item.icon}</span>
              {sidebarOpen && (
                <span className="flex-1">
                  {item.label}
                  {item.label === "Orders" && unreadDbCount > 0 && (
                    <span className="ml-2 bg-brand-green text-brand-dark text-xs font-black px-1.5 py-0.5 rounded-full">{unreadDbCount}</span>
                  )}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User / Logout */}
        <div className="p-3 border-t border-brand-border">
          {sidebarOpen && (
            <div className="flex items-center gap-2 mb-3 px-2">
              <div className="w-8 h-8 bg-brand-green/20 rounded-full flex items-center justify-center shrink-0">
                <span className="text-brand-green font-bold text-sm">{user?.name?.[0]}</span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{user?.name}</p>
                <p className="text-brand-muted text-xs">Admin</p>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className={`flex items-center gap-3 w-full px-3 py-2 rounded-xl text-red-400 hover:bg-red-500/10 transition-colors text-sm ${!sidebarOpen && "justify-center"}`}
          >
            <span>🚪</span>
            {sidebarOpen && "Logout"}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="bg-brand-card border-b border-brand-border px-6 py-4 flex items-center justify-between shrink-0 relative">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-brand-muted hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="flex items-center gap-4">
            {/* Dark / Light Mode Toggle */}
            <button
              onClick={toggleTheme}
              title={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
              className="p-2 rounded-xl bg-brand-dark border border-brand-border text-sm hover:border-brand-green/50 transition-colors"
            >
              {isLight ? "🌙" : "☀️"}
            </button>

            {/* Admin Notification Bar Bell & Dropdown */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-xl bg-brand-dark border border-brand-border hover:border-brand-green/50 transition-colors"
                title="Order Notifications"
              >
                <span className="text-lg leading-none">🔔</span>
                {unreadDbCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-brand-green text-brand-dark text-[11px] font-black min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center">
                    {unreadDbCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 max-w-sm bg-brand-card border border-brand-border rounded-2xl shadow-2xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-brand-border flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm">Order Notifications</h3>
                      <p className="text-brand-muted text-xs">{unreadDbCount} unread</p>
                    </div>
                    {unreadDbCount > 0 && (
                      <button onClick={handleMarkAllRead} className="text-brand-green text-xs font-bold hover:underline">
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-96 overflow-y-auto divide-y divide-brand-border">
                    {dbNotifications.length === 0 ? (
                      <div className="p-6 text-center text-brand-muted text-sm">No notifications yet.</div>
                    ) : (
                      dbNotifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => handleOpenNotif(n)}
                          className={`w-full text-left p-4 hover:bg-white/5 transition-colors flex items-start gap-3 ${!n.isRead ? "bg-brand-green/5" : ""}`}
                        >
                          <span className={`w-2 h-2 rounded-full mt-2 shrink-0 ${!n.isRead ? "bg-brand-green" : "bg-transparent"}`} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-bold text-sm truncate">{n.title}</p>
                              <span className="text-[11px] text-brand-muted shrink-0">{formatTimeAgo(n.createdAt)}</span>
                            </div>
                            <p className="text-brand-muted text-xs mt-1 line-clamp-2">{n.message}</p>
                            <p className="text-[11px] text-brand-muted mt-1">
                              🕒 {new Date(n.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                              {n.data?.phone ? ` · 📞 ${n.data.phone}` : ""}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <span className="text-sm text-brand-muted hidden sm:inline">FitFuel Admin</span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>

      {notifOpen && <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />}
    </div>
  );
}
