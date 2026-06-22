const express = require('express');
const router = express.Router();
const PurchaseOrder = require('../models/PurchaseOrder');
const Product = require('../models/Product');
const Contact = require('../models/Contact');
const { protect, authorize } = require('../middleware/authMiddleware');

// @desc    Get all purchase orders
// @route   GET /api/purchase-orders
// @access  Private (All roles)
router.get('/', protect, async (req, res, next) => {
  try {
    const orders = await PurchaseOrder.find({})
      .populate('supplier', 'name email type')
      .populate('products.product', 'title SKU price')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
});

// @desc    Get single purchase order
// @route   GET /api/purchase-orders/:id
// @access  Private (All roles)
router.get('/:id', protect, async (req, res, next) => {
  try {
    const order = await PurchaseOrder.findById(req.params.id)
      .populate('supplier', 'name email type address phone')
      .populate('products.product', 'title SKU price');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Purchase order not found' });
    }
    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
});

// @desc    Create purchase order
// @route   POST /api/purchase-orders
// @access  Private (Admin, Purchase)
router.post('/', protect, authorize('Admin', 'Purchase'), async (req, res, next) => {
  try {
    const { supplierId, products } = req.body;

    if (!supplierId || !products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide supplierId and an array of products' });
    }

    // Verify supplier exists and is a Supplier type
    const supplier = await Contact.findById(supplierId);
    if (!supplier || supplier.type !== 'Supplier') {
      return res.status(400).json({ success: false, message: 'Invalid supplier selected' });
    }

    let totalPrice = 0;
    const poProducts = [];

    // Verify products and calculate total
    for (const item of products) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found for ID: ${item.productId}` });
      }

      const itemPrice = item.price !== undefined ? item.price : product.price;
      totalPrice += itemPrice * item.quantity;

      poProducts.push({
        product: product._id,
        quantity: item.quantity,
        price: itemPrice,
      });
    }

    // Create the purchase order
    const purchaseOrder = await PurchaseOrder.create({
      supplier: supplierId,
      products: poProducts,
      totalPrice,
      status: 'Pending',
    });

    const populatedOrder = await PurchaseOrder.findById(purchaseOrder._id)
      .populate('supplier', 'name email type')
      .populate('products.product', 'title SKU price');

    res.status(201).json({ success: true, order: populatedOrder });
  } catch (error) {
    next(error);
  }
});

// @desc    Update purchase order status
// @route   PUT /api/purchase-orders/:id/status
// @access  Private (Admin, Purchase)
router.put('/:id/status', protect, authorize('Admin', 'Purchase'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Pending', 'Ordered', 'Received', 'Cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const order = await PurchaseOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Purchase order not found' });
    }

    // Standard guard: cannot change status if already Received or Cancelled
    if (order.status === 'Received' || order.status === 'Cancelled') {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from final state '${order.status}'`,
      });
    }

    order.status = status;
    await order.save();

    const populatedOrder = await PurchaseOrder.findById(order._id)
      .populate('supplier', 'name email type')
      .populate('products.product', 'title SKU price');

    res.json({ success: true, order: populatedOrder });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
