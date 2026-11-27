import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../utils/api";
import FoodCard from "../components/ui/FoodCard";
import LoadingSpinner from "../components/ui/LoadingSpinner";

const SORT_OPTIONS = [
  { value: "popularity", label: "Most Popular" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest First" },
];

export default function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});

  const category = searchParams.get("category") || "";
  const search = searchParams.get("search") || "";
  const sort = searchParams.get("sort") || "popularity";
  const vegetarian = searchParams.get("vegetarian") || "";
  const page = parseInt(searchParams.get("page") || "1");

  const setParam = (key, val) => {
    const p = new URLSearchParams(searchParams);
    if (val) p.set(key, val); else p.delete(key);
    if (key !== "page") p.delete("page");
    setSearchParams(p);
  };

  const fetchFoods = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ sort, page, limit: 12 });
      if (category) params.set("category", category);
      if (search) params.set("search", search);
      if (vegetarian) params.set("vegetarian", vegetarian);
      const { data } = await api.get(`/api/foods?${params}`);
      setFoods(data.data.foods);
      setPagination(data.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [category, search, sort, vegetarian, page]);

  useEffect(() => {
    api.get("/api/categories").then(({ data }) => setCategories(data.data.categories));
  }, []);

  useEffect(() => { fetchFoods(); }, [fetchFoods]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-4xl font-black mb-2">Our <span className="gradient-text">Menu</span></h1>
        <p className="text-brand-muted">Macro-perfect meals for every fitness goal</p>
      </div>

      {/* Search + Sort */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search meals..."
            defaultValue={search}
            onChange={(e) => setParam("search", e.target.value)}
            className="input pl-10"
          />
        </div>
        <select value={sort} onChange={(e) => setParam("sort", e.target.value)} className="input sm:w-56">
          {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Filters */}
        <aside className="lg:w-64 shrink-0">
          <div className="card p-5 sticky top-24">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <svg className="w-4 h-4 text-brand-green" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
              Filters
            </h3>

            {/* Categories */}
            <div className="mb-5">
              <p className="text-brand-muted text-xs uppercase tracking-wider mb-2">Category</p>
              <button
                onClick={() => setParam("category", "")}
                className={`block w-full text-left px-3 py-2 rounded-lg text-sm transition-colors mb-1 ${!category ? "bg-brand-green/20 text-brand-green font-medium" : "hover:bg-white/5 text-brand-muted"}`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setParam("category", cat.slug)}
                  className={`block w-full text-left px-3 py-2 rounded-lg text-sm transition-colors mb-1 ${category === cat.slug ? "bg-brand-green/20 text-brand-green font-medium" : "hover:bg-white/5 text-brand-muted"}`}
                >
                  {cat.name} <span className="text-xs opacity-60">({cat._count?.foods || 0})</span>
                </button>
              ))}
            </div>

            {/* Diet type */}
            <div>
              <p className="text-brand-muted text-xs uppercase tracking-wider mb-2">Diet Type</p>
              {[["", "All"], ["true", "Vegetarian 🌱"], ["false", "Non-Veg 🍗"]].map(([val, label]) => (
                <button
                  key={label}
                  onClick={() => setParam("vegetarian", val)}
                  className={`block w-full text-left px-3 py-2 rounded-lg text-sm transition-colors mb-1 ${vegetarian === val ? "bg-brand-green/20 text-brand-green font-medium" : "hover:bg-white/5 text-brand-muted"}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Clear filters */}
            {(category || search || vegetarian) && (
              <button onClick={() => setSearchParams({})} className="mt-4 text-red-400 text-sm hover:text-red-300 w-full text-center py-2">
                ✕ Clear Filters
              </button>
            )}
          </div>
        </aside>

        {/* Food Grid */}
        <div className="flex-1">
          {loading ? (
            <LoadingSpinner size="md" />
          ) : foods.length === 0 ? (
            <div className="card p-16 text-center">
              <span className="text-5xl mb-4 block">🔍</span>
              <h3 className="font-bold text-xl mb-2">No meals found</h3>
              <p className="text-brand-muted">Try different filters or search terms.</p>
            </div>
          ) : (
            <>
              <p className="text-brand-muted text-sm mb-4">{pagination.total || 0} meals found</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {foods.map((food) => <FoodCard key={food.id} food={food} />)}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex justify-center gap-2 mt-10">
                  {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setParam("page", p)}
                      className={`w-9 h-9 rounded-lg font-bold text-sm transition-colors ${p === page ? "bg-brand-green text-brand-dark" : "bg-brand-card text-brand-muted hover:bg-brand-border"}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
