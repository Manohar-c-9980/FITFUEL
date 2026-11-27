import express from "express";
import { body } from "express-validator";
import { prisma } from "../utils/prisma.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../middleware/errorHandler.js";

const router = express.Router();

// GET /api/categories
router.get("/", asyncHandler(async (req, res) => {
  const categories = await prisma.foodCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { foods: { where: { isAvailable: true } } } } },
  });
  res.json({ success: true, data: { categories } });
}));

// POST /api/categories (admin)
router.post(
  "/",
  authenticate,
  requireAdmin,
  [body("name").trim().notEmpty(), body("slug").trim().notEmpty()],
  validate,
  asyncHandler(async (req, res) => {
    const { name, slug, description, sortOrder } = req.body;
    const category = await prisma.foodCategory.create({ data: { name, slug, description, sortOrder: sortOrder || 0 } });
    res.status(201).json({ success: true, data: { category } });
  })
);

// PUT /api/categories/:id (admin)
router.put("/:id", authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const category = await prisma.foodCategory.update({ where: { id: req.params.id }, data: req.body });
  res.json({ success: true, data: { category } });
}));

export default router;
