import express from "express";
import { body } from "express-validator";
import { prisma } from "../utils/prisma.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler, createError } from "../middleware/errorHandler.js";

const router = express.Router();

// ── POST /api/feedback ─────────────────────────────────────────────────────────
router.post(
  "/",
  authenticate,
  [
    body("foodId").notEmpty(),
    body("orderId").notEmpty(),
    body("rating").isInt({ min: 1, max: 5 }),
    body("comment").optional().trim().isLength({ max: 500 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { foodId, orderId, rating, comment } = req.body;

    // Verify this user purchased this food in this order
    const orderItem = await prisma.orderItem.findFirst({
      where: { orderId, foodId, order: { userId: req.user.id, status: "DELIVERED" } },
    });
    if (!orderItem) throw createError("You can only review foods from your completed orders.", 403);

    const feedback = await prisma.feedback.upsert({
      where: { userId_foodId_orderId: { userId: req.user.id, foodId, orderId } },
      update: { rating, comment },
      create: { userId: req.user.id, foodId, orderId, rating, comment },
      include: { user: { select: { id: true, name: true } } },
    });

    res.status(201).json({ success: true, message: "Review submitted.", data: { feedback } });
  })
);

// ── GET /api/feedback/my-feedback ─────────────────────────────────────────────
router.get("/my-feedback", authenticate, asyncHandler(async (req, res) => {
  const reviews = await prisma.feedback.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      food: { select: { id: true, name: true, slug: true, imageUrl: true } },
      order: { select: { id: true, orderNumber: true } },
    },
  });
  res.json({ success: true, data: { reviews } });
}));

// ── GET /api/foods/:foodId/feedback ───────────────────────────────────────────
router.get("/food/:foodId", asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [reviews, total, agg] = await Promise.all([
    prisma.feedback.findMany({
      where: { foodId: req.params.foodId, isPublished: true },
      orderBy: { createdAt: "desc" },
      skip,
      take: parseInt(limit),
      include: { user: { select: { id: true, name: true } } },
    }),
    prisma.feedback.count({ where: { foodId: req.params.foodId, isPublished: true } }),
    prisma.feedback.aggregate({
      where: { foodId: req.params.foodId, isPublished: true },
      _avg: { rating: true },
      _count: { rating: true },
    }),
  ]);

  // Rating breakdown
  const breakdown = await prisma.feedback.groupBy({
    by: ["rating"],
    where: { foodId: req.params.foodId, isPublished: true },
    _count: true,
  });

  res.json({
    success: true,
    data: {
      reviews,
      avgRating: agg._avg.rating || 0,
      totalReviews: agg._count.rating,
      breakdown: breakdown.reduce((acc, b) => ({ ...acc, [b.rating]: b._count }), {}),
      pagination: { page: parseInt(page), total, pages: Math.ceil(total / parseInt(limit)) },
    },
  });
}));

// ── GET /api/feedback (admin) ─────────────────────────────────────────────────
router.get("/", authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [reviews, total] = await Promise.all([
    prisma.feedback.findMany({
      orderBy: { createdAt: "desc" },
      skip,
      take: parseInt(limit),
      include: {
        user: { select: { id: true, name: true, email: true } },
        food: { select: { id: true, name: true } },
      },
    }),
    prisma.feedback.count(),
  ]);

  res.json({ success: true, data: { reviews, pagination: { page: parseInt(page), total, pages: Math.ceil(total / parseInt(limit)) } } });
}));

// ── PATCH /api/feedback/:id (admin) ──────────────────────────────────────────
router.patch("/:id", authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { isPublished, adminReply } = req.body;
  const feedback = await prisma.feedback.update({
    where: { id: req.params.id },
    data: {
      ...(isPublished !== undefined && { isPublished }),
      ...(adminReply !== undefined && { adminReply, repliedAt: new Date() }),
    },
  });
  res.json({ success: true, data: { feedback } });
}));

export default router;
