import express from "express";
import { prisma } from "../utils/prisma.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import { asyncHandler, createError } from "../middleware/errorHandler.js";

const router = express.Router();

// All admin routes require auth + admin role
router.use(authenticate, requireAdmin);

// ── GET /api/admin/dashboard ──────────────────────────────────────────────────
router.get("/dashboard", asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [
    totalOrders,
    todayOrders,
    totalCustomers,
    totalFoods,
    revenueAll,
    revenueMonth,
    avgRating,
    popularFoods,
    recentOrders,
    ordersByStatus,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { createdAt: { gte: today } } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.food.count({ where: { isAvailable: true } }),
    prisma.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { totalAmount: true } }),
    prisma.order.aggregate({ where: { paymentStatus: "PAID", createdAt: { gte: thisMonth } }, _sum: { totalAmount: true } }),
    prisma.feedback.aggregate({ where: { isPublished: true }, _avg: { rating: true } }),
    prisma.food.findMany({ orderBy: { totalOrders: "desc" }, take: 5, select: { id: true, name: true, totalOrders: true, imageUrl: true, price: true } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { user: { select: { name: true } }, items: { select: { foodName: true, quantity: true } } } }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
  ]);

  res.json({
    success: true,
    data: {
      totalOrders,
      todayOrders,
      totalCustomers,
      totalFoods,
      totalRevenue: Number(revenueAll._sum.totalAmount || 0),
      monthlyRevenue: Number(revenueMonth._sum.totalAmount || 0),
      avgRating: avgRating._avg.rating || 0,
      popularFoods,
      recentOrders,
      ordersByStatus: Object.fromEntries(ordersByStatus.map((o) => [o.status, o._count])),
    },
  });
}));

// ── GET /api/admin/orders ─────────────────────────────────────────────────────
router.get("/orders", asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, payment, search } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const where = {};
  if (status) where.status = status;
  if (payment) where.paymentStatus = payment;
  if (search) where.OR = [{ orderNumber: { contains: search, mode: "insensitive" } }, { user: { name: { contains: search, mode: "insensitive" } } }];

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: parseInt(limit),
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        items: { select: { foodName: true, quantity: true, unitPrice: true, subtotal: true } },
        payment: true,
      },
    }),
    prisma.order.count({ where }),
  ]);

  res.json({ success: true, data: { orders, pagination: { page: parseInt(page), total, pages: Math.ceil(total / parseInt(limit)) } } });
}));

// ── GET /api/admin/orders/:id ─────────────────────────────────────────────────
router.get("/orders/:id", asyncHandler(async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      items: true,
      payment: true,
      feedback: { include: { food: { select: { name: true } }, user: { select: { name: true } } } },
    },
  });
  if (!order) throw createError("Order not found.", 404);
  res.json({ success: true, data: { order } });
}));

// ── PATCH /api/admin/orders/:id/status ─────────────────────────────────────────
router.patch("/orders/:id/status", asyncHandler(async (req, res) => {
  const { status, cancelReason, adminNotes, estimatedDeliveryAt } = req.body;
  const validStatuses = ["PENDING","CONFIRMED","PREPARING","READY","OUT_FOR_DELIVERY","DELIVERED","CANCELLED","REFUNDED"];
  if (!validStatuses.includes(status)) throw createError("Invalid status.", 400);

  const order = await prisma.order.update({
    where: { id: req.params.id },
    data: {
      status,
      ...(cancelReason && { cancelReason }),
      ...(adminNotes && { adminNotes }),
      ...(estimatedDeliveryAt && { estimatedDeliveryAt: new Date(estimatedDeliveryAt) }),
      ...(status === "DELIVERED" && { deliveredAt: new Date(), paymentStatus: "PAID" }),
    },
  });
  res.json({ success: true, message: "Status updated.", data: { order } });
}));

// ── GET /api/admin/customers ──────────────────────────────────────────────────
router.get("/customers", asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const where = { role: "CUSTOMER" };
  if (search) where.OR = [{ name: { contains: search, mode: "insensitive" } }, { email: { contains: search, mode: "insensitive" } }];

  const [customers, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: parseInt(limit),
      select: {
        id: true, name: true, email: true, phone: true, isActive: true, createdAt: true,
        _count: { select: { orders: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  res.json({ success: true, data: { customers, pagination: { page: parseInt(page), total, pages: Math.ceil(total / parseInt(limit)) } } });
}));

// ── PATCH /api/admin/customers/:id ───────────────────────────────────────────
router.patch("/customers/:id", asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { ...(isActive !== undefined && { isActive }) },
    select: { id: true, name: true, email: true, isActive: true },
  });
  res.json({ success: true, data: { user } });
}));

// ── GET /api/admin/reports ────────────────────────────────────────────────────
router.get("/reports", asyncHandler(async (req, res) => {
  const { period = "monthly" } = req.query;
  const now = new Date();

  let groupFormat;
  let startDate;

  if (period === "daily") {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
  } else if (period === "weekly") {
    startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  } else {
    startDate = new Date(now.getFullYear() - 1, now.getMonth(), 1);
  }

  // Raw sales data grouped by day
  const sales = await prisma.$queryRaw`
    SELECT 
      DATE_TRUNC(${period === "daily" ? "day" : period === "weekly" ? "week" : "month"}, "createdAt") as period,
      COUNT(*)::int as orders,
      COALESCE(SUM("totalAmount"), 0)::float as revenue
    FROM orders
    WHERE "createdAt" >= ${startDate} AND "paymentStatus" = 'PAID'
    GROUP BY 1
    ORDER BY 1
  `;

  const topFoods = await prisma.food.findMany({
    orderBy: { totalOrders: "desc" },
    take: 10,
    select: { id: true, name: true, totalOrders: true, price: true, imageUrl: true },
  });

  const orderStats = await prisma.order.groupBy({ by: ["status"], _count: true });
  const paymentStats = await prisma.order.groupBy({ by: ["paymentMethod"], _count: true, _sum: { totalAmount: true } });

  res.json({
    success: true,
    data: {
      sales,
      topFoods,
      orderStats: Object.fromEntries(orderStats.map((o) => [o.status, o._count])),
      paymentStats: paymentStats.map((p) => ({
        method: p.paymentMethod,
        count: p._count,
        revenue: Number(p._sum.totalAmount || 0),
      })),
    },
  });
}));

// ── GET /api/admin/notifications ──────────────────────────────────────────────
router.get("/notifications", asyncHandler(async (req, res) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: null }, // global (admin) notifications
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  res.json({ success: true, data: { notifications } });
}));

router.patch("/notifications/:id/read", asyncHandler(async (req, res) => {
  await prisma.notification.update({ where: { id: req.params.id }, data: { isRead: true } });
  res.json({ success: true });
}));

// ── GET /api/admin/settings ───────────────────────────────────────────────────
router.get("/settings", asyncHandler(async (req, res) => {
  const settings = await prisma.adminSetting.findMany();
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  res.json({ success: true, data: { settings: map } });
}));

router.put("/settings", asyncHandler(async (req, res) => {
  const updates = req.body; // { key: value, ... }
  await Promise.all(
    Object.entries(updates).map(([key, value]) =>
      prisma.adminSetting.upsert({ where: { key }, update: { value: String(value) }, create: { key, value: String(value) } })
    )
  );
  res.json({ success: true, message: "Settings updated." });
}));

export default router;
