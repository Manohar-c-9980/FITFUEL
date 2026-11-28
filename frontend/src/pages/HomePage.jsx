import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import FoodCard from "../components/ui/FoodCard";
import LoadingSpinner from "../components/ui/LoadingSpinner";

const FEATURES = [
  { icon: "🥩", title: "High Protein", desc: "Every meal is designed around your protein goals — from 20g to 48g per serving." },
  { icon: "🌱", title: "Clean Ingredients", desc: "No artificial additives, no preservatives. Just fresh, real food your body deserves." },
  { icon: "⚡", title: "Fast Delivery", desc: "Order and receive your meal within 45 minutes, fresh and ready to eat." },
  { icon: "📊", title: "Macro Tracked", desc: "Every item shows full nutrition — calories, protein, carbs and fat at a glance." },
  { icon: "👨‍🍳", title: "Chef Crafted", desc: "Recipes designed by professional chefs and certified sports nutritionists." },
  { icon: "💰", title: "Great Value", desc: "Premium quality at affordable prices — starting at just ₹149 per meal." },
];

const TESTIMONIALS = [
  { name: "Rohit Sharma", role: "Powerlifter", rating: 5, text: "FitFuel has completely changed my meal prep game. The Grilled Chicken Bowl is perfect post-workout nutrition. Highly recommend!" },
  { name: "Priya Nair", role: "Fitness Coach", rating: 5, text: "As a fitness coach I'm very particular about macros. FitFuel gets it right every time. My clients love the variety too!" },
  { name: "Arjun Mehta", role: "Marathon Runner", rating: 5, text: "The Peanut Butter Smoothie before a long run is incredible. Exactly the fuel I need." },
];

function StarRating({ rating }) {
  return (
    <div className="flex gap-1">
      {[1,2,3,4,5].map((s) => (
        <span key={s} className={s <= rating ? "text-yellow-400" : "text-brand-border"}>★</span>
      ))}
    </div>
  );
}

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [publishedFeedback, setPublishedFeedback] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/api/foods?sort=popularity&limit=6"),
      api.get("/api/categories"),
      api.get("/api/feedback/published?limit=6").catch(() => ({ data: { data: { reviews: [] } } })),
    ]).then(([foodsRes, catsRes, fbRes]) => {
      setFeatured(foodsRes.data.data.foods);
      setCategories(catsRes.data.data.categories);
      setPublishedFeedback(fbRes.data.data.reviews || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  return (
    <div className="animate-fade-in">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative min-h-[90vh] flex items-center overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-brand-dark via-brand-dark to-brand-green/5" />
        {/* Animated orbs */}
        <div className="absolute top-20 right-10 w-96 h-96 bg-brand-green/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 left-10 w-72 h-72 bg-brand-green/3 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-brand-green/10 border border-brand-green/30 rounded-full px-4 py-2 mb-6">
              <span className="w-2 h-2 bg-brand-green rounded-full animate-pulse" />
              <span className="text-brand-green text-sm font-semibold">Premium Gym Diet Meals</span>
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-tight mb-6">
              Fuel Your Body.{" "}
              <span className="gradient-text">Build Your</span>{" "}
              Strength.
            </h1>

            <p className="text-brand-muted text-lg sm:text-xl leading-relaxed mb-8 max-w-lg">
              Fresh, macro-balanced meals crafted for athletes and fitness enthusiasts. High protein, clean ingredients — delivered to your door.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/menu" className="btn-primary text-center text-lg py-4 px-8">
                Explore Foods 🍽️
              </Link>
              <a href="#features" className="btn-outline text-center text-lg py-4 px-8">
                How It Works
              </a>
            </div>

            {/* Stats */}
            <div className="flex gap-8 mt-12">
              {[["12+", "Meals"], ["500+", "Happy Athletes"], ["4.9★", "Rating"]].map(([val, label]) => (
                <div key={label}>
                  <p className="text-2xl font-black text-brand-green">{val}</p>
                  <p className="text-brand-muted text-sm">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Categories ────────────────────────────────────────────────────── */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="section-title mb-3">Food <span className="gradient-text">Categories</span></h2>
          <p className="text-brand-muted max-w-xl mx-auto">Whatever your fitness goal, we have the right meal for you.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/menu?category=${cat.slug}`}
              className="card p-5 text-center hover:border-brand-green group"
            >
              <div className="text-3xl mb-3">
                {cat.slug === "high-protein" ? "💪" : cat.slug === "muscle-gain" ? "🏋️" : cat.slug === "weight-loss" ? "🏃" : cat.slug === "low-carb" ? "🥦" : cat.slug === "vegetarian" ? "🌱" : cat.slug === "non-vegetarian" ? "🍗" : cat.slug === "protein-drinks" ? "🥤" : cat.slug === "oats-meals" ? "🥣" : cat.slug === "salads-sprouts" ? "🥗" : cat.slug === "egg-items" ? "🥚" : cat.slug === "paneer-chapathi" ? "🍛" : cat.slug === "fresh-fruits" ? "🍉" : cat.slug === "sweet-potato" ? "🍠" : "🥜"}
              </div>
              <h3 className="font-bold text-sm group-hover:text-brand-green transition-colors">{cat.name}</h3>
              <p className="text-brand-muted text-xs mt-1">{cat._count?.foods || 0} items</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Popular Items ──────────────────────────────────────────────────── */}
      <section className="py-20 bg-brand-card/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-12">
            <div>
              <h2 className="section-title mb-2">Most <span className="gradient-text">Popular</span></h2>
              <p className="text-brand-muted">Top picks by our fitness community</p>
            </div>
            <Link to="/menu" className="btn-outline py-2 px-4 text-sm hidden sm:flex">View All →</Link>
          </div>

          {loading ? (
            <LoadingSpinner size="md" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featured.map((food) => <FoodCard key={food.id} food={food} />)}
            </div>
          )}

          <div className="text-center mt-8 sm:hidden">
            <Link to="/menu" className="btn-outline">View All Meals →</Link>
          </div>
        </div>
      </section>

      {/* ── Why Choose FitFuel ─────────────────────────────────────────────── */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <h2 className="section-title mb-3">Why Choose <span className="gradient-text">FitFuel</span>?</h2>
          <p className="text-brand-muted max-w-lg mx-auto">We're obsessed with helping you reach your fitness goals through nutrition.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-6 group hover:border-brand-green">
              <div className="text-4xl mb-4">{f.icon}</div>
              <h3 className="font-bold text-lg mb-2 group-hover:text-brand-green transition-colors">{f.title}</h3>
              <p className="text-brand-muted text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Testimonials (Admin-Selected Feedback) ──────────────────────────── */}
      <section className="py-20 bg-brand-card/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="section-title mb-3">What Athletes <span className="gradient-text">Say</span></h2>
            <p className="text-brand-muted mb-5">Real results, real people.</p>
            <Link to="/feedback" className="btn-outline py-2.5 px-6 text-sm inline-block">
              Give Feedback ⭐
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(publishedFeedback.length > 0
              ? publishedFeedback.map((fb) => ({
                  id: fb.id,
                  name: fb.user?.name || "Customer",
                  role: fb.food?.name || "FitFuel Customer",
                  rating: fb.rating,
                  text: fb.comment || "Great meal!",
                }))
              : TESTIMONIALS
            ).map((t, idx) => (
              <div key={t.id || idx} className="card p-6">
                <StarRating rating={t.rating} />
                <p className="text-brand-muted mt-4 mb-6 leading-relaxed text-sm">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-brand-green/20 rounded-full flex items-center justify-center">
                    <span className="text-brand-green font-bold">{t.name[0]}</span>
                  </div>
                  <div>
                    <p className="font-bold text-sm">{t.name}</p>
                    <p className="text-brand-muted text-xs">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────────── */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="bg-gradient-to-r from-brand-green/10 to-lime-400/5 border border-brand-green/20 rounded-3xl p-16">
          <h2 className="text-4xl font-black mb-4">Ready to <span className="gradient-text">Fuel Up</span>?</h2>
          <p className="text-brand-muted text-lg mb-8 max-w-md mx-auto">Join hundreds of athletes who trust FitFuel for their daily nutrition.</p>
          <Link to="/menu" className="btn-primary text-lg py-4 px-10 inline-block">Order Now 🚀</Link>
        </div>
      </section>
    </div>
  );
}
