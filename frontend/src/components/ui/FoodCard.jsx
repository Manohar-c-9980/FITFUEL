import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import toast from "react-hot-toast";

function NutritionBadge({ icon, value, label }) {
  return (
    <div className="flex flex-col items-center bg-brand-dark rounded-lg p-2 min-w-[56px]">
      <span className="text-brand-green text-xs font-bold">{value}</span>
      <span className="text-brand-muted text-[10px]">{label}</span>
    </div>
  );
}

export default function FoodCard({ food }) {
  const { addItem, items } = useCart();
  const navigate = useNavigate();
  const inCart = items.find((i) => i.foodId === food.id);

  const handleAdd = (e) => {
    e.preventDefault();
    addItem(food);
    toast.success(`${food.name} added to cart!`, { duration: 2000 });
  };

  const handleBuy = (e) => {
    e.preventDefault();
    addItem(food);
    navigate("/checkout");
  };

  return (
    <Link to={`/food/${food.slug || food.id}`} className="card group block">
      {/* Image */}
      <div className="relative overflow-hidden h-48">
        {food.imageUrl ? (
          <img
            src={food.imageUrl}
            alt={food.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-brand-border to-brand-dark flex items-center justify-center">
            <span className="text-5xl">🥗</span>
          </div>
        )}
        {/* Badges */}
        <div className="absolute top-3 left-3 flex gap-2 flex-wrap">
          {food.isVegetarian ? (
            <span className="bg-green-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">🌱 VEG</span>
          ) : (
            <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">🍗 NON-VEG</span>
          )}
          {food.isFeatured && (
            <span className="bg-yellow-500 text-brand-dark text-[10px] font-bold px-2 py-0.5 rounded-full">⭐ POPULAR</span>
          )}
        </div>
        {!food.isAvailable && (
          <div className="absolute inset-0 bg-brand-dark/80 flex items-center justify-center">
            <span className="text-brand-muted font-bold">Currently Unavailable</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-bold text-white group-hover:text-brand-green transition-colors line-clamp-1">{food.name}</h3>
          {food.avgRating > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-yellow-400 text-xs">★</span>
              <span className="text-xs text-brand-muted">{Number(food.avgRating).toFixed(1)}</span>
            </div>
          )}
        </div>

        <p className="text-brand-muted text-sm line-clamp-2 mb-3">{food.description}</p>

        {/* Nutrition */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
          <NutritionBadge value={`${Math.round(food.calories)}`} label="kcal" />
          <NutritionBadge value={`${Math.round(food.protein)}g`} label="protein" />
          <NutritionBadge value={`${Math.round(food.carbohydrates)}g`} label="carbs" />
          <NutritionBadge value={`${Math.round(food.fat)}g`} label="fat" />
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-brand-green font-black text-lg">₹{Number(food.price).toFixed(0)}</span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleAdd}
              disabled={!food.isAvailable}
              className={`text-xs font-bold px-3 py-2 rounded-xl transition-all duration-200 ${
                food.isAvailable
                  ? inCart
                    ? "bg-brand-green/20 text-brand-green border border-brand-green"
                    : "border border-brand-green text-brand-green hover:bg-brand-green hover:text-brand-dark"
                  : "bg-brand-border text-brand-muted cursor-not-allowed"
              }`}
            >
              {inCart ? `Cart (${inCart.quantity})` : "+ Cart"}
            </button>
            <button
              onClick={handleBuy}
              disabled={!food.isAvailable}
              className={`text-xs font-bold px-3 py-2 rounded-xl transition-all duration-200 ${
                food.isAvailable
                  ? "btn-primary py-2 px-3 text-xs"
                  : "bg-brand-border text-brand-muted cursor-not-allowed"
              }`}
            >
              Buy
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}
