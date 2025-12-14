const express = require("express");
const {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
} = require("../controllers/orderController");
const authenticateUser = require("../middleware/authMiddleware");
const optionalAuth = require("../middleware/optionalAuthMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const router = express.Router();

// POST - Create order (public route, optional auth for logged-in users)
router.post("/", optionalAuth, createOrder);

// GET - Get all orders (Admin only)
router.get("/", authenticateUser, roleMiddleware("admin"), getAllOrders);

// GET - Get order by ID (Admin only)
router.get("/:id", authenticateUser, roleMiddleware("admin"), getOrderById);

// PUT - Update order status (Admin only)
router.put("/:id/status", authenticateUser, roleMiddleware("admin"), updateOrderStatus);

module.exports = router;

