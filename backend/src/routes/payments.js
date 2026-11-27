import express from "express";
import Razorpay from "razorpay";
import crypto from "crypto";
import { prisma } from "../utils/prisma.js";
import { authenticate } from "../middleware/auth.js";
import { asyncHandler, createError } from "../middleware/errorHandler.js";
import { io } from "../server.js";

const router = express.Router();

function getRazorpay() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw createError("Payment gateway not configured. Please set RAZORPAY credentials.", 503);
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

// ── POST /api/payments/create-order ─────────────────────────────────────────
router.post("/create-order", authenticate, asyncHandler(async (req, res) => {
  const { amount, currency = "INR", orderId } = req.body;

  if (!amount || amount <= 0) throw createError("Invalid amount.", 400);

  const razorpay = getRazorpay();
  const razorpayOrder = await razorpay.orders.create({
    amount: Math.round(amount * 100), // paise
    currency,
    receipt: orderId || `ff_${Date.now()}`,
    notes: { fitfuelOrderId: orderId || "" },
  });

  if (orderId) {
    await prisma.payment.updateMany({
      where: { orderId },
      data: { razorpayOrderId: razorpayOrder.id },
    });
  }

  res.json({
    success: true,
    data: {
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    },
  });
}));

// ── POST /api/payments/verify ─────────────────────────────────────────────────
router.post("/verify", authenticate, asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw createError("Missing payment verification fields.", 400);
  }

  // Verify signature
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expectedSignature !== razorpay_signature) {
    // Mark payment failed
    if (orderId) {
      await prisma.payment.updateMany({ where: { orderId }, data: { status: "FAILED" } });
      await prisma.order.update({ where: { id: orderId }, data: { paymentStatus: "FAILED" } });
    }
    throw createError("Payment verification failed. Invalid signature.", 400);
  }

  // Update payment & order
  if (orderId) {
    await prisma.$transaction([
      prisma.payment.updateMany({
        where: { orderId },
        data: { razorpayOrderId: razorpay_order_id, razorpayPaymentId: razorpay_payment_id, razorpaySignature: razorpay_signature, status: "PAID" },
      }),
      prisma.order.update({
        where: { id: orderId },
        data: { paymentStatus: "PAID", status: "CONFIRMED" },
      }),
    ]);

    // Notify admin
    io.to("admin-room").emit("payment-verified", { orderId, razorpayPaymentId: razorpay_payment_id });
  }

  res.json({ success: true, message: "Payment verified successfully.", data: { razorpayPaymentId: razorpay_payment_id } });
}));

// ── POST /api/payments/webhook ────────────────────────────────────────────────
router.post("/webhook", asyncHandler(async (req, res) => {
  const signature = req.headers["x-razorpay-signature"];
  if (!signature || !process.env.RAZORPAY_WEBHOOK_SECRET) {
    return res.status(400).json({ success: false, message: "Webhook not configured." });
  }

  const body = req.body; // raw buffer
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(body)
    .digest("hex");

  if (expectedSignature !== signature) {
    return res.status(400).json({ success: false, message: "Invalid webhook signature." });
  }

  const event = JSON.parse(body.toString());
  const paymentEntity = event?.payload?.payment?.entity;

  if (!paymentEntity) return res.json({ success: true });

  const { order_id, id: paymentId, status } = paymentEntity;

  if (event.event === "payment.captured") {
    const existing = await prisma.payment.findFirst({ where: { razorpayPaymentId: paymentId } });
    if (!existing) {
      await prisma.payment.updateMany({
        where: { razorpayOrderId: order_id },
        data: { razorpayPaymentId: paymentId, status: "PAID", webhookVerified: true },
      });
      const payment = await prisma.payment.findFirst({ where: { razorpayOrderId: order_id } });
      if (payment) {
        await prisma.order.update({ where: { id: payment.orderId }, data: { paymentStatus: "PAID", status: "CONFIRMED" } });
      }
    }
  } else if (event.event === "payment.failed") {
    await prisma.payment.updateMany({
      where: { razorpayOrderId: order_id },
      data: { status: "FAILED", failureReason: paymentEntity.error_description || "Payment failed" },
    });
    const payment = await prisma.payment.findFirst({ where: { razorpayOrderId: order_id } });
    if (payment) {
      await prisma.order.update({ where: { id: payment.orderId }, data: { paymentStatus: "FAILED" } });
    }
  }

  res.json({ success: true });
}));

// ── GET /api/payments/razorpay-key ────────────────────────────────────────────
router.get("/razorpay-key", authenticate, (req, res) => {
  res.json({ success: true, data: { keyId: process.env.RAZORPAY_KEY_ID || null } });
});

export default router;
