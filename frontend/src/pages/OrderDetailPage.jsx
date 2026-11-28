import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../utils/api";
import LoadingSpinner from "../components/ui/LoadingSpinner";
import toast from "react-hot-toast";

const STATUS_STEPS = ["PENDING","CONFIRMED","PREPARING","READY","OUT_FOR_DELIVERY","DELIVERED"];
const STATUS_LABELS = { PENDING:"Order Placed", CONFIRMED:"Confirmed", PREPARING:"Preparing", READY:"Ready", OUT_FOR_DELIVERY:"On the Way", DELIVERED:"Delivered", CANCELLED:"Cancelled", REFUNDED:"Refunded" };

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewState, setReviewState] = useState({});
  const [submittingId, setSubmittingId] = useState(null);

  const fetchOrder = () => {
    api.get(`/api/orders/${id}`).then(({ data }) => setOrder(data.data.order)).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const submitReview = async (foodId) => {
    const state = reviewState[foodId] || { rating: 5, comment: "" };
    setSubmittingId(foodId);
    try {
      await api.post("/api/feedback", {
        foodId,
        orderId: order.id,
        rating: state.rating || 5,
        comment: state.comment || "",
      });
      toast.success("Feedback sent to Admin for review! Thank you.");
      fetchOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit review.");
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!order) return <div className="text-center py-20 text-brand-muted">Order not found.</div>;

  const currentStep = STATUS_STEPS.indexOf(order.status);
  const isCancelled = ["CANCELLED","REFUNDED"].includes(order.status);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <nav className="flex items-center gap-2 text-sm text-brand-muted mb-8">
        <Link to="/orders" className="hover:text-brand-green">My Orders</Link>
        <span>/</span>
        <span className="text-white">#{order.orderNumber}</span>
      </nav>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-black">Order #{order.orderNumber}</h1>
        <span className={`badge-${isCancelled ? "red" : order.status === "DELIVERED" ? "green" : "yellow"}`}>{STATUS_LABELS[order.status]}</span>
      </div>

      {/* Tracker */}
      {!isCancelled && (
        <div className="card p-4 sm:p-6 mb-6 overflow-x-auto">
          <div className="flex items-center min-w-[420px]">
            {STATUS_STEPS.map((step, i) => (
              <React.Fragment key={step}>
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${i <= currentStep ? "bg-brand-green border-brand-green text-brand-dark" : "border-brand-border text-brand-muted"}`}>
                    {i <= currentStep ? "✓" : i + 1}
                  </div>
                  <span className="text-[9px] text-brand-muted mt-1 text-center max-w-[50px] leading-tight">{STATUS_LABELS[step]}</span>
                </div>
                {i < STATUS_STEPS.length - 1 && <div className={`flex-1 h-0.5 mx-0.5 ${i < currentStep ? "bg-brand-green" : "bg-brand-border"}`} />}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Items */}
      <div className="card p-6 mb-5">
        <h3 className="font-bold mb-4">Items Ordered</h3>
        <div className="space-y-4">
          {order.items.map((item) => {
            const existingReview = order.feedback?.find((f) => f.foodId === item.foodId);
            const rState = reviewState[item.foodId] || { rating: 5, comment: "" };
            return (
              <div key={item.id} className="border-b border-brand-border pb-4 last:border-0 last:pb-0">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0">
                    {item.foodImage ? <img src={item.foodImage} alt={item.foodName} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-brand-dark flex items-center justify-center">🥗</div>}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{item.foodName}</p>
                    <p className="text-brand-muted text-sm">₹{Number(item.unitPrice).toFixed(0)} × {item.quantity}</p>
                  </div>
                  <span className="font-bold text-brand-green">₹{Number(item.subtotal).toFixed(0)}</span>
                </div>

                {order.status === "DELIVERED" && (
                  <div className="mt-3 sm:pl-16">
                    {existingReview ? (
                      <div className="bg-brand-dark/60 border border-brand-border rounded-xl p-3 text-sm">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-brand-green text-xs font-bold">Your Review:</span>
                          <span className="text-yellow-400 text-xs">{"★".repeat(existingReview.rating)}{"☆".repeat(5 - existingReview.rating)}</span>
                        </div>
                        {existingReview.comment && <p className="text-brand-muted text-xs">{existingReview.comment}</p>}
                      </div>
                    ) : (
                      <div className="bg-brand-dark/40 border border-brand-border rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-brand-muted">Rate this meal:</span>
                          <div className="flex gap-1">
                            {[1,2,3,4,5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setReviewState((prev) => ({ ...prev, [item.foodId]: { ...rState, rating: star } }))}
                                className={`text-lg ${star <= rState.rating ? "text-yellow-400" : "text-brand-border"}`}
                              >★</button>
                            ))}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Write a review (optional)..."
                            value={rState.comment}
                            onChange={(e) => setReviewState((prev) => ({ ...prev, [item.foodId]: { ...rState, comment: e.target.value } }))}
                            className="input py-2 text-xs flex-1"
                          />
                          <button
                            onClick={() => submitReview(item.foodId)}
                            disabled={submittingId === item.foodId}
                            className="btn-primary py-2 px-3 text-xs shrink-0"
                          >
                            {submittingId === item.foodId ? "Saving..." : "Submit"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="border-t border-brand-border mt-4 pt-4 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-brand-muted">Subtotal</span><span>₹{Number(order.subtotal).toFixed(2)}</span></div>
          <div className="flex justify-between"><span className="text-brand-muted">Delivery</span><span>₹{Number(order.deliveryCharge).toFixed(2)}</span></div>
          <div className="flex justify-between font-black text-base"><span>Total</span><span className="text-brand-green">₹{Number(order.totalAmount).toFixed(2)}</span></div>
        </div>
      </div>

      {/* Delivery info */}
      {order.deliveryAddress && (
        <div className="card p-5 mb-5">
          <h3 className="font-bold mb-3">Delivery Address</h3>
          <p className="text-sm text-brand-muted">
            {order.deliveryAddress.fullName}<br />
            {order.deliveryAddress.addressLine1}{order.deliveryAddress.addressLine2 && `, ${order.deliveryAddress.addressLine2}`}<br />
            {order.deliveryAddress.city}, {order.deliveryAddress.pincode}
          </p>
          {order.deliveryInstructions && <p className="text-brand-muted text-xs mt-2 italic">📝 {order.deliveryInstructions}</p>}
        </div>
      )}

      <div className="flex gap-4">
        <Link to="/orders" className="btn-outline flex-1 text-center">← Back to Orders</Link>
        <Link to="/menu" className="btn-primary flex-1 text-center">Order Again 🍽️</Link>
      </div>
    </div>
  );
}
