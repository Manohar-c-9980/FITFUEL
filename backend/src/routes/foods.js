import express from "express";
import { body, query } from "express-validator";
import { prisma } from "../utils/prisma.js";
import { authenticate, requireAdmin, optionalAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler, createError } from "../middleware/errorHandler.js";

const router = express.Router();

// ── GET /api/foods ─────────────────────────────────────────────────────────────
router.get(
  "/",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const {
      category,
      search,
      vegetarian,
      available,
      sort = "popularity",
      page = 1,
      limit = 20,
    } = req.query;

    const where = {};
    if (category) where.category = { slug: category };
    if (search) where.OR = [{ name: { contains: search, mode: "insensitive" } }, { description: { contains: search, mode: "insensitive" } }];
    if (vegetarian === "true") where.isVegetarian = true;
    if (available === "true") where.isAvailable = true;
    if (available !== "false") where.isAvailable = true; // default: only show available

    const orderBy =
      sort === "price_asc" ? { price: "asc" }
      : sort === "price_desc" ? { price: "desc" }
      : sort === "popularity" ? { popularityScore: "desc" }
      : sort === "newest" ? { createdAt: "desc" }
      : { popularityScore: "desc" };

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [foods, total] = await Promise.all([
      prisma.food.findMany({
        where,
        orderBy,
        skip,
        take: parseInt(limit),
        include: {
          category: { select: { id: true, name: true, slug: true } },
          _count: { select: { feedback: true } },
        },
      }),
      prisma.food.count({ where }),
    ]);

    // Compute avg ratings
    const foodsWithRatings = await Promise.all(
      foods.map(async (food) => {
        const agg = await prisma.feedback.aggregate({
          where: { foodId: food.id, isPublished: true },
          _avg: { rating: true },
        });
        return { ...food, avgRating: agg._avg.rating || 0 };
      })
    );

    res.json({
      success: true,
      data: {
        foods: foodsWithRatings,
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
      },
    });
  })
);

// ── GET /api/foods/:id ────────────────────────────────────────────────────────
router.get("/:id", asyncHandler(async (req, res) => {
  const food = await prisma.food.findFirst({
    where: { OR: [{ id: req.params.id }, { slug: req.params.id }] },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      feedback: {
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { user: { select: { id: true, name: true } } },
      },
    },
  });
  if (!food) throw createError("Food item not found.", 404);

  const agg = await prisma.feedback.aggregate({
    where: { foodId: food.id, isPublished: true },
    _avg: { rating: true },
    _count: { rating: true },
  });

  // Related foods
  const related = await prisma.food.findMany({
    where: { categoryId: food.categoryId, id: { not: food.id }, isAvailable: true },
    take: 4,
    orderBy: { popularityScore: "desc" },
    select: { id: true, name: true, slug: true, imageUrl: true, price: true, calories: true, protein: true },
  });

  res.json({
    success: true,
    data: {
      food: { ...food, avgRating: agg._avg.rating || 0, totalReviews: agg._count.rating },
      related,
    },
  });
}));

// ── POST /api/foods ──────────────────────────────────────────────── (Admin) ──
router.post(
  "/",
  authenticate,
  requireAdmin,
  [
    body("name").trim().notEmpty(),
    body("categoryId").notEmpty(),
    body("description").notEmpty(),
    body("ingredients").notEmpty(),
    body("servingSize").notEmpty(),
    body("calories").isFloat({ min: 0 }),
    body("protein").isFloat({ min: 0 }),
    body("carbohydrates").isFloat({ min: 0 }),
    body("fat").isFloat({ min: 0 }),
    body("price").isFloat({ min: 0 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { name, categoryId, description, ingredients, servingSize, calories, protein, carbohydrates, fat, price, isVegetarian, isFeatured, imageUrl, imagePublicId } = req.body;

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Date.now();

    const food = await prisma.food.create({
      data: { name, slug, categoryId, description, ingredients, servingSize, calories, protein, carbohydrates, fat, price, isVegetarian: !!isVegetarian, isFeatured: !!isFeatured, imageUrl, imagePublicId },
      include: { category: true },
    });

    res.status(201).json({ success: true, message: "Food created.", data: { food } });
  })
);

// ── PUT /api/foods/:id ───────────────────────────────────────────── (Admin) ──
router.put(
  "/:id",
  authenticate,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { name, categoryId, description, ingredients, servingSize, calories, protein, carbohydrates, fat, price, isVegetarian, isFeatured, isAvailable, imageUrl, imagePublicId } = req.body;

    const food = await prisma.food.update({
      where: { id: req.params.id },
      data: {
        ...(name && { name }),
        ...(categoryId && { categoryId }),
        ...(description && { description }),
        ...(ingredients && { ingredients }),
        ...(servingSize && { servingSize }),
        ...(calories !== undefined && { calories }),
        ...(protein !== undefined && { protein }),
        ...(carbohydrates !== undefined && { carbohydrates }),
        ...(fat !== undefined && { fat }),
        ...(price !== undefined && { price }),
        ...(isVegetarian !== undefined && { isVegetarian }),
        ...(isFeatured !== undefined && { isFeatured }),
        ...(isAvailable !== undefined && { isAvailable }),
        ...(imageUrl && { imageUrl }),
        ...(imagePublicId && { imagePublicId }),
      },
      include: { category: true },
    });

    res.json({ success: true, message: "Food updated.", data: { food } });
  })
);

// ── DELETE /api/foods/:id ────────────────────────────────────────── (Admin) ──
router.delete("/:id", authenticate, requireAdmin, asyncHandler(async (req, res) => {
  await prisma.food.update({ where: { id: req.params.id }, data: { isAvailable: false } });
  res.json({ success: true, message: "Food archived (marked unavailable)." });
}));

export default router;
