import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import LoadingSpinner from "../components/ui/LoadingSpinner";

const STATUS_COLORS = { PENDING:"badge-yellow", CONFIRMED:"badge-green", PREPARING:"badge-yellow", READY:"badge-green", OUT_FOR_DELIVERY:"badge-green", DELIVERED:"badge-green", CANCELLED:"badge-red", REFUNDED:"badge-red" };

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/api/orders/my-orders").then(({ data }) => setOrders(data.data.orders)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-black mb-8">My <span className="gradient-text">Orders</span></h1>

      {orders.length === 0 ? (
        <div className="card p-16 text-center">
          <span className="text-6xl mb-4 block">📦</span>
          <h3 className="font-bold text-xl mb-3">No orders yet</h3>
          <p className="text-brand-muted mb-6">Start ordering delicious, macro-perfect meals!</p>
          <Link to="/menu" className="btn-primary">Browse Menu</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link key={order.id} to={`/orders/${order.id}`} className="card p-5 block hover:border-brand-green group">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-black text-lg group-hover:text-brand-green transition-colors">#{order.orderNumber}</span>
                    <span className={STATUS_COLORS[order.status] || "badge-yellow"}>{order.status}</span>
                  </div>
                  <p className="text-brand-muted text-sm mb-2">{new Date(order.createdAt).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit" })}</p>
                  <p className="text-sm">{order.items.map((i) => `${i.foodName} ×${i.quantity}`).join(" · ")}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-brand-green font-black text-xl">₹{Number(order.totalAmount).toFixed(0)}</p>
                  <p className="text-brand-muted text-xs mt-1">{order.paymentMethod}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
