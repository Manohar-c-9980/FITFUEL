import React, { useEffect, useState } from "react";
import api from "../../utils/api";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import toast from "react-hot-toast";

export default function AdminFeedback() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyForms, setReplyForms] = useState({});

  useEffect(() => {
    api.get("/api/feedback").then(({ data }) => setReviews(data.data.reviews)).catch(console.error).finally(() => setLoading(false));
  }, []);

  const togglePublish = async (review) => {
    await api.patch(`/api/feedback/${review.id}`, { isPublished: !review.isPublished });
    setReviews((prev) => prev.map((r) => r.id === review.id ? { ...r, isPublished: !r.isPublished } : r));
    toast.success(`Review ${review.isPublished ? "hidden" : "published"}.`);
  };

  const submitReply = async (reviewId) => {
    const reply = replyForms[reviewId];
    if (!reply?.trim()) return;
    await api.patch(`/api/feedback/${reviewId}`, { adminReply: reply });
    setReviews((prev) => prev.map((r) => r.id === reviewId ? { ...r, adminReply: reply } : r));
    setReplyForms((f) => ({ ...f, [reviewId]: "" }));
    toast.success("Reply saved!");
  };

  if (loading) return <LoadingSpinner size="md" />;

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-black">Customer Feedback</h1>

      {reviews.length === 0 ? (
        <div className="card p-10 text-center text-brand-muted">No reviews yet.</div>
      ) : reviews.map((r) => (
        <div key={r.id} className={`card p-5 ${!r.isPublished ? "opacity-60" : ""}`}>
          <div className="flex items-start justify-between gap-4 mb-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold">{r.user?.name}</span>
                <span className="text-brand-muted text-xs">{r.user?.email}</span>
              </div>
              <p className="text-brand-muted text-xs mb-1">Food: <span className="text-white">{r.food?.name}</span></p>
              <div className="flex gap-0.5">
                {[1,2,3,4,5].map((s) => <span key={s} className={s <= r.rating ? "text-yellow-400" : "text-brand-border"}>★</span>)}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => togglePublish(r)} className={`text-xs font-bold ${r.isPublished ? "text-red-400" : "text-brand-green"}`}>
                {r.isPublished ? "Hide" : "Publish"}
              </button>
              <span className={r.isPublished ? "badge-green" : "badge-red"}>{r.isPublished ? "Published" : "Hidden"}</span>
            </div>
          </div>

          {r.comment && <p className="text-sm text-brand-muted mb-3 italic">"{r.comment}"</p>}

          {r.adminReply && (
            <div className="pl-4 border-l-2 border-brand-green mb-3">
              <p className="text-brand-green text-xs font-bold mb-1">Your Reply:</p>
              <p className="text-sm text-brand-muted">{r.adminReply}</p>
            </div>
          )}

          <div className="flex gap-2">
            <input
              placeholder="Reply to this review..."
              value={replyForms[r.id] || ""}
              onChange={(e) => setReplyForms((f) => ({ ...f, [r.id]: e.target.value }))}
              className="input text-sm flex-1"
            />
            <button onClick={() => submitReply(r.id)} className="btn-primary py-2 px-4 text-sm">Reply</button>
          </div>
        </div>
      ))}
    </div>
  );
}
