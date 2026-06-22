const express = require('express');
const router = express.Router();
const GRN = require('../models/GRN');
const PurchaseOrder = require('../models/PurchaseOrder');
const Product = require('../models/Product');
const { protect, authorize } = require('../middleware/authMiddleware');

// @desc    Get all Goods Receipt Notes
// @route   GET /api/grn
// @access  Private (All roles)
router.get('/', protect, async (req, res, next) => {
  try {
    const grns = await GRN.find({})
      .populate({
        path: 'purchaseOrder',
        populate: { path: 'supplier', select: 'name' },
      })
      .populate('productsReceived.product', 'title SKU')
      .populate('receivedBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: grns.length, grns });
  } catch (error) {
    next(error);
  }
});

// @desc    Create a Goods Receipt Note (GRN)
// @route   POST /api/grn
// @access  Private (Admin, Inventory)
router.post('/', protect, authorize('Admin', 'Inventory'), async (req, res, next) => {
  try {
    const { purchaseOrderId, productsReceived } = req.body;

    if (!purchaseOrderId || !productsReceived || !Array.isArray(productsReceived) || productsReceived.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide purchaseOrderId and an array of productsReceived' });
    }

    // Verify Purchase Order exists
    const po = await PurchaseOrder.findById(purchaseOrderId);
    if (!po) {
      return res.status(404).json({ success: false, message: 'Purchase Order not found' });
    }

    if (po.status === 'Received') {
      return res.status(400).json({ success: false, message: 'Purchase Order has already been fully received' });
    }

    if (po.status === 'Cancelled') {
      return res.status(400).json({ success: false, message: 'Cannot receive items for a Cancelled Purchase Order' });
    }

    // Verify products and increment stock
    const grnProducts = [];
    for (const item of productsReceived) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found for ID: ${item.productId}` });
      }

      // Check if product is indeed part of the Purchase Order
      const isProductInPo = po.products.some(
        (poItem) => poItem.product.toString() === item.productId.toString()
      );

      if (!isProductInPo) {
        return res.status(400).json({
          success: false,
          message: `Product '${product.title}' (SKU: ${product.SKU}) is not part of this Purchase Order`,
        });
      }

      // Increment stock
      product.stock += item.quantityReceived;
      await product.save();

      grnProducts.push({
        product: product._id,
        quantityReceived: item.quantityReceived,
      });
    }

    // Create GRN
    const grn = await GRN.create({
      purchaseOrder: purchaseOrderId,
      productsReceived: grnProducts,
      receivedBy: req.user._id,
    });

    // Update Purchase Order status to Received
    po.status = 'Received';
    await po.save();

    const populatedGrn = await GRN.findById(grn._id)
      .populate({
        path: 'purchaseOrder',
        populate: { path: 'supplier', select: 'name' },
      })
      .populate('productsReceived.product', 'title SKU')
      .populate('receivedBy', 'name email');

    res.status(201).json({ success: true, grn: populatedGrn });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
