import React, { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [adminNotifications, setAdminNotifications] = useState([]);

  useEffect(() => {
    if (!user) return;
    const s = io(import.meta.env.VITE_API_URL || "http://localhost:5000", {
      transports: ["polling", "websocket"],
      reconnectionAttempts: 5,
      autoConnect: true,
    });
    setSocket(s);

    if (user?.role === "ADMIN") {
      s.emit("join-admin");
      s.on("new-order", (order) => {
        setAdminNotifications((prev) => [{ ...order, id: Date.now(), read: false }, ...prev.slice(0, 49)]);
      });
    }

    return () => s.disconnect();
  }, [user]);

  const markAllRead = () => setAdminNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  const unreadCount = adminNotifications.filter((n) => !n.read).length;

  return (
    <SocketContext.Provider value={{ socket, adminNotifications, markAllRead, unreadCount }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
