import express from "express";
import { body } from "express-validator";
import { prisma } from "../utils/prisma.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler, createError } from "../middleware/errorHandler.js";

const router = express.Router();

// ── GET /api/feedback/published (public: admin-selected feedback) ─────────────
router.get("/published", asyncHandler(async (req, res) => {
  const { limit = 12 } = req.query;
  const reviews = await prisma.feedback.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
    take: parseInt(limit),
    include: {
      user: { select: { id: true, name: true } },
      food: { select: { id: true, name: true, slug: true } },
    },
  });
  res.json({ success: true, data: { reviews } });
}));

// ── POST /api/feedback ─────────────────────────────────────────────────────────
router.post(
  "/",
  authenticate,
  [
    body("foodId").notEmpty(),
    body("orderId").optional({ values: "falsy" }),
    body("rating").isInt({ min: 1, max: 5 }),
    body("comment").optional().trim().isLength({ max: 500 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { foodId, orderId: rawOrderId, rating, comment } = req.body;

    let resolvedOrderId = rawOrderId;
    if (resolvedOrderId) {
      const orderItem = await prisma.orderItem.findFirst({
        where: { orderId: resolvedOrderId, foodId, order: { userId: req.user.id, status: { notIn: ["CANCELLED", "REFUNDED"] } } },
      });
      if (!orderItem) throw createError("You can only review foods from your orders.", 403);
    } else {
      const matchedItem = await prisma.orderItem.findFirst({
        where: { foodId, order: { userId: req.user.id, status: { notIn: ["CANCELLED", "REFUNDED"] } } },
        orderBy: { createdAt: "desc" },
      });
      if (matchedItem) {
        resolvedOrderId = matchedItem.orderId;
      } else {
        const latestOrder = await prisma.order.findFirst({
          where: { userId: req.user.id, status: { notIn: ["CANCELLED", "REFUNDED"] } },
          orderBy: { createdAt: "desc" },
        });
        if (!latestOrder) throw createError("Please place an order before submitting feedback.", 403);
        resolvedOrderId = latestOrder.id;
      }
    }

    const feedback = await prisma.feedback.upsert({
      where: { userId_foodId_orderId: { userId: req.user.id, foodId, orderId: resolvedOrderId } },
      update: { rating, comment, isPublished: false },
      create: { userId: req.user.id, foodId, orderId: resolvedOrderId, rating, comment, isPublished: false },
      include: {
        user: { select: { id: true, name: true } },
        food: { select: { id: true, name: true } },
      },
    });

    // Notify admin of new feedback awaiting approval
    await prisma.notification.create({
      data: {
        type: "NEW_FEEDBACK",
        title: `New Feedback from ${feedback.user.name}`,
        message: `${feedback.food.name} — ${rating}★${comment ? `: "${comment}"` : ""}`,
        data: { feedbackId: feedback.id, foodId },
      },
    }).catch(() => {});

    res.status(201).json({ success: true, message: "Feedback sent to admin for review.", data: { feedback } });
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
