import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import api from "../utils/api";
import toast from "react-hot-toast";

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [settings, setSettings] = useState({});
  const [form, setForm] = useState({
    fullName: user?.name || "",
    phone: user?.phone || "",
    email: user?.email || "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
    deliveryInstructions: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [deliveryMode, setDeliveryMode] = useState("DELIVERY");
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [loading, setLoading] = useState(false);

  // Cash on Delivery Booking Form Modal state
  const [showCodModal, setShowCodModal] = useState(false);
  const [locationMode, setLocationMode] = useState("map"); // "map" | "manual"
  const [coords, setCoords] = useState(null); // { lat, lng }
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [bookedOrder, setBookedOrder] = useState(null);

  const deliveryCharge = deliveryMode === "PICKUP" ? 0 : subtotal >= Number(settings.free_delivery_above || 500) ? 0 : Number(settings.delivery_charge || 50);
  const total = subtotal + deliveryCharge;

  useEffect(() => {
    if (items.length === 0 && !bookedOrder) navigate("/cart");
    api.get("/api/orders/addresses").then(({ data }) => setAddresses(data.data.addresses)).catch(() => {});
    api.get("/api/admin/settings").then(({ data }) => setSettings(data.data.settings)).catch(() => {});
  }, []);

  const handleSelectAddress = (addr) => {
    setSelectedAddress(addr.id);
    setForm((f) => ({
      ...f,
      fullName: addr.fullName,
      phone: addr.phone,
      addressLine1: addr.addressLine1,
      addressLine2: addr.addressLine2 || "",
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
    }));
  };

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const detectLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser. Please enter address manually.");
      setLocationMode("manual");
      return;
    }
    setDetectingLoc(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ lat, lng });
        setDetectingLoc(false);
        toast.success("Location detected via GPS!");
      },
      () => {
        setDetectingLoc(false);
        toast.error("Could not access GPS location. Please allow permission or enter manually.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const openCodBookingForm = () => {
    setPaymentMethod("COD");
    setShowCodModal(true);
  };

  const handleBookCodOrder = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) {
      return toast.error("Please enter your name and phone number.");
    }
    if (deliveryMode === "DELIVERY") {
      if (locationMode === "map" && !coords) {
        return toast.error("Please detect your map location or switch to Manual Enter.");
      }
      if (locationMode === "manual" && (!form.addressLine1.trim() || !form.city.trim() || !form.pincode.trim())) {
        return toast.error("Please fill in your address, city, and pincode.");
      }
    }

    setLoading(true);
    const mapUrl = coords ? `https://www.google.com/maps?q=${coords.lat},${coords.lng}` : null;
    const deliveryAddress =
      deliveryMode === "DELIVERY"
        ? {
            ...form,
            ...(coords && locationMode === "map"
              ? {
                  latitude: coords.lat,
                  longitude: coords.lng,
                  mapUrl,
                  addressLine1: form.addressLine1 || `GPS (${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)})`,
                }
              : {}),
          }
        : { fullName: form.fullName, phone: form.phone, addressLine1: "Store Pickup" };

    try {
      const { data: orderData } = await api.post("/api/orders", {
        items: items.map((i) => ({ foodId: i.foodId, quantity: i.quantity })),
        paymentMethod: "COD",
        deliveryMode,
        deliveryAddress,
        deliveryInstructions: form.deliveryInstructions,
      });

      const created = orderData.data.order;
      clearCart();
      setShowCodModal(false);
      setBookedOrder({
        ...created,
        customerName: form.fullName,
        phone: form.phone,
        locationText:
          locationMode === "map" && mapUrl
            ? `Map Pin (${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)})`
            : [form.addressLine1, form.city, form.pincode].filter(Boolean).join(", "),
        mapUrl,
      });
      toast.success("Order booked! Confirmation sent to admin.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to place order.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      <h1 className="text-3xl font-black mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Delivery Mode */}
          <div className="card p-6">
            <h2 className="font-bold text-lg mb-4">Delivery Type</h2>
            <div className="flex gap-3">
              {[["DELIVERY", "🚚 Delivery"], ["PICKUP", "🏪 Pickup"]].map(([val, label]) => {
                if (val === "PICKUP" && settings.pickup_enabled !== "true") return null;
                return (
                  <button
                    key={val}
                    onClick={() => setDeliveryMode(val)}
                    className={`flex-1 py-3 rounded-xl font-bold border-2 transition-colors ${deliveryMode === val ? "border-brand-green bg-brand-green/10 text-brand-green" : "border-brand-border text-brand-muted hover:border-brand-green/50"}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Saved Addresses Quick Fill */}
          {deliveryMode === "DELIVERY" && addresses.length > 0 && (
            <div className="card p-6">
              <h2 className="font-bold text-lg mb-4">Saved Addresses</h2>
              <div className="space-y-3">
                {addresses.map((addr) => (
                  <label key={addr.id} className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${selectedAddress === addr.id ? "border-brand-green bg-brand-green/5" : "border-brand-border hover:border-brand-green/40"}`}>
                    <input type="radio" name="savedAddress" onChange={() => { handleSelectAddress(addr); setLocationMode("manual"); }} className="mt-1 accent-[#39ff14]" />
                    <div>
                      <p className="font-medium text-sm">{addr.label} — {addr.fullName}</p>
                      <p className="text-brand-muted text-xs">{addr.addressLine1}, {addr.city}, {addr.pincode}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Payment */}
          <div className="card p-6">
            <h2 className="font-bold text-lg mb-4">Payment Method</h2>
            <div className="space-y-3">
              {/* Pay Online — Coming Soon */}
              <div className="flex items-start justify-between gap-3 p-4 rounded-xl border-2 border-brand-border opacity-60 cursor-not-allowed bg-brand-dark/40">
                <div className="flex items-start gap-3">
                  <input type="radio" name="payment" disabled className="mt-1" />
                  <div>
                    <p className="font-bold text-brand-muted">💳 Pay Online (Razorpay)</p>
                    <p className="text-brand-muted text-sm">UPI, Cards, Net Banking, Wallets</p>
                  </div>
                </div>
                <span className="bg-yellow-500/15 text-yellow-400 border border-yellow-500/30 text-xs font-bold px-2.5 py-1 rounded-full shrink-0">
                  Coming Soon
                </span>
              </div>

              {/* Cash on Delivery */}
              <div
                onClick={openCodBookingForm}
                className={`flex items-start justify-between gap-3 p-4 rounded-xl border-2 cursor-pointer transition-colors ${paymentMethod === "COD" ? "border-brand-green bg-brand-green/5" : "border-brand-border hover:border-brand-green/40"}`}
              >
                <div className="flex items-start gap-3">
                  <input type="radio" name="payment" value="COD" checked={paymentMethod === "COD"} onChange={openCodBookingForm} className="mt-1 accent-[#39ff14]" />
                  <div>
                    <p className="font-bold">💵 Cash on Delivery</p>
                    <p className="text-brand-muted text-sm">Click to fill your name, number & map/manual location to book</p>
                  </div>
                </div>
                <span className="badge-green shrink-0">Book Form →</span>
              </div>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div>
          <div className="card p-6 sticky top-24">
            <h2 className="font-black text-xl mb-5">Order Summary</h2>

            <div className="space-y-3 mb-5 max-h-64 overflow-y-auto">
              {items.map((item) => (
                <div key={item.foodId} className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0">
                    {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-brand-dark flex items-center justify-center">🥗</div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium line-clamp-1">{item.name}</p>
                    <p className="text-brand-muted text-xs">×{item.quantity}</p>
                  </div>
                  <span className="text-brand-green font-bold text-sm shrink-0">₹{(item.price * item.quantity).toFixed(0)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-brand-border pt-4 space-y-2 mb-5">
              <div className="flex justify-between text-sm">
                <span className="text-brand-muted">Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-brand-muted">Delivery</span>
                <span className={deliveryCharge === 0 ? "text-brand-green" : ""}>{deliveryCharge === 0 ? "FREE" : `₹${deliveryCharge}`}</span>
              </div>
              <div className="flex justify-between font-black text-lg pt-2">
                <span>Total</span>
                <span className="text-brand-green">₹{total.toFixed(2)}</span>
              </div>
            </div>

            <button onClick={openCodBookingForm} disabled={loading} className="btn-primary w-full text-center disabled:opacity-50">
              Order Now (Cash on Delivery) 📋
            </button>
          </div>
        </div>
      </div>

      {/* ── Cash on Delivery Google Form + Booking Modal ────────────────────── */}
      {showCodModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && setShowCodModal(false)}>
          <div className="bg-brand-card border-t-4 border-t-brand-green border border-brand-border rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-xl font-black">FitFuel Order Form</h2>
                <p className="text-brand-muted text-xs mt-0.5">
                  Cash on Delivery · Total: <span className="text-brand-green font-bold">₹{total.toFixed(0)}</span>
                </p>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href="https://docs.google.com/forms/d/e/1FAIpQLSdBqDYPjFvacQKqRwjlt-C0GDhcabL8Sx04Hz-5CT_8gruDYA/viewform?usp=publish-editor"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-brand-green hover:underline font-semibold"
                >
                  Open in New Tab ↗
                </a>
                <button onClick={() => setShowCodModal(false)} className="text-brand-muted hover:text-white text-xl leading-none">✕</button>
              </div>
            </div>

            {/* Embedded Google Form */}
            <div className="rounded-xl overflow-hidden border border-brand-border bg-white mb-5">
              <iframe
                title="FitFuel Google Order Form"
                src="https://docs.google.com/forms/d/e/1FAIpQLSdBqDYPjFvacQKqRwjlt-C0GDhcabL8Sx04Hz-5CT_8gruDYA/viewform?embedded=true"
                width="100%"
                height="480"
                frameBorder="0"
                marginHeight="0"
                marginWidth="0"
              >
                Loading Google Form…
              </iframe>
            </div>

            {/* Confirm & Save Order in FitFuel DB + Admin Notification */}
            <form onSubmit={handleBookCodOrder} className="space-y-4 border-t border-brand-border pt-4">
              <p className="text-xs text-brand-muted">
                After submitting the Google Form above, confirm your details below to record the order in FitFuel and notify the Admin dashboard:
              </p>
              <div>
                <label className="label">Your Name <span className="text-red-400">*</span></label>
                <input name="fullName" value={form.fullName} onChange={handleChange} className="input" placeholder="Enter your full name" required />
              </div>

              <div>
                <label className="label">Phone Number <span className="text-red-400">*</span></label>
                <input name="phone" type="tel" value={form.phone} onChange={handleChange} className="input" placeholder="+91 XXXXX XXXXX" required />
              </div>

              {deliveryMode === "DELIVERY" && (
                <div className="space-y-3">
                  <label className="label">Delivery Location <span className="text-red-400">*</span></label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setLocationMode("map")}
                      className={`py-2.5 px-3 rounded-xl text-sm font-bold border-2 transition-colors ${locationMode === "map" ? "border-brand-green bg-brand-green/10 text-brand-green" : "border-brand-border text-brand-muted"}`}
                    >
                      📍 Using Map (GPS)
                    </button>
                    <button
                      type="button"
                      onClick={() => setLocationMode("manual")}
                      className={`py-2.5 px-3 rounded-xl text-sm font-bold border-2 transition-colors ${locationMode === "manual" ? "border-brand-green bg-brand-green/10 text-brand-green" : "border-brand-border text-brand-muted"}`}
                    >
                      ✍️ Manual Enter
                    </button>
                  </div>

                  {locationMode === "map" ? (
                    <div className="bg-brand-dark border border-brand-border rounded-xl p-4 space-y-3">
                      <button
                        type="button"
                        onClick={detectLocation}
                        disabled={detectingLoc}
                        className="btn-outline w-full py-2.5 text-sm"
                      >
                        {detectingLoc ? "Detecting GPS Location..." : coords ? "🔄 Re-detect My Map Location" : "📍 Detect My Current Location"}
                      </button>

                      {coords && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs text-brand-muted">
                            <span>Lat: {coords.lat.toFixed(5)}, Lng: {coords.lng.toFixed(5)}</span>
                            <a href={`https://www.google.com/maps?q=${coords.lat},${coords.lng}`} target="_blank" rel="noreferrer" className="text-brand-green hover:underline">
                              Open in Google Maps ↗
                            </a>
                          </div>
                          <iframe
                            title="Selected Location Map"
                            width="100%"
                            height="180"
                            className="rounded-xl border border-brand-border"
                            loading="lazy"
                            src={`https://maps.google.com/maps?q=${coords.lat},${coords.lng}&z=15&output=embed`}
                          />
                        </div>
                      )}

                      <input
                        name="addressLine1"
                        value={form.addressLine1}
                        onChange={handleChange}
                        className="input text-sm"
                        placeholder="Optional: Flat / Building / Landmark note"
                      />
                    </div>
                  ) : (
                    <div className="space-y-3 bg-brand-dark border border-brand-border rounded-xl p-4">
                      <input name="addressLine1" value={form.addressLine1} onChange={handleChange} className="input text-sm" placeholder="House / Flat No, Street *" required={locationMode === "manual"} />
                      <input name="addressLine2" value={form.addressLine2} onChange={handleChange} className="input text-sm" placeholder="Landmark (optional)" />
                      <div className="grid grid-cols-2 gap-3">
                        <input name="city" value={form.city} onChange={handleChange} className="input text-sm" placeholder="City *" required={locationMode === "manual"} />
                        <input name="pincode" value={form.pincode} onChange={handleChange} className="input text-sm" placeholder="Pincode *" required={locationMode === "manual"} />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="label">Delivery Instructions (Optional)</label>
                <textarea name="deliveryInstructions" value={form.deliveryInstructions} onChange={handleChange} rows={2} className="input resize-none text-sm" placeholder="Call when outside, leave at reception..." />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCodModal(false)} className="btn-outline flex-1 py-3">Cancel</button>
                <button type="submit" disabled={loading} className="btn-primary flex-1 py-3 disabled:opacity-50">
                  {loading ? "Booking..." : `Book Order (₹${total.toFixed(0)})`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Booking Confirmation Pop-up Modal ───────────────────────────────── */}
      {bookedOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-brand-card border-2 border-brand-green rounded-2xl w-full max-w-md p-6 text-center shadow-2xl animate-fade-in">
            <div className="text-6xl mb-3">🎉</div>
            <h2 className="text-2xl font-black mb-1">Order Booked!</h2>
            <p className="text-brand-muted text-sm mb-4">Your booking details have been sent to FitFuel Admin.</p>

            <div className="bg-brand-dark border border-brand-border rounded-xl p-4 text-left text-sm space-y-2 mb-6">
              <div className="flex justify-between"><span className="text-brand-muted">Order ID:</span><span className="font-bold text-brand-green">#{bookedOrder.orderNumber}</span></div>
              <div className="flex justify-between"><span className="text-brand-muted">Name:</span><span className="font-medium">{bookedOrder.customerName}</span></div>
              <div className="flex justify-between"><span className="text-brand-muted">Phone:</span><span className="font-medium">{bookedOrder.phone}</span></div>
              <div className="flex justify-between gap-2"><span className="text-brand-muted shrink-0">Location:</span><span className="font-medium text-right">{bookedOrder.locationText}</span></div>
              {bookedOrder.mapUrl && (
                <div className="text-right">
                  <a href={bookedOrder.mapUrl} target="_blank" rel="noreferrer" className="text-brand-green text-xs hover:underline">📍 View Map Pin ↗</a>
                </div>
              )}
              <div className="flex justify-between border-t border-brand-border pt-2"><span className="text-brand-muted">Total (COD):</span><span className="font-black text-brand-green">₹{Number(bookedOrder.totalAmount).toFixed(0)}</span></div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => navigate(`/order-success/${bookedOrder.id}`)} className="btn-primary flex-1 py-3 text-sm">Track Order</button>
              <button onClick={() => navigate("/menu")} className="btn-outline flex-1 py-3 text-sm">Menu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
