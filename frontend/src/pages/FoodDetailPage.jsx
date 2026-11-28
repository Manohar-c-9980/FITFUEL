import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api from "../utils/api";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import FoodCard from "../components/ui/FoodCard";
import LoadingSpinner from "../components/ui/LoadingSpinner";
import toast from "react-hot-toast";

function NutritionRow({ label, value, unit, color = "text-white" }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-brand-border last:border-0">
      <span className="text-brand-muted text-sm">{label}</span>
      <span className={`font-bold ${color}`}>{value}<span className="text-brand-muted font-normal text-xs ml-1">{unit}</span></span>
    </div>
  );
}

function StarRating({ rating, onRate, interactive = false }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1,2,3,4,5].map((s) => (
        <button
          key={s}
          onClick={() => interactive && onRate && onRate(s)}
          onMouseEnter={() => interactive && setHovered(s)}
          onMouseLeave={() => interactive && setHovered(0)}
          className={`text-2xl transition-colors ${(hovered || rating) >= s ? "text-yellow-400" : "text-brand-border"} ${interactive ? "cursor-pointer hover:scale-110 transition-transform" : "cursor-default"}`}
        >★</button>
      ))}
    </div>
  );
}

export default function FoodDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { user } = useAuth();
  const [food, setFood] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [eligibleOrderId, setEligibleOrderId] = useState(null);
  const [myRating, setMyRating] = useState(5);
  const [myComment, setMyComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadFood = () => {
    api.get(`/api/foods/${id}`)
      .then(({ data }) => {
        const f = data.data.food;
        setFood(f);
        setRelated(data.data.related);
        setReviews(f.feedback || []);
        if (user) {
          api.get("/api/orders/my-orders?limit=50")
            .then(({ data: oData }) => {
              const delivered = (oData.data.orders || []).find(
                (o) => o.status === "DELIVERED" && o.items?.some((it) => it.foodId === f.id)
              );
              setEligibleOrderId(delivered ? delivered.id : null);
            })
            .catch(() => {});
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setLoading(true);
    loadFood();
  }, [id, user]);

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!eligibleOrderId) return;
    setSubmittingReview(true);
    try {
      await api.post("/api/feedback", {
        foodId: food.id,
        orderId: eligibleOrderId,
        rating: myRating,
        comment: myComment,
      });
      toast.success("Feedback sent to Admin for review! Thank you.");
      setMyComment("");
      loadFood();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit feedback.");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!food) return <div className="text-center py-20 text-brand-muted">Food not found.</div>;

  const handleAddToCart = () => {
    addItem(food, qty);
    toast.success(`${qty}× ${food.name} added to cart!`);
  };

  const handleBuyNow = () => {
    addItem(food, qty);
    navigate("/checkout");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-brand-muted mb-8">
        <Link to="/" className="hover:text-brand-green">Home</Link>
        <span>/</span>
        <Link to="/menu" className="hover:text-brand-green">Menu</Link>
        <span>/</span>
        <span className="text-white">{food.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
        {/* Image */}
        <div className="relative rounded-2xl overflow-hidden aspect-square max-h-[500px]">
          {food.imageUrl ? (
            <img src={food.imageUrl} alt={food.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-brand-border to-brand-dark flex items-center justify-center">
              <span className="text-8xl">🥗</span>
            </div>
          )}
          <div className="absolute top-4 left-4 flex gap-2">
            {food.isVegetarian ? (
              <span className="bg-green-600 text-white text-xs font-bold px-3 py-1 rounded-full">🌱 Vegetarian</span>
            ) : (
              <span className="bg-red-600 text-white text-xs font-bold px-3 py-1 rounded-full">🍗 Non-Veg</span>
            )}
            {!food.isAvailable && (
              <span className="bg-brand-dark text-brand-muted text-xs font-bold px-3 py-1 rounded-full border border-brand-border">Unavailable</span>
            )}
          </div>
        </div>

        {/* Details */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="badge-green">{food.category?.name}</span>
            {food.avgRating > 0 && (
              <div className="flex items-center gap-1 text-sm">
                <span className="text-yellow-400">★</span>
                <span className="font-bold">{Number(food.avgRating).toFixed(1)}</span>
                <span className="text-brand-muted">({food.totalReviews} reviews)</span>
              </div>
            )}
          </div>

          <h1 className="text-4xl font-black mb-3">{food.name}</h1>
          <p className="text-brand-muted leading-relaxed mb-6">{food.description}</p>

          {/* Ingredients */}
          <div className="mb-6">
            <h3 className="font-bold mb-2 text-sm uppercase tracking-wider text-brand-muted">Ingredients</h3>
            <p className="text-sm text-white/80 bg-brand-card rounded-xl p-4 border border-brand-border">{food.ingredients}</p>
          </div>

          {/* Serving size */}
          <p className="text-brand-muted text-sm mb-6">📏 Serving size: <span className="text-white font-medium">{food.servingSize}</span></p>

          {/* Nutrition */}
          <div className="card p-5 mb-6">
            <h3 className="font-bold mb-3 flex items-center gap-2">
              📊 Nutrition per serving
              <span className="text-brand-muted text-xs font-normal">(estimates)</span>
            </h3>
            <NutritionRow label="Calories" value={Math.round(food.calories)} unit="kcal" color="text-brand-green" />
            <NutritionRow label="Protein" value={`${Math.round(food.protein)}g`} unit="" color="text-blue-400" />
            <NutritionRow label="Carbohydrates" value={`${Math.round(food.carbohydrates)}g`} unit="" />
            <NutritionRow label="Fat" value={`${Math.round(food.fat)}g`} unit="" />
          </div>

          {/* Price + Add to Cart */}
          <div className="flex items-center gap-4 mb-6">
            <span className="text-brand-green font-black text-4xl">₹{Number(food.price).toFixed(0)}</span>
          </div>

          {food.isAvailable ? (
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                {/* Quantity */}
                <div className="flex items-center bg-brand-card border border-brand-border rounded-xl overflow-hidden">
                  <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-4 py-3 hover:bg-white/5 font-bold text-lg transition-colors">−</button>
                  <span className="px-4 py-3 font-bold min-w-[40px] text-center">{qty}</span>
                  <button onClick={() => setQty(qty + 1)} className="px-4 py-3 hover:bg-white/5 font-bold text-lg transition-colors">+</button>
                </div>
                <button onClick={handleAddToCart} className="btn-outline flex-1 text-center">
                  Add {qty > 1 ? `${qty}×` : ""} to Cart
                </button>
              </div>
              <button onClick={handleBuyNow} className="btn-primary w-full text-center">
                ⚡ Buy Now — ₹{(Number(food.price) * qty).toFixed(0)}
              </button>
            </div>
          ) : (
            <p className="text-brand-muted text-center py-4 card">This item is currently unavailable.</p>
          )}
        </div>
      </div>

      {/* Reviews & Feedback */}
      <section className="mb-16">
        <h2 className="text-2xl font-black mb-6">Customer <span className="gradient-text">Feedback</span></h2>

        {/* Submit Feedback Form (for verified delivered purchase) */}
        {user ? (
          eligibleOrderId ? (
            <form onSubmit={handleSubmitFeedback} className="card p-5 mb-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm">Leave Your Feedback</h3>
                <StarRating rating={myRating} onRate={setMyRating} interactive />
              </div>
              <textarea
                value={myComment}
                onChange={(e) => setMyComment(e.target.value)}
                rows={2}
                placeholder="Share your experience with this meal..."
                className="input resize-none text-sm"
              />
              <button type="submit" disabled={submittingReview} className="btn-primary py-2 px-5 text-sm disabled:opacity-50">
                {submittingReview ? "Submitting..." : "Submit Feedback ⭐"}
              </button>
            </form>
          ) : (
            <p className="text-brand-muted text-sm card p-4 mb-6">
              Order this meal and once it is marked <strong className="text-white">Delivered</strong>, you can leave verified feedback here or in <Link to="/orders" className="text-brand-green hover:underline">My Orders</Link>.
            </p>
          )
        ) : (
          <p className="text-brand-muted text-sm card p-4 mb-6">
            <Link to="/login" className="text-brand-green font-bold hover:underline">Login</Link> after ordering to leave feedback.
          </p>
        )}

        {reviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((r) => (
              <div key={r.id} className="card p-5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-brand-green/20 rounded-full flex items-center justify-center">
                      <span className="text-brand-green font-bold text-sm">{r.user?.name?.[0] || "U"}</span>
                    </div>
                    <span className="font-medium text-sm">{r.user?.name || "Anonymous"}</span>
                  </div>
                  <div className="flex gap-0.5">
                    {[1,2,3,4,5].map((s) => <span key={s} className={s <= r.rating ? "text-yellow-400 text-sm" : "text-brand-border text-sm"}>★</span>)}
                  </div>
                </div>
                {r.comment && <p className="text-brand-muted text-sm">{r.comment}</p>}
                {r.adminReply && (
                  <div className="mt-3 pl-3 border-l-2 border-brand-green">
                    <p className="text-brand-green text-xs font-bold mb-1">FitFuel Response:</p>
                    <p className="text-brand-muted text-sm">{r.adminReply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-brand-muted text-sm">No reviews yet. Be the first to review after your order is delivered!</p>
        )}
      </section>

      {/* Related Foods */}
      {related.length > 0 && (
        <section>
          <h2 className="text-2xl font-black mb-6">You Might Also <span className="gradient-text">Like</span></h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((f) => (
              <Link key={f.id} to={`/food/${f.slug || f.id}`} className="card p-4 group hover:border-brand-green">
                <div className="w-full h-32 rounded-xl overflow-hidden mb-3">
                  {f.imageUrl ? (
                    <img src={f.imageUrl} alt={f.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  ) : (
                    <div className="w-full h-full bg-brand-dark flex items-center justify-center text-3xl">🥗</div>
                  )}
                </div>
                <h4 className="font-bold text-sm group-hover:text-brand-green transition-colors">{f.name}</h4>
                <p className="text-brand-green font-bold mt-1">₹{Number(f.price).toFixed(0)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
