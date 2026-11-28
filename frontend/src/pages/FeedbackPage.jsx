import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import LoadingSpinner from "../components/ui/LoadingSpinner";
import toast from "react-hot-toast";

export default function FeedbackPage() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [foodId, setFoodId] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get("/api/feedback/published?limit=24"),
      api.get("/api/foods?limit=50"),
    ])
      .then(([revRes, foodRes]) => {
        setReviews(revRes.data.data.reviews || []);
        const list = foodRes.data.data.foods || [];
        setFoods(list);
        if (list.length > 0) setFoodId(list[0].id);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!foodId) return toast.error("Please select a meal.");
    setSubmitting(true);
    try {
      await api.post("/api/feedback", { foodId, rating, comment });
      toast.success("Feedback sent to Admin for approval! Thank you.");
      setComment("");
      setRating(5);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not submit feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      <div className="text-center mb-10">
        <h1 className="text-3xl sm:text-4xl font-black mb-2">
          Customer <span className="gradient-text">Feedback</span>
        </h1>
        <p className="text-brand-muted">
          Share your experience! Submitted feedback is reviewed by our Admin before being displayed.
        </p>
      </div>

      {/* Give Feedback Form */}
      <div className="card p-6 mb-12">
        <h2 className="font-bold text-xl mb-4">Give Feedback ⭐</h2>
        {user ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Select Meal</label>
                <select value={foodId} onChange={(e) => setFoodId(e.target.value)} className="input" required>
                  {foods.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Your Rating</label>
                <div className="flex items-center gap-2 py-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`text-3xl transition-transform hover:scale-110 ${
                        star <= rating ? "text-yellow-400" : "text-brand-border"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="text-sm text-brand-muted ml-2">{rating}/5</span>
                </div>
              </div>
            </div>

            <div>
              <label className="label">Your Comments</label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                className="input resize-none"
                placeholder="Tell us what you loved about the taste, macros, or delivery..."
                required
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-50">
              {submitting ? "Submitting..." : "Submit Feedback 🚀"}
            </button>
          </form>
        ) : (
          <div className="text-center py-6">
            <p className="text-brand-muted mb-4">Please login to submit your feedback.</p>
            <Link to="/login" className="btn-primary inline-block">Login to Give Feedback</Link>
          </div>
        )}
      </div>

      {/* Admin-Selected Published Feedback */}
      <div>
        <h2 className="text-2xl font-black mb-6">
          Featured <span className="gradient-text">Reviews</span>
        </h2>
        {reviews.length === 0 ? (
          <div className="card p-10 text-center text-brand-muted">
            No featured reviews yet. Submit yours above!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {reviews.map((r) => (
              <div key={r.id} className="card p-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-brand-green/20 rounded-full flex items-center justify-center">
                      <span className="text-brand-green font-bold text-sm">{r.user?.name?.[0] || "U"}</span>
                    </div>
                    <div>
                      <p className="font-bold text-sm">{r.user?.name}</p>
                      <Link to={`/food/${r.food?.slug || r.food?.id}`} className="text-xs text-brand-green hover:underline">
                        {r.food?.name}
                      </Link>
                    </div>
                  </div>
                  <span className="text-yellow-400 text-sm">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                </div>
                {r.comment && <p className="text-brand-muted text-sm mt-2">"{r.comment}"</p>}
                {r.adminReply && (
                  <div className="mt-3 pl-3 border-l-2 border-brand-green">
                    <p className="text-brand-green text-xs font-bold">FitFuel Response:</p>
                    <p className="text-brand-muted text-xs">{r.adminReply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
