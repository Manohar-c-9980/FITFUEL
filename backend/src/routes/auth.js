import express from "express";
import { body } from "express-validator";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../utils/prisma.js";
import { validate } from "../middleware/validate.js";
import { authenticate } from "../middleware/auth.js";
import { asyncHandler, createError } from "../middleware/errorHandler.js";
import { authLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// ── POST /api/auth/register ───────────────────────────────────────────────────
router.post(
  "/register",
  authLimiter,
  [
    body("name").trim().notEmpty().withMessage("Name is required").isLength({ min: 2, max: 100 }),
    body("email").isEmail().normalizeEmail().withMessage("Valid email required"),
    body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage("Password must contain uppercase, lowercase and a number"),
    body("phone").optional({ values: "falsy" }).isMobilePhone("any").withMessage("Invalid phone number"),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { name, email, password, phone } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw createError("Email already registered. Please login.", 409);

    const hashed = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, password: hashed, phone: phone || null, role: "CUSTOMER" },
      select: { id: true, name: true, email: true, role: true, phone: true, createdAt: true },
    });

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });

    res.status(201).json({ success: true, message: "Account created successfully.", data: { token, user } });
  })
);

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post(
  "/login",
  authLimiter,
  [
    body("email").isEmail().normalizeEmail().withMessage("Valid email required"),
    body("password").notEmpty().withMessage("Password required"),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw createError("Invalid email or password.", 401);
    if (!user.isActive) throw createError("Account disabled. Contact support.", 403);

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw createError("Invalid email or password.", 401);

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });

    res.json({
      success: true,
      message: "Login successful.",
      data: {
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone },
      },
    });
  })
);

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true, name: true, email: true, role: true, phone: true,
        avatarUrl: true, createdAt: true,
        addresses: { where: { isDefault: true }, take: 1 },
      },
    });
    res.json({ success: true, data: { user } });
  })
);

// ── PUT /api/auth/profile ─────────────────────────────────────────────────────
router.put(
  "/profile",
  authenticate,
  [
    body("name").optional().trim().isLength({ min: 2, max: 100 }),
    body("phone").optional().isMobilePhone("any"),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { name, phone } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { ...(name && { name }), ...(phone !== undefined && { phone }) },
      select: { id: true, name: true, email: true, role: true, phone: true },
    });
    res.json({ success: true, message: "Profile updated.", data: { user } });
  })
);

// ── PUT /api/auth/change-password ─────────────────────────────────────────────
router.put(
  "/change-password",
  authenticate,
  [
    body("currentPassword").notEmpty(),
    body("newPassword").isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const valid = await bcrypt.compare(currentPassword, user.password);
    if (!valid) throw createError("Current password is incorrect.", 401);
    const hashed = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: req.user.id }, data: { password: hashed } });
    res.json({ success: true, message: "Password changed successfully." });
  })
);

// ── POST /api/auth/logout ──────────────────────────────────────────────────────
router.post("/logout", authenticate, (req, res) => {
  // JWT is stateless; logout is handled on client by discarding the token.
  res.json({ success: true, message: "Logged out successfully." });
});

export default router;
