const Order = require("../models/order");
const Product = require("../models/product");
const { sendOrderConfirmationEmail } = require("../services/emailService");

// CREATE ORDER
const createOrder = async (req, res) => {
  try {
    const { customerName, email, phone, address, items } = req.body;

    if (!customerName || !email || !phone || !address || !items || items.length === 0) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Calculate total and validate products
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ message: `Product ${item.productId} not found` });
      }

      const itemTotal = product.price * item.quantity;
      totalAmount += itemTotal;

      orderItems.push({
        productId: product._id,
        quantity: item.quantity,
        price: product.price,
      });
    }

    // Create order (userId is optional for guest checkout)
    const order = new Order({
      userId: req.user && req.user._id ? req.user._id : null,
      customerName,
      email,
      phone,
      address,
      totalAmount,
      items: orderItems,
      status: "pending",
    });

    await order.save();

    // Populate product details for email
    const populatedOrder = await Order.findById(order._id).populate("items.productId", "name");

    // Prepare items for email
    const emailItems = populatedOrder.items.map((item) => ({
      name: item.productId.name,
      quantity: item.quantity,
      price: item.price,
    }));

    // Send order confirmation email
    await sendOrderConfirmationEmail(email, customerName, order._id, totalAmount, emailItems);

    res.status(201).json({
      message: "Order created successfully",
      order: {
        _id: order._id,
        customerName: order.customerName,
        email: order.email,
        totalAmount: order.totalAmount,
        status: order.status,
        createdAt: order.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to create order", error: error.message });
  }
};

// GET ALL ORDERS (Admin only)
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("userId", "name email")
      .populate("items.productId", "name price imageBase64")
      .sort({ createdAt: -1 });

    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders", error: error.message });
  }
};

// GET ORDER BY ID
const getOrderById = async (req, res) => {
  try {
    const orderId = req.params.id;
    const order = await Order.findById(orderId)
      .populate("userId", "name email")
      .populate("items.productId", "name price imageBase64 description");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json(order);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch order", error: error.message });
  }
};

// UPDATE ORDER STATUS (Admin only)
const updateOrderStatus = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { status } = req.body;

    if (!status || !["pending", "shipped", "delivered"].includes(status)) {
      return res.status(400).json({ message: "Valid status is required" });
    }

    const order = await Order.findByIdAndUpdate(
      orderId,
      { status },
      { new: true }
    )
      .populate("userId", "name email")
      .populate("items.productId", "name price");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json({
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to update order status", error: error.message });
  }
};

module.exports = {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
};

