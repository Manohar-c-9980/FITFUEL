import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../utils/api";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

function StatCard({ icon, label, value, sub, color = "text-brand-green" }) {
  return (
    <div className="stat-card">
      <div className="text-4xl">{icon}</div>
      <div>
        <p className="text-brand-muted text-sm">{label}</p>
        <p className={`text-2xl font-black ${color}`}>{value}</p>
        {sub && <p className="text-brand-muted text-xs mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

const STATUS_COLORS_MAP = { PENDING:"#f59e0b", CONFIRMED:"#39ff14", PREPARING:"#3b82f6", READY:"#8b5cf6", OUT_FOR_DELIVERY:"#06b6d4", DELIVERED:"#22c55e", CANCELLED:"#ef4444" };

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/api/admin/dashboard").then(({ data: d }) => setData(d.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner size="md" />;
  if (!data) return <p className="text-brand-muted">Failed to load dashboard.</p>;

  const statusPieData = Object.entries(data.ordersByStatus || {}).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black mb-1">Dashboard</h1>
        <p className="text-brand-muted text-sm">{new Date().toLocaleDateString("en-IN", { weekday:"long", year:"numeric", month:"long", day:"numeric" })}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard icon="📦" label="Total Orders" value={data.totalOrders} sub={`${data.todayOrders} today`} />
        <StatCard icon="💰" label="Total Revenue" value={`₹${Number(data.totalRevenue).toLocaleString("en-IN")}`} sub={`₹${Number(data.monthlyRevenue).toLocaleString("en-IN")} this month`} />
        <StatCard icon="👥" label="Customers" value={data.totalCustomers} />
        <StatCard icon="⭐" label="Avg Rating" value={`${Number(data.avgRating || 0).toFixed(1)}/5`} color="text-yellow-400" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Order Status Pie */}
        <div className="card p-6">
          <h2 className="font-bold mb-4">Order Status Breakdown</h2>
          {statusPieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={statusPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, value }) => `${name}: ${value}`}>
                  {statusPieData.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS_MAP[entry.name] || "#888"} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", color: "#fff" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="text-brand-muted text-sm text-center py-8">No orders yet.</p>}
        </div>

        {/* Top Foods */}
        <div className="card p-6">
          <h2 className="font-bold mb-4">Top Selling Foods</h2>
          {data.popularFoods?.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.popularFoods} layout="vertical">
                <XAxis type="number" stroke="#888" tick={{ fill: "#888", fontSize: 11 }} />
                <YAxis dataKey="name" type="category" width={130} tick={{ fill: "#aaa", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", color: "#fff" }} />
                <Bar dataKey="totalOrders" fill="#39ff14" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-brand-muted text-sm text-center py-8">No data yet.</p>}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold">Recent Orders</h2>
          <Link to="/admin/orders" className="text-brand-green text-sm hover:underline">View all →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-brand-border text-brand-muted text-left">
                <th className="pb-3 font-medium">Order #</th>
                <th className="pb-3 font-medium">Customer</th>
                <th className="pb-3 font-medium">Items</th>
                <th className="pb-3 font-medium">Total</th>
                <th className="pb-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {(data.recentOrders || []).map((order) => (
                <tr key={order.id} className="hover:bg-white/2">
                  <td className="py-3">
                    <Link to={`/admin/orders/${order.id}`} className="text-brand-green font-bold hover:underline">#{order.orderNumber}</Link>
                  </td>
                  <td className="py-3">{order.user?.name}</td>
                  <td className="py-3 text-brand-muted max-w-[200px] truncate">{order.items?.map((i) => `${i.foodName}×${i.quantity}`).join(", ")}</td>
                  <td className="py-3 font-bold">₹{Number(order.totalAmount).toFixed(0)}</td>
                  <td className="py-3">
                    <span className={`badge-${order.status === "DELIVERED" ? "green" : order.status === "CANCELLED" ? "red" : "yellow"}`}>{order.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
