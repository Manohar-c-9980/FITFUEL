import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../../utils/api";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import toast from "react-hot-toast";

const STATUS_OPTIONS = ["PENDING","CONFIRMED","PREPARING","READY","OUT_FOR_DELIVERY","DELIVERED","CANCELLED","REFUNDED"];

export default function AdminOrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  useEffect(() => {
    api.get(`/api/admin/orders/${id}`).then(({ data }) => {
      setOrder(data.data.order);
      setNewStatus(data.data.order.status);
      setAdminNotes(data.data.order.adminNotes || "");
    }).catch(console.error).finally(() => setLoading(false));
  }, [id]);

  const updateStatus = async () => {
    setUpdating(true);
    try {
      const { data } = await api.patch(`/api/admin/orders/${id}/status`, { status: newStatus, adminNotes });
      setOrder((o) => ({ ...o, status: data.data.order.status, adminNotes: data.data.order.adminNotes }));
      toast.success("Order updated!");
    } catch { toast.error("Update failed."); }
    finally { setUpdating(false); }
  };

  if (loading) return <LoadingSpinner size="md" />;
  if (!order) return <p className="text-brand-muted">Order not found.</p>;

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div className="flex items-center gap-4">
        <Link to="/admin/orders" className="text-brand-muted hover:text-white">← Orders</Link>
        <h1 className="text-2xl font-black">Order #{order.orderNumber}</h1>
        <span className={`badge-${order.status === "DELIVERED" ? "green" : order.status === "CANCELLED" ? "red" : "yellow"}`}>{order.status}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Customer */}
        <div className="card p-5">
          <h3 className="font-bold mb-3">Customer Info</h3>
          <div className="space-y-2 text-sm">
            <div><span className="text-brand-muted">Name: </span>{order.user?.name}</div>
            <div><span className="text-brand-muted">Email: </span>{order.user?.email}</div>
            <div><span className="text-brand-muted">Phone: </span>{order.user?.phone || "N/A"}</div>
          </div>
        </div>

        {/* Payment */}
        <div className="card p-5">
          <h3 className="font-bold mb-3">Payment</h3>
          <div className="space-y-2 text-sm">
            <div><span className="text-brand-muted">Method: </span>{order.paymentMethod}</div>
            <div><span className="text-brand-muted">Status: </span>
              <span className={`badge-${order.paymentStatus === "PAID" ? "green" : "yellow"}`}>{order.paymentStatus}</span>
            </div>
            {order.payment?.razorpayPaymentId && (
              <div><span className="text-brand-muted">Razorpay ID: </span><span className="font-mono text-xs">{order.payment.razorpayPaymentId}</span></div>
            )}
            <div><span className="text-brand-muted">Total: </span><span className="text-brand-green font-bold">₹{Number(order.totalAmount).toFixed(2)}</span></div>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="card p-5">
        <h3 className="font-bold mb-4">Order Items</h3>
        <table className="w-full text-sm">
          <thead><tr className="text-brand-muted text-left border-b border-brand-border">
            <th className="pb-2">Item</th><th className="pb-2 text-center">Qty</th><th className="pb-2 text-right">Unit</th><th className="pb-2 text-right">Subtotal</th>
          </tr></thead>
          <tbody className="divide-y divide-brand-border">
            {order.items?.map((item) => (
              <tr key={item.id}>
                <td className="py-2">{item.foodName}</td>
                <td className="py-2 text-center">{item.quantity}</td>
                <td className="py-2 text-right">₹{Number(item.unitPrice).toFixed(2)}</td>
                <td className="py-2 text-right font-bold text-brand-green">₹{Number(item.subtotal).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-brand-border mt-3 pt-3 text-sm text-right space-y-1">
          <div><span className="text-brand-muted">Subtotal: </span>₹{Number(order.subtotal).toFixed(2)}</div>
          <div><span className="text-brand-muted">Delivery: </span>₹{Number(order.deliveryCharge).toFixed(2)}</div>
          <div className="font-black text-base"><span>Total: </span><span className="text-brand-green">₹{Number(order.totalAmount).toFixed(2)}</span></div>
        </div>
      </div>

      {/* Delivery */}
      {order.deliveryAddress && (
        <div className="card p-5">
          <h3 className="font-bold mb-3">Delivery Address</h3>
          <p className="text-sm text-brand-muted">
            {order.deliveryAddress.fullName}<br />
            {order.deliveryAddress.addressLine1}{order.deliveryAddress.addressLine2 && `, ${order.deliveryAddress.addressLine2}`}<br />
            {order.deliveryAddress.city}, {order.deliveryAddress.pincode}<br />
            {order.deliveryAddress.phone}
          </p>
          {order.deliveryInstructions && <p className="text-brand-muted text-xs mt-2 italic">📝 {order.deliveryInstructions}</p>}
        </div>
      )}

      {/* Update Status */}
      <div className="card p-5">
        <h3 className="font-bold mb-4">Update Order Status</h3>
        <div className="space-y-3">
          <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="input">
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <textarea value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} rows={2} placeholder="Admin notes (optional)..." className="input resize-none" />
          <button onClick={updateStatus} disabled={updating} className="btn-primary disabled:opacity-50">
            {updating ? "Updating..." : "Update Status"}
          </button>
        </div>
      </div>
    </div>
  );
}
