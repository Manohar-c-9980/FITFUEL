import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ff_cart")) || []; } catch { return []; }
  });

  useEffect(() => {
    localStorage.setItem("ff_cart", JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((food, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.foodId === food.id);
      if (existing) {
        return prev.map((i) => i.foodId === food.id ? { ...i, quantity: i.quantity + qty } : i);
      }
      return [...prev, {
        foodId: food.id,
        name: food.name,
        price: Number(food.price),
        imageUrl: food.imageUrl,
        calories: food.calories,
        protein: food.protein,
        quantity: qty,
      }];
    });
  }, []);

  const removeItem = useCallback((foodId) => {
    setItems((prev) => prev.filter((i) => i.foodId !== foodId));
  }, []);

  const updateQty = useCallback((foodId, qty) => {
    if (qty < 1) return removeItem(foodId);
    setItems((prev) => prev.map((i) => i.foodId === foodId ? { ...i, quantity: qty } : i));
  }, [removeItem]);

  const clearCart = useCallback(() => setItems([]), []);

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const totalItems = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQty, clearCart, subtotal, totalItems }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be inside CartProvider");
  return ctx;
};
