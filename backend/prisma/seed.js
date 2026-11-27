// FitFuel - Database Seed
// Populates initial food categories, foods, admin user and settings

import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding FitFuel database...");

  // ── Admin User ───────────────────────────────────────────────────────────
  const adminEmail = process.env.ADMIN_EMAIL || "admin@gmail.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@1234";

  const hashed = await bcrypt.hash(adminPassword, 12);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { password: hashed, role: Role.ADMIN, isActive: true },
    create: {
      name: "FitFuel Admin",
      email: adminEmail,
      password: hashed,
      role: Role.ADMIN,
      phone: "+91 9999999999",
    },
  });
  console.log(`✅ Admin ready: ${adminEmail}`);

  // ── Food Categories ───────────────────────────────────────────────────────
  const categories = [
    { name: "High Protein", slug: "high-protein", description: "Foods packed with protein for muscle building", sortOrder: 1 },
    { name: "Muscle Gain", slug: "muscle-gain", description: "Calorie-dense meals for bulking and muscle growth", sortOrder: 2 },
    { name: "Weight Loss", slug: "weight-loss", description: "Low-calorie, high-fibre meals for fat loss", sortOrder: 3 },
    { name: "Low Carb", slug: "low-carb", description: "Meals with minimal carbohydrates", sortOrder: 4 },
    { name: "Vegetarian", slug: "vegetarian", description: "Plant-based protein-rich meals", sortOrder: 5 },
    { name: "Non-Vegetarian", slug: "non-vegetarian", description: "Lean meat and egg-based meals", sortOrder: 6 },
    { name: "Protein Drinks", slug: "protein-drinks", description: "Smoothies and shakes packed with nutrition", sortOrder: 7 },
    { name: "Healthy Snacks", slug: "healthy-snacks", description: "Clean snacks for between meals", sortOrder: 8 },
    { name: "Oats Meals", slug: "oats-meals", description: "Wholesome oats bowls with milk, dry fruits, honey & seed powder", sortOrder: 9 },
    { name: "Salads & Sprouts", slug: "salads-sprouts", description: "Fresh fruit and sprout salads rich in fibre and micronutrients", sortOrder: 10 },
    { name: "Egg Items", slug: "egg-items", description: "High-protein boiled, omelette and scrambled egg meals", sortOrder: 11 },
    { name: "Paneer & Chapathi", slug: "paneer-chapathi", description: "Homestyle paneer curry paired with whole-wheat chapathi", sortOrder: 12 },
    { name: "Fresh Fruits", slug: "fresh-fruits", description: "Freshly cut seasonal fruit bowls for natural energy", sortOrder: 13 },
    { name: "Sweet Potato", slug: "sweet-potato", description: "Complex-carb sweet potato meals for sustained energy", sortOrder: 14 },
  ];

  const catMap = {};
  for (const cat of categories) {
    const c = await prisma.foodCategory.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    catMap[cat.slug] = c.id;
    console.log(`✅ Category: ${cat.name}`);
  }

  // ── Foods ─────────────────────────────────────────────────────────────────
  // NOTE: Nutrition values are ESTIMATES based on stated serving sizes.
  // Verify against actual recipes before publishing to customers.
  const foods = [
    {
      categorySlug: "non-vegetarian",
      name: "Grilled Chicken Bowl",
      slug: "grilled-chicken-bowl",
      description: "Tender grilled chicken breast with brown rice, steamed broccoli and a light lemon-herb dressing. A complete macro-balanced meal for athletes.",
      ingredients: "Chicken breast (200g), brown rice (100g cooked), broccoli florets (100g), olive oil (5ml), lemon juice, garlic, herbs, salt, pepper",
      servingSize: "450g",
      calories: 480,
      protein: 45,
      carbohydrates: 42,
      fat: 10,
      price: 299,
      isVegetarian: false,
      isFeatured: true,
      popularityScore: 95,
    },
    {
      categorySlug: "vegetarian",
      name: "Paneer Protein Bowl",
      slug: "paneer-protein-bowl",
      description: "Fresh paneer cubes marinated in spices, grilled to perfection, served with quinoa and sautéed vegetables. High in protein and completely vegetarian.",
      ingredients: "Paneer (150g), quinoa (80g cooked), bell peppers, onion, tomatoes, olive oil, cumin, turmeric, coriander, salt",
      servingSize: "400g",
      calories: 420,
      protein: 28,
      carbohydrates: 35,
      fat: 15,
      price: 269,
      isVegetarian: true,
      isFeatured: true,
      popularityScore: 88,
    },
    {
      categorySlug: "high-protein",
      name: "Egg White Omelette",
      slug: "egg-white-omelette",
      description: "Fluffy egg white omelette loaded with spinach, mushrooms and low-fat cheese. Zero yolk, all protein – the perfect lean breakfast.",
      ingredients: "Egg whites (6), spinach (60g), mushrooms (80g), low-fat mozzarella (30g), olive oil (5ml), black pepper, salt, chili flakes",
      servingSize: "300g",
      calories: 220,
      protein: 32,
      carbohydrates: 6,
      fat: 7,
      price: 199,
      isVegetarian: true,
      isFeatured: true,
      popularityScore: 82,
    },
    {
      categorySlug: "healthy-snacks",
      name: "Oats Banana Bowl",
      slug: "oats-banana-bowl",
      description: "Rolled oats cooked with almond milk, topped with fresh banana slices, mixed seeds and a drizzle of honey. Perfect pre-workout fuel.",
      ingredients: "Rolled oats (80g), almond milk (200ml), banana (1 medium), chia seeds (10g), pumpkin seeds (10g), honey (10ml), cinnamon",
      servingSize: "380g",
      calories: 380,
      protein: 12,
      carbohydrates: 68,
      fat: 8,
      price: 179,
      isVegetarian: true,
      isFeatured: false,
      popularityScore: 75,
    },
    {
      categorySlug: "protein-drinks",
      name: "Peanut Butter Smoothie",
      slug: "peanut-butter-smoothie",
      description: "Creamy smoothie blended with natural peanut butter, banana, oats, whey protein and low-fat milk. A power-packed post-workout shake.",
      ingredients: "Natural peanut butter (30g), banana (1), oats (40g), whey protein powder (30g), low-fat milk (300ml), ice cubes",
      servingSize: "500ml",
      calories: 450,
      protein: 35,
      carbohydrates: 48,
      fat: 12,
      price: 229,
      isVegetarian: true,
      isFeatured: true,
      popularityScore: 90,
    },
    {
      categorySlug: "weight-loss",
      name: "Sprouts Salad",
      slug: "sprouts-salad",
      description: "Mixed sprouts salad with cucumber, tomatoes, onion, lemon and chaat masala. Loaded with fibre, protein and micronutrients.",
      ingredients: "Moong sprouts (100g), chickpea sprouts (50g), cucumber, tomatoes, onion, lemon juice, chaat masala, coriander, salt",
      servingSize: "280g",
      calories: 180,
      protein: 10,
      carbohydrates: 28,
      fat: 2,
      price: 149,
      isVegetarian: true,
      isFeatured: false,
      popularityScore: 70,
    },
    {
      categorySlug: "high-protein",
      name: "Boiled Egg Meal Pack",
      slug: "boiled-egg-meal-pack",
      description: "Six perfectly boiled eggs with whole-wheat toast, sliced avocado and a portion of mixed nuts. Simple, effective, protein-rich.",
      ingredients: "Eggs (6 boiled), whole-wheat bread (2 slices), avocado (half), mixed nuts (20g), black pepper, rock salt",
      servingSize: "420g",
      calories: 490,
      protein: 36,
      carbohydrates: 24,
      fat: 28,
      price: 219,
      isVegetarian: false,
      isFeatured: false,
      popularityScore: 78,
    },
    {
      categorySlug: "vegetarian",
      name: "Tofu Protein Bowl",
      slug: "tofu-protein-bowl",
      description: "Pan-seared firm tofu with edamame, brown rice, shredded carrots and a sesame-ginger sauce. Completely plant-based, high-protein.",
      ingredients: "Firm tofu (200g), edamame (60g), brown rice (90g cooked), carrots, sesame oil (5ml), soy sauce, ginger, garlic, sesame seeds",
      servingSize: "420g",
      calories: 390,
      protein: 26,
      carbohydrates: 40,
      fat: 12,
      price: 249,
      isVegetarian: true,
      isFeatured: false,
      popularityScore: 72,
    },
    {
      categorySlug: "healthy-snacks",
      name: "Greek Yogurt Bowl",
      slug: "greek-yogurt-bowl",
      description: "Thick Greek yogurt topped with fresh berries, granola and a teaspoon of flaxseeds. High in probiotics and protein.",
      ingredients: "Greek yogurt (200g), mixed berries (100g), low-sugar granola (30g), flaxseeds (5g), honey drizzle",
      servingSize: "340g",
      calories: 300,
      protein: 18,
      carbohydrates: 38,
      fat: 6,
      price: 189,
      isVegetarian: true,
      isFeatured: true,
      popularityScore: 84,
    },
    {
      categorySlug: "muscle-gain",
      name: "Brown Rice Chicken Meal",
      slug: "brown-rice-chicken-meal",
      description: "Generous serving of grilled chicken thighs over seasoned brown rice with sweet potato mash. Calorie-dense meal for bulking.",
      ingredients: "Chicken thighs (220g), brown rice (120g cooked), sweet potato (150g), olive oil, rosemary, garlic, paprika, salt",
      servingSize: "520g",
      calories: 580,
      protein: 48,
      carbohydrates: 55,
      fat: 14,
      price: 329,
      isVegetarian: false,
      isFeatured: true,
      popularityScore: 92,
    },
    {
      categorySlug: "high-protein",
      name: "Protein Sandwich",
      slug: "protein-sandwich",
      description: "Whole-wheat sandwich with grilled chicken or paneer, fresh veggies and high-protein spread. Great on-the-go meal.",
      ingredients: "Whole-wheat bread (2 slices), grilled chicken or paneer (120g), lettuce, tomatoes, cucumber, low-fat mayo, mustard sauce",
      servingSize: "280g",
      calories: 340,
      protein: 28,
      carbohydrates: 32,
      fat: 10,
      price: 189,
      isVegetarian: false,
      isFeatured: false,
      popularityScore: 76,
    },
    {
      categorySlug: "healthy-snacks",
      name: "Fruit and Nut Bowl",
      slug: "fruit-and-nut-bowl",
      description: "Fresh seasonal fruits with a generous mix of almonds, walnuts, pistachios and dates. Natural energy in every bite.",
      ingredients: "Apple, banana, papaya, almonds (20g), walnuts (15g), pistachios (10g), dates (3), lemon juice",
      servingSize: "320g",
      calories: 350,
      protein: 8,
      carbohydrates: 55,
      fat: 14,
      price: 199,
      isVegetarian: true,
      isFeatured: false,
      popularityScore: 68,
    },
    {
      categorySlug: "oats-meals",
      name: "Royal Dry Fruit Oats Meal",
      slug: "royal-dry-fruit-oats-meal",
      description: "Creamy rolled oats simmered in milk, topped with mixed dry fruits, pure honey and roasted seed powder. Ideal pre-workout or breakfast fuel.",
      ingredients: "Rolled oats (80g), milk (250ml), almonds, cashews, raisins, dates, pure honey (15ml), chia & flax seed powder (15g)",
      servingSize: "400g",
      calories: 440,
      protein: 16,
      carbohydrates: 62,
      fat: 14,
      price: 189,
      isVegetarian: true,
      isFeatured: true,
      popularityScore: 89,
    },
    {
      categorySlug: "salads-sprouts",
      name: "Fruits & Sprouts Power Salad",
      slug: "fruits-sprouts-power-salad",
      description: "Crunchy moong and chickpea sprouts tossed with fresh pomegranate, apple, cucumber, lemon and mild herbs. High fibre and plant protein.",
      ingredients: "Moong sprouts (100g), chana sprouts (50g), apple, pomegranate, cucumber, lemon juice, chaat masala, mint",
      servingSize: "320g",
      calories: 230,
      protein: 12,
      carbohydrates: 38,
      fat: 3,
      price: 169,
      isVegetarian: true,
      isFeatured: true,
      popularityScore: 85,
    },
    {
      categorySlug: "egg-items",
      name: "Masala Egg Bhurji & Toast",
      slug: "masala-egg-bhurji-toast",
      description: "Spiced 4-egg bhurji cooked with onions, tomatoes and minimal olive oil, served with 2 whole-wheat toasts.",
      ingredients: "Whole eggs (4), onion, tomato, green chili, coriander, turmeric, olive oil (5ml), whole-wheat bread (2 slices)",
      servingSize: "340g",
      calories: 410,
      protein: 28,
      carbohydrates: 28,
      fat: 20,
      price: 179,
      isVegetarian: false,
      isFeatured: false,
      popularityScore: 81,
    },
    {
      categorySlug: "paneer-chapathi",
      name: "Paneer Curry & Chapathi",
      slug: "paneer-curry-chapathi",
      description: "High-protein homestyle paneer curry cooked in light tomato-cashew gravy served with 3 soft whole-wheat chapathis.",
      ingredients: "Fresh paneer (150g), whole-wheat chapathi (3), tomato puree, onion, ginger-garlic, light cream, cumin, garam masala",
      servingSize: "450g",
      calories: 520,
      protein: 29,
      carbohydrates: 56,
      fat: 18,
      price: 239,
      isVegetarian: true,
      isFeatured: true,
      popularityScore: 91,
    },
    {
      categorySlug: "fresh-fruits",
      name: "Fresh Seasonal Fruits Bowl",
      slug: "fresh-seasonal-fruits-bowl",
      description: "Chilled bowl of freshly cut papaya, watermelon, apple, banana and pomegranate for clean hydration and natural vitamins.",
      ingredients: "Papaya (100g), watermelon (100g), apple (80g), banana (1), pomegranate (40g), mint, black salt",
      servingSize: "350g",
      calories: 190,
      protein: 3,
      carbohydrates: 44,
      fat: 1,
      price: 139,
      isVegetarian: true,
      isFeatured: false,
      popularityScore: 74,
    },
    {
      categorySlug: "sweet-potato",
      name: "Roasted Sweet Potato Bowl",
      slug: "roasted-sweet-potato-bowl",
      description: "Oven-roasted sweet potato cubes seasoned with herbs, black pepper and olive oil — clean complex carbs for sustained gym energy.",
      ingredients: "Sweet potato (300g), olive oil (5ml), black pepper, rosemary, paprika, rock salt, lemon zest",
      servingSize: "300g",
      calories: 290,
      protein: 5,
      carbohydrates: 60,
      fat: 4,
      price: 149,
      isVegetarian: true,
      isFeatured: false,
      popularityScore: 77,
    },
  ];

  for (const food of foods) {
    const { categorySlug, ...foodData } = food;
    await prisma.food.upsert({
      where: { slug: foodData.slug },
      update: {},
      create: {
        ...foodData,
        categoryId: catMap[categorySlug],
      },
    });
    console.log(`✅ Food: ${foodData.name}`);
  }

  // ── Admin Settings ─────────────────────────────────────────────────────────
  const settings = [
    { key: "delivery_charge", value: "50" },
    { key: "free_delivery_above", value: "500" },
    { key: "pickup_enabled", value: "true" },
    { key: "owner_phone", value: "+91 9999999999" },
    { key: "restaurant_name", value: "FitFuel Kitchen" },
    { key: "restaurant_address", value: "123 Fitness Street, Mumbai, MH 400001" },
    { key: "opening_hours", value: "7:00 AM - 10:00 PM" },
    { key: "whatsapp_number", value: "+919999999999" },
  ];

  for (const s of settings) {
    await prisma.adminSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }
  console.log("✅ Admin settings seeded");

  console.log("\n🎉 FitFuel database seeded successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
