import React, { useEffect, useState } from "react";
import api from "../../utils/api";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import toast from "react-hot-toast";

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const fetchCustomers = async () => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 15 });
    if (search) params.set("search", search);
    const { data } = await api.get(`/api/admin/customers?${params}`);
    setCustomers(data.data.customers);
    setPagination(data.data.pagination);
    setLoading(false);
  };

  useEffect(() => { fetchCustomers(); }, [page, search]);

  const toggleActive = async (customer) => {
    await api.patch(`/api/admin/customers/${customer.id}`, { isActive: !customer.isActive });
    setCustomers((prev) => prev.map((c) => c.id === customer.id ? { ...c, isActive: !c.isActive } : c));
    toast.success(`Account ${!customer.isActive ? "enabled" : "disabled"}.`);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">Customers</h1>
        <span className="text-brand-muted text-sm">{pagination.total || 0} total</span>
      </div>

      <input placeholder="Search name or email..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="input max-w-sm" />

      {loading ? <LoadingSpinner size="md" /> : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-brand-border bg-brand-dark/50">
              <tr className="text-brand-muted text-left">
                {["Customer","Email","Phone","Orders","Joined","Status","Action"].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {customers.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-10 text-brand-muted">No customers found.</td></tr>
              ) : customers.map((c) => (
                <tr key={c.id} className="hover:bg-white/2">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-brand-green/20 rounded-full flex items-center justify-center shrink-0">
                        <span className="text-brand-green font-bold text-xs">{c.name?.[0]}</span>
                      </div>
                      <span className="font-medium">{c.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-brand-muted">{c.email}</td>
                  <td className="px-4 py-3 text-brand-muted">{c.phone || "—"}</td>
                  <td className="px-4 py-3 font-bold">{c._count?.orders || 0}</td>
                  <td className="px-4 py-3 text-brand-muted">{new Date(c.createdAt).toLocaleDateString("en-IN")}</td>
                  <td className="px-4 py-3">
                    <span className={c.isActive ? "badge-green" : "badge-red"}>{c.isActive ? "Active" : "Disabled"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleActive(c)} className={`text-xs font-bold ${c.isActive ? "text-red-400 hover:text-red-300" : "text-brand-green hover:text-lime-400"}`}>
                      {c.isActive ? "Disable" : "Enable"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {pagination.pages > 1 && (
            <div className="flex justify-center gap-2 p-4 border-t border-brand-border">
              {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 rounded-lg text-sm font-bold transition-colors ${p === page ? "bg-brand-green text-brand-dark" : "bg-brand-card text-brand-muted hover:bg-brand-border"}`}>{p}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
