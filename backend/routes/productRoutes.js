const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { protect, authorize } = require('../middleware/authMiddleware');

// @desc    Get all products (paginated, searchable, low stock filters)
// @route   GET /api/products
// @access  Private (All authenticated roles)
router.get('/', protect, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const searchQuery = {};

    // Search filter
    if (req.query.search) {
      searchQuery.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { SKU: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    // Low stock filter
    if (req.query.lowStock === 'true') {
      searchQuery.$expr = { $lte: ['$stock', '$reorderLevel'] };
    }

    const total = await Product.countDocuments(searchQuery);
    const products = await Product.find(searchQuery)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      success: true,
      count: products.length,
      page,
      pages: Math.ceil(total / limit),
      total,
      products,
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Private
router.get('/:id', protect, async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
});

// @desc    Create product
// @route   POST /api/products
// @access  Private (Admin, Inventory)
router.post('/', protect, authorize('Admin', 'Inventory'), async (req, res, next) => {
  try {
    const { title, SKU, price, stock, reorderLevel } = req.body;

    if (!title || !SKU || price === undefined || stock === undefined || reorderLevel === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide title, SKU, price, stock, and reorderLevel' });
    }

    const skuExists = await Product.findOne({ SKU: SKU.toUpperCase() });
    if (skuExists) {
      return res.status(400).json({ success: false, message: 'Product with this SKU already exists' });
    }

    const product = await Product.create({
      title,
      SKU: SKU.toUpperCase(),
      price,
      stock,
      reorderLevel,
    });

    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
});

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Admin, Inventory)
router.put('/:id', protect, authorize('Admin', 'Inventory'), async (req, res, next) => {
  try {
    const { title, SKU, price, stock, reorderLevel } = req.body;
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (SKU && SKU.toUpperCase() !== product.SKU) {
      const skuExists = await Product.findOne({ SKU: SKU.toUpperCase() });
      if (skuExists) {
        return res.status(400).json({ success: false, message: 'Product with this SKU already exists' });
      }
      product.SKU = SKU.toUpperCase();
    }

    if (title !== undefined) product.title = title;
    if (price !== undefined) product.price = price;
    if (stock !== undefined) product.stock = stock;
    if (reorderLevel !== undefined) product.reorderLevel = reorderLevel;

    const updatedProduct = await product.save();
    res.json({ success: true, product: updatedProduct });
  } catch (error) {
    next(error);
  }
});

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (Admin only)
router.delete('/:id', protect, authorize('Admin'), async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Product removed successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
