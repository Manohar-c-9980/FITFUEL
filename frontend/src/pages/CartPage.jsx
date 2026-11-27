import React from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

export default function CartPage() {
  const { items, removeItem, updateQty, subtotal, totalItems, clearCart } = useCart();

  const DELIVERY_THRESHOLD = 500;
  const DELIVERY_CHARGE = subtotal >= DELIVERY_THRESHOLD ? 0 : 50;
  const total = subtotal + DELIVERY_CHARGE;

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="text-7xl mb-6">🛒</div>
        <h2 className="text-3xl font-black mb-3">Your cart is <span className="gradient-text">empty</span></h2>
        <p className="text-brand-muted mb-8">Add some delicious, protein-packed meals to get started!</p>
        <Link to="/menu" className="btn-primary">Browse Menu 🍽️</Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-black">Your <span className="gradient-text">Cart</span></h1>
        <button onClick={clearCart} className="text-red-400 hover:text-red-300 text-sm transition-colors">Clear Cart</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div key={item.foodId} className="card p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4">
              <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-brand-dark flex items-center justify-center text-3xl">🥗</div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <Link to={`/food/${item.foodId}`} className="font-bold hover:text-brand-green transition-colors line-clamp-1">{item.name}</Link>
                <p className="text-brand-green font-bold">₹{item.price.toFixed(0)}</p>
                {item.calories && (
                  <p className="text-brand-muted text-xs mt-1">{Math.round(item.calories)} kcal · {Math.round(item.protein)}g protein</p>
                )}
              </div>

              {/* Quantity */}
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => updateQty(item.foodId, item.quantity - 1)} className="w-8 h-8 bg-brand-card border border-brand-border rounded-lg flex items-center justify-center hover:border-brand-green transition-colors font-bold">−</button>
                <span className="w-8 text-center font-bold">{item.quantity}</span>
                <button onClick={() => updateQty(item.foodId, item.quantity + 1)} className="w-8 h-8 bg-brand-card border border-brand-border rounded-lg flex items-center justify-center hover:border-brand-green transition-colors font-bold">+</button>
              </div>

              <div className="text-right shrink-0">
                <p className="font-bold text-brand-green">₹{(item.price * item.quantity).toFixed(0)}</p>
                <button onClick={() => removeItem(item.foodId)} className="text-red-400 hover:text-red-300 text-xs mt-1 transition-colors">Remove</button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div>
          <div className="card p-6 sticky top-24">
            <h3 className="font-black text-xl mb-5">Order Summary</h3>

            <div className="space-y-3 mb-5">
              <div className="flex justify-between text-sm">
                <span className="text-brand-muted">Subtotal ({totalItems} items)</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-brand-muted">Delivery</span>
                <span className={DELIVERY_CHARGE === 0 ? "text-brand-green" : ""}>
                  {DELIVERY_CHARGE === 0 ? "FREE" : `₹${DELIVERY_CHARGE}`}
                </span>
              </div>
              {subtotal < DELIVERY_THRESHOLD && (
                <p className="text-brand-muted text-xs">Add ₹{(DELIVERY_THRESHOLD - subtotal).toFixed(0)} more for free delivery</p>
              )}
              <div className="border-t border-brand-border pt-3 flex justify-between font-black text-lg">
                <span>Total</span>
                <span className="text-brand-green">₹{total.toFixed(2)}</span>
              </div>
            </div>

            <Link to="/checkout" className="btn-primary block text-center">
              Proceed to Checkout →
            </Link>
            <Link to="/menu" className="btn-ghost block text-center mt-3 text-sm">
              ← Continue Shopping
            </Link>

            {/* Nutrition summary */}
            <div className="mt-5 pt-5 border-t border-brand-border">
              <p className="text-brand-muted text-xs uppercase tracking-wider mb-3">Order Nutrition</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["Calories", `${items.reduce((s,i) => s + (i.calories || 0)*i.quantity, 0).toFixed(0)} kcal`],
                  ["Protein", `${items.reduce((s,i) => s + (i.protein || 0)*i.quantity, 0).toFixed(0)}g`],
                ].map(([label, val]) => (
                  <div key={label} className="bg-brand-dark rounded-lg p-2 text-center">
                    <p className="text-brand-green font-bold text-sm">{val}</p>
                    <p className="text-brand-muted text-xs">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
