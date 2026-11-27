import express from "express";
import { body } from "express-validator";
import { prisma } from "../utils/prisma.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler, createError } from "../middleware/errorHandler.js";
import { sendOrderNotificationEmail, sendOrderConfirmationEmail } from "../utils/email.js";
import { io } from "../server.js";

const router = express.Router();

function generateOrderNumber() {
  return "FF" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 5).toUpperCase();
}

// ── POST /api/orders ───────────────────────────────────────────────────────────
router.post(
  "/",
  authenticate,
  [
    body("items").isArray({ min: 1 }).withMessage("At least one item required"),
    body("items.*.foodId").notEmpty(),
    body("items.*.quantity").isInt({ min: 1 }),
    body("paymentMethod").isIn(["RAZORPAY", "COD", "PICKUP"]),
    body("deliveryMode").isIn(["DELIVERY", "PICKUP"]),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { items, paymentMethod, deliveryMode, deliveryAddress, deliveryInstructions, razorpayOrderId } = req.body;

    // ── Validate items & compute totals from DB ───────────────────────────────
    const foodIds = items.map((i) => i.foodId);
    const foods = await prisma.food.findMany({
      where: { id: { in: foodIds }, isAvailable: true },
      select: { id: true, name: true, price: true, imageUrl: true },
    });

    if (foods.length !== foodIds.length) {
      throw createError("One or more items are unavailable.", 400);
    }

    const foodMap = Object.fromEntries(foods.map((f) => [f.id, f]));

    let subtotal = 0;
    const orderItems = items.map((item) => {
      const food = foodMap[item.foodId];
      const unitPrice = Number(food.price);
      const qty = parseInt(item.quantity);
      const sub = unitPrice * qty;
      subtotal += sub;
      return { foodId: food.id, foodName: food.name, foodImage: food.imageUrl, unitPrice, quantity: qty, subtotal: sub };
    });

    // ── Delivery charge from admin settings ───────────────────────────────────
    const dcSetting = await prisma.adminSetting.findUnique({ where: { key: "delivery_charge" } });
    const freeSetting = await prisma.adminSetting.findUnique({ where: { key: "free_delivery_above" } });
    const deliveryCharge = deliveryMode === "PICKUP" ? 0
      : subtotal >= Number(freeSetting?.value || 500) ? 0
      : Number(dcSetting?.value || 50);
    const totalAmount = subtotal + deliveryCharge;

    // ── Create order in transaction ────────────────────────────────────────────
    const order = await prisma.$transaction(async (tx) => {
      const o = await tx.order.create({
        data: {
          userId: req.user.id,
          orderNumber: generateOrderNumber(),
          status: "PENDING",
          deliveryMode,
          paymentMethod,
          paymentStatus: paymentMethod === "COD" || paymentMethod === "PICKUP" ? "COD_PENDING" : "PENDING",
          subtotal,
          deliveryCharge,
          totalAmount,
          deliveryAddress,
          deliveryInstructions,
          items: { create: orderItems },
          payment: {
            create: {
              amount: totalAmount,
              method: paymentMethod,
              status: paymentMethod === "COD" || paymentMethod === "PICKUP" ? "COD_PENDING" : "PENDING",
              ...(razorpayOrderId && { razorpayOrderId }),
            },
          },
        },
        include: {
          items: true,
          user: { select: { id: true, name: true, email: true, phone: true } },
          payment: true,
        },
      });

      // Update food popularity
      await Promise.all(
        orderItems.map((item) =>
          tx.food.update({
            where: { id: item.foodId },
            data: { totalOrders: { increment: item.quantity }, popularityScore: { increment: item.quantity } },
          })
        )
      );

      return o;
    });

    // ── Notifications (non-blocking) ──────────────────────────────────────────
    setImmediate(async () => {
      try {
        // Email to owner
        await sendOrderNotificationEmail(order);
        // Email to customer
        await sendOrderConfirmationEmail(order);
        // Real-time socket notification
        const itemsSummary = order.items.map((i) => `${i.foodName} ×${i.quantity}`).join(", ");
        const bookedByName = order.deliveryAddress?.fullName || order.user.name;
        const bookedPhone = order.deliveryAddress?.phone || order.user.phone || "";
        io.to("admin-room").emit("new-order", {
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerName: bookedByName,
          phone: bookedPhone,
          itemsSummary,
          totalAmount: order.totalAmount,
          paymentStatus: order.paymentStatus,
          paymentMethod: order.paymentMethod,
          itemCount: order.items.length,
          createdAt: order.createdAt,
        });
        // Mark notification sent
        await prisma.order.update({ where: { id: order.id }, data: { notificationSent: true } });
        // Save notification in DB
        await prisma.notification.create({
          data: {
            type: "NEW_ORDER",
            title: `New Order from ${bookedByName}`,
            message: `${itemsSummary} — ₹${Number(order.totalAmount).toFixed(0)} (${order.paymentMethod})`,
            data: {
              orderId: order.id,
              orderNumber: order.orderNumber,
              customerName: bookedByName,
              phone: bookedPhone,
              itemsSummary,
              totalAmount: Number(order.totalAmount),
              paymentMethod: order.paymentMethod,
            },
          },
        });
      } catch (err) {
        console.error("Notification error:", err.message);
      }
    });

    res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      data: { order: { id: order.id, orderNumber: order.orderNumber, totalAmount: order.totalAmount, paymentStatus: order.paymentStatus } },
    });
  })
);

// ── GET /api/orders/my-orders ─────────────────────────────────────────────────
router.get("/my-orders", authenticate, asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      skip,
      take: parseInt(limit),
      include: { items: true, payment: true },
    }),
    prisma.order.count({ where: { userId: req.user.id } }),
  ]);

  res.json({ success: true, data: { orders, pagination: { page: parseInt(page), total, pages: Math.ceil(total / parseInt(limit)) } } });
}));

// ── GET /api/orders/:id ───────────────────────────────────────────────────────
router.get("/:id", authenticate, asyncHandler(async (req, res) => {
  const order = await prisma.order.findFirst({
    where: {
      id: req.params.id,
      ...(req.user.role !== "ADMIN" && { userId: req.user.id }),
    },
    include: {
      items: true,
      payment: true,
      user: { select: { id: true, name: true, email: true, phone: true } },
      feedback: true,
    },
  });

  if (!order) throw createError("Order not found.", 404);
  res.json({ success: true, data: { order } });
}));

// ── PATCH /api/admin/orders/:id/status ─────────────────────── (Admin) ──────
router.patch("/admin/:id/status", authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { status, cancelReason, adminNotes, estimatedDeliveryAt } = req.body;

  const validStatuses = ["PENDING", "CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "REFUNDED"];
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
    include: { user: true, items: true },
  });

  // Notify customer via socket
  io.emit(`order-update-${order.userId}`, { orderId: order.id, status: order.status });

  res.json({ success: true, message: "Order status updated.", data: { order } });
}));

// Address routes
router.get("/addresses", authenticate, asyncHandler(async (req, res) => {
  const addresses = await prisma.address.findMany({ where: { userId: req.user.id }, orderBy: { isDefault: "desc" } });
  res.json({ success: true, data: { addresses } });
}));

router.post(
  "/addresses",
  authenticate,
  [body("addressLine1").notEmpty(), body("city").notEmpty(), body("pincode").notEmpty(), body("fullName").notEmpty(), body("phone").notEmpty()],
  validate,
  asyncHandler(async (req, res) => {
    const { label, fullName, phone, addressLine1, addressLine2, city, state, pincode, isDefault } = req.body;

    if (isDefault) {
      await prisma.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
    }

    const address = await prisma.address.create({
      data: { userId: req.user.id, label: label || "Home", fullName, phone, addressLine1, addressLine2, city, state: state || "", pincode, isDefault: !!isDefault },
    });

    res.status(201).json({ success: true, data: { address } });
  })
);

router.delete("/addresses/:id", authenticate, asyncHandler(async (req, res) => {
  await prisma.address.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
  res.json({ success: true, message: "Address deleted." });
}));

export default router;
