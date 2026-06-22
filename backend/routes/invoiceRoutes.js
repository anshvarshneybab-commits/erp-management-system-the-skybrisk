const express = require('express');
const router = express.Router();
const Invoice = require('../models/Invoice');
const SalesOrder = require('../models/SalesOrder');
const { protect, authorize } = require('../middleware/authMiddleware');

// @desc    Get all invoices
// @route   GET /api/invoices
// @access  Private (All roles)
router.get('/', protect, async (req, res, next) => {
  try {
    const invoices = await Invoice.find({})
      .populate({
        path: 'salesOrder',
        populate: { path: 'customer', select: 'name email phone address' },
      })
      .sort({ createdAt: -1 });
    res.json({ success: true, count: invoices.length, invoices });
  } catch (error) {
    next(error);
  }
});

// @desc    Get single invoice
// @route   GET /api/invoices/:id
// @access  Private (All roles)
router.get('/:id', protect, async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate({
        path: 'salesOrder',
        populate: [
          { path: 'customer', select: 'name email phone address' },
          { path: 'products.product', select: 'title SKU price' },
        ],
      });
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }
    res.json({ success: true, invoice });
  } catch (error) {
    next(error);
  }
});

// @desc    Generate invoice for a Sales Order
// @route   POST /api/invoices
// @access  Private (Admin, Sales)
router.post('/', protect, authorize('Admin', 'Sales'), async (req, res, next) => {
  try {
    const { salesOrderId, dueDate } = req.body;

    if (!salesOrderId) {
      return res.status(400).json({ success: false, message: 'Please provide salesOrderId' });
    }

    // Verify Sales Order exists
    const salesOrder = await SalesOrder.findById(salesOrderId);
    if (!salesOrder) {
      return res.status(404).json({ success: false, message: 'Sales Order not found' });
    }

    if (salesOrder.status === 'Cancelled') {
      return res.status(400).json({ success: false, message: 'Cannot generate invoice for a Cancelled Sales Order' });
    }

    // Check if invoice already exists for this sales order
    const invoiceExists = await Invoice.findOne({ salesOrder: salesOrderId });
    if (invoiceExists) {
      return res.status(400).json({
        success: false,
        message: 'An invoice has already been generated for this Sales Order',
        invoice: invoiceExists,
      });
    }

    // Generate custom Invoice number
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const invoiceNumber = `INV-${dateStr}-${randomSuffix}`;

    // Set Due Date: default to 15 days if not provided
    const calculatedDueDate = dueDate ? new Date(dueDate) : new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);

    const invoice = await Invoice.create({
      salesOrder: salesOrderId,
      invoiceNumber,
      issueDate: new Date(),
      dueDate: calculatedDueDate,
      status: 'Unpaid',
      totalPrice: salesOrder.totalPrice,
    });

    const populatedInvoice = await Invoice.findById(invoice._id)
      .populate({
        path: 'salesOrder',
        populate: { path: 'customer', select: 'name email phone address' },
      });

    res.status(201).json({ success: true, invoice: populatedInvoice });
  } catch (error) {
    next(error);
  }
});

// @desc    Update invoice status (Paid/Unpaid)
// @route   PUT /api/invoices/:id/status
// @access  Private (Admin, Sales)
router.put('/:id/status', protect, authorize('Admin', 'Sales'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Paid', 'Unpaid'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    invoice.status = status;
    await invoice.save();

    res.json({ success: true, message: `Invoice status updated to ${status}`, invoice });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
