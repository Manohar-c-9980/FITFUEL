import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../utils/api";
import LoadingSpinner from "../components/ui/LoadingSpinner";

const STATUS_STEPS = ["PENDING","CONFIRMED","PREPARING","READY","OUT_FOR_DELIVERY","DELIVERED"];
const STATUS_LABELS = { PENDING: "Order Placed", CONFIRMED: "Confirmed", PREPARING: "Preparing", READY: "Ready", OUT_FOR_DELIVERY: "On the Way", DELIVERED: "Delivered", CANCELLED: "Cancelled", REFUNDED: "Refunded" };
const STATUS_ICONS = { PENDING: "🕐", CONFIRMED: "✅", PREPARING: "👨‍🍳", READY: "📦", OUT_FOR_DELIVERY: "🚚", DELIVERED: "🎉", CANCELLED: "❌", REFUNDED: "💰" };

export default function OrderSuccessPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/api/orders/${id}`).then(({ data }) => setOrder(data.data.order)).catch(console.error).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (!order) return <div className="text-center py-20 text-brand-muted">Order not found.</div>;

  const currentStep = STATUS_STEPS.indexOf(order.status);
  const isCancelled = order.status === "CANCELLED" || order.status === "REFUNDED";

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 animate-fade-in">
      <div className="text-center mb-10">
        <div className="text-7xl mb-4">{STATUS_ICONS[order.status]}</div>
        <h1 className="text-3xl font-black mb-2">
          {order.status === "DELIVERED" ? "Order Delivered!" : order.status === "CANCELLED" ? "Order Cancelled" : "Order Placed!"}
        </h1>
        <p className="text-brand-muted">Order #{order.orderNumber}</p>
        {order.paymentStatus === "PAID" && <span className="badge-green mt-2 inline-block">Payment Confirmed ✓</span>}
        {order.paymentStatus === "COD_PENDING" && <span className="badge-yellow mt-2 inline-block">Cash on Delivery</span>}
      </div>

      {/* Progress Tracker */}
      {!isCancelled && (
        <div className="card p-4 sm:p-6 mb-6 overflow-x-auto">
          <h3 className="font-bold mb-5">Order Status</h3>
          <div className="flex items-center min-w-[420px]">
            {STATUS_STEPS.map((step, i) => (
              <React.Fragment key={step}>
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${i <= currentStep ? "bg-brand-green border-brand-green text-brand-dark" : "border-brand-border text-brand-muted"}`}>
                    {i <= currentStep ? "✓" : i + 1}
                  </div>
                  <span className="text-[10px] text-brand-muted mt-1 text-center max-w-[60px]">{STATUS_LABELS[step]}</span>
                </div>
                {i < STATUS_STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-1 ${i < currentStep ? "bg-brand-green" : "bg-brand-border"}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Order Details */}
      <div className="card p-6 mb-6">
        <h3 className="font-bold mb-4">Order Details</h3>
        <div className="space-y-3 mb-5">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span>{item.foodName} × {item.quantity}</span>
              <span className="text-brand-green font-bold">₹{Number(item.subtotal).toFixed(0)}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-brand-border pt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-brand-muted">Subtotal</span>
            <span>₹{Number(order.subtotal).toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-brand-muted">Delivery</span>
            <span>₹{Number(order.deliveryCharge).toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-black text-base pt-2">
            <span>Total</span>
            <span className="text-brand-green">₹{Number(order.totalAmount).toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="flex gap-4">
        <Link to="/orders" className="btn-outline flex-1 text-center">View All Orders</Link>
        <Link to="/menu" className="btn-primary flex-1 text-center">Order More 🍽️</Link>
      </div>
    </div>
  );
}
