import React, { useEffect, useState } from "react";
import api from "../../utils/api";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function AdminReports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("monthly");

  useEffect(() => {
    setLoading(true);
    api.get(`/api/admin/reports?period=${period}`)
      .then(({ data: d }) => setData(d.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [period]);

  const tooltipStyle = { background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", color: "#fff" };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-black">Reports & Analytics</h1>
        <div className="flex gap-2">
          {["daily","monthly"].map((p) => (
            <button key={p} onClick={() => setPeriod(p)} className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${period === p ? "bg-brand-green text-brand-dark" : "bg-brand-card text-brand-muted hover:bg-brand-border"}`}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? <LoadingSpinner size="md" /> : !data ? <p className="text-brand-muted">No data.</p> : (
        <>
          {/* Revenue Chart */}
          <div className="card p-6">
            <h2 className="font-bold mb-5">Revenue Over Time</h2>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={data.sales}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" />
                <XAxis dataKey="period" stroke="#888" tick={{ fill:"#888", fontSize:11 }} tickFormatter={(v) => new Date(v).toLocaleDateString("en-IN", { month:"short", day:"numeric" })} />
                <YAxis stroke="#888" tick={{ fill:"#888", fontSize:11 }} tickFormatter={(v) => `₹${v}`} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`₹${v}`, "Revenue"]} />
                <Line type="monotone" dataKey="revenue" stroke="#39ff14" strokeWidth={2} dot={{ fill:"#39ff14", r:4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Orders Chart */}
          <div className="card p-6">
            <h2 className="font-bold mb-5">Orders Over Time</h2>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.sales}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" />
                <XAxis dataKey="period" stroke="#888" tick={{ fill:"#888", fontSize:11 }} tickFormatter={(v) => new Date(v).toLocaleDateString("en-IN", { month:"short", day:"numeric" })} />
                <YAxis stroke="#888" tick={{ fill:"#888", fontSize:11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="orders" fill="#39ff14" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Top Foods & Payment Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card p-5">
              <h2 className="font-bold mb-4">Top 10 Foods</h2>
              <div className="space-y-3">
                {data.topFoods?.map((food, i) => (
                  <div key={food.id} className="flex items-center gap-3">
                    <span className="text-brand-muted text-sm w-5">{i+1}.</span>
                    <div className="flex-1">
                      <div className="flex justify-between text-sm mb-1">
                        <span>{food.name}</span>
                        <span className="text-brand-green font-bold">{food.totalOrders} orders</span>
                      </div>
                      <div className="h-1.5 bg-brand-border rounded-full overflow-hidden">
                        <div className="h-full bg-brand-green rounded-full" style={{ width: `${Math.min(100, (food.totalOrders / (data.topFoods[0]?.totalOrders || 1)) * 100)}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card p-5">
              <h2 className="font-bold mb-4">Payment Methods</h2>
              <div className="space-y-3">
                {data.paymentStats?.map((p) => (
                  <div key={p.method} className="flex items-center justify-between p-3 bg-brand-dark rounded-xl">
                    <div>
                      <p className="font-medium text-sm">{p.method}</p>
                      <p className="text-brand-muted text-xs">{p.count} orders</p>
                    </div>
                    <span className="text-brand-green font-bold">₹{Number(p.revenue).toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-brand-border">
                <h3 className="text-sm font-bold mb-2 text-brand-muted">Order Status</h3>
                {Object.entries(data.orderStats || {}).map(([status, count]) => (
                  <div key={status} className="flex justify-between text-sm mb-1">
                    <span className="text-brand-muted">{status}</span>
                    <span className="font-bold">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
