import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import api from "../../utils/api";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import toast from "react-hot-toast";

const STATUS_OPTIONS = ["PENDING","CONFIRMED","PREPARING","READY","OUT_FOR_DELIVERY","DELIVERED","CANCELLED","REFUNDED"];
const STATUS_COLORS = { PENDING:"badge-yellow", CONFIRMED:"badge-green", PREPARING:"badge-yellow", READY:"badge-green", OUT_FOR_DELIVERY:"badge-green", DELIVERED:"badge-green", CANCELLED:"badge-red", REFUNDED:"badge-red" };

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({ status: "", payment: "", search: "", page: 1 });

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: filters.page, limit: 15 });
      if (filters.status) params.set("status", filters.status);
      if (filters.payment) params.set("payment", filters.payment);
      if (filters.search) params.set("search", filters.search);
      const { data } = await api.get(`/api/admin/orders?${params}`);
      setOrders(data.data.orders);
      setPagination(data.data.pagination);
    } catch { toast.error("Failed to load orders."); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const updateStatus = async (orderId, status) => {
    try {
      await api.patch(`/api/admin/orders/${orderId}/status`, { status });
      setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status } : o));
      toast.success("Status updated!");
    } catch { toast.error("Update failed."); }
  };

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val, page: 1 }));

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-black">Orders</h1>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <input
          placeholder="Search order # or customer..."
          value={filters.search}
          onChange={(e) => setFilter("search", e.target.value)}
          className="input flex-1 min-w-[200px]"
        />
        <select value={filters.status} onChange={(e) => setFilter("status", e.target.value)} className="input w-44">
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filters.payment} onChange={(e) => setFilter("payment", e.target.value)} className="input w-44">
          <option value="">All Payments</option>
          {["PAID","PENDING","COD_PENDING","FAILED","REFUNDED"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      {loading ? <LoadingSpinner size="md" /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-brand-border bg-brand-dark/50">
                <tr className="text-brand-muted text-left">
                  {["Order #","Customer","Items","Total","Payment","Status","Actions"].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {orders.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-10 text-brand-muted">No orders found.</td></tr>
                ) : orders.map((order) => (
                  <tr key={order.id} className="hover:bg-white/2 transition-colors">
                    <td className="px-4 py-3">
                      <Link to={`/admin/orders/${order.id}`} className="text-brand-green font-bold hover:underline">#{order.orderNumber}</Link>
                      <p className="text-brand-muted text-xs">{new Date(order.createdAt).toLocaleDateString("en-IN")}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{order.user?.name}</p>
                      <p className="text-brand-muted text-xs">{order.user?.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-brand-muted max-w-[160px] truncate">
                      {order.items?.map((i) => `${i.foodName}×${i.quantity}`).join(", ")}
                    </td>
                    <td className="px-4 py-3 font-bold text-brand-green">₹{Number(order.totalAmount).toFixed(0)}</td>
                    <td className="px-4 py-3">
                      <span className={`badge-${["PAID"].includes(order.paymentStatus) ? "green" : ["FAILED"].includes(order.paymentStatus) ? "red" : "yellow"}`}>{order.paymentStatus}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={STATUS_COLORS[order.status] || "badge-yellow"}>{order.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={order.status}
                        onChange={(e) => updateStatus(order.id, e.target.value)}
                        className="bg-brand-dark border border-brand-border rounded-lg px-2 py-1 text-xs focus:border-brand-green focus:outline-none"
                      >
                        {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex justify-center gap-2 p-4 border-t border-brand-border">
              {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                <button key={p} onClick={() => setFilters((f) => ({ ...f, page: p }))} className={`w-8 h-8 rounded-lg text-sm font-bold transition-colors ${p === filters.page ? "bg-brand-green text-brand-dark" : "bg-brand-card text-brand-muted hover:bg-brand-border"}`}>{p}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
