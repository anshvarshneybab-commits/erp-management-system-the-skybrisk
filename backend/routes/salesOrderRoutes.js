const express = require('express');
const router = express.Router();
const SalesOrder = require('../models/SalesOrder');
const Product = require('../models/Product');
const Contact = require('../models/Contact');
const { protect, authorize } = require('../middleware/authMiddleware');

// @desc    Get all sales orders
// @route   GET /api/sales-orders
// @access  Private (All roles)
router.get('/', protect, async (req, res, next) => {
  try {
    const orders = await SalesOrder.find({})
      .populate('customer', 'name email type')
      .populate('products.product', 'title SKU price')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
});

// @desc    Get single sales order
// @route   GET /api/sales-orders/:id
// @access  Private (All roles)
router.get('/:id', protect, async (req, res, next) => {
  try {
    const order = await SalesOrder.findById(req.params.id)
      .populate('customer', 'name email type address phone')
      .populate('products.product', 'title SKU price');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Sales order not found' });
    }
    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
});

// @desc    Create a sales order
// @route   POST /api/sales-orders
// @access  Private (Admin, Sales)
router.post('/', protect, authorize('Admin', 'Sales'), async (req, res, next) => {
  try {
    const { customerId, products } = req.body;

    if (!customerId || !products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide customerId and an array of products' });
    }

    // Verify customer exists and is a Customer type
    const customer = await Contact.findById(customerId);
    if (!customer || customer.type !== 'Customer') {
      return res.status(400).json({ success: false, message: 'Invalid customer selected' });
    }

    let totalPrice = 0;
    const productsToUpdate = [];

    // Validate stock and verify prices
    for (const item of products) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found for ID: ${item.productId}` });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for product '${product.title}'. Requested: ${item.quantity}, Available: ${product.stock}`,
        });
      }

      const itemPrice = item.price !== undefined ? item.price : product.price;
      totalPrice += itemPrice * item.quantity;

      productsToUpdate.push({
        product,
        quantity: item.quantity,
        price: itemPrice,
      });
    }

    // Deduct stock for all items
    for (const update of productsToUpdate) {
      update.product.stock -= update.quantity;
      await update.product.save();
    }

    // Create the sales order
    const salesOrderItems = productsToUpdate.map((u) => ({
      product: u.product._id,
      quantity: u.quantity,
      price: u.price,
    }));

    const salesOrder = await SalesOrder.create({
      customer: customerId,
      products: salesOrderItems,
      totalPrice,
      status: 'Pending',
    });

    const populatedOrder = await SalesOrder.findById(salesOrder._id)
      .populate('customer', 'name email type')
      .populate('products.product', 'title SKU price');

    res.status(201).json({ success: true, order: populatedOrder });
  } catch (error) {
    next(error);
  }
});

// @desc    Update sales order status
// @route   PUT /api/sales-orders/:id/status
// @access  Private (Admin, Sales)
router.put('/:id/status', protect, authorize('Admin', 'Sales'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Pending', 'Shipped', 'Cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const order = await SalesOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Sales order not found' });
    }

    // If order was already cancelled or shipped, we shouldn't modify it or double count stock changes
    if (order.status === status) {
      return res.status(400).json({ success: false, message: `Sales order is already in '${status}' status` });
    }

    // Handle stock reversion if order is changing to Cancelled
    if (status === 'Cancelled' && order.status !== 'Cancelled') {
      for (const item of order.products) {
        const product = await Product.findById(item.product);
        if (product) {
          product.stock += item.quantity;
          await product.save();
        }
      }
    }

    // Handle stock re-deduction if moving back from Cancelled to Pending/Shipped
    if (order.status === 'Cancelled' && status !== 'Cancelled') {
      // Check stock availability first
      for (const item of order.products) {
        const product = await Product.findById(item.product);
        if (!product || product.stock < item.quantity) {
          return res.status(400).json({
            success: false,
            message: `Cannot change status. Product '${product ? product.title : 'Unknown'}' does not have enough stock.`,
          });
        }
      }
      // Deduct stock
      for (const item of order.products) {
        const product = await Product.findById(item.product);
        if (product) {
          product.stock -= item.quantity;
          await product.save();
        }
      }
    }

    order.status = status;
    await order.save();

    const populatedOrder = await SalesOrder.findById(order._id)
      .populate('customer', 'name email type')
      .populate('products.product', 'title SKU price');

    res.json({ success: true, order: populatedOrder });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
