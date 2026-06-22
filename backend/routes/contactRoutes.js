const express = require('express');
const router = express.Router();
const Contact = require('../models/Contact');
const { protect, authorize } = require('../middleware/authMiddleware');

// @desc    Get all contacts (filtered by type, searchable)
// @route   GET /api/contacts
// @access  Private (All authenticated roles)
router.get('/', protect, async (req, res, next) => {
  try {
    const filterQuery = {};

    // Filter by contact type: Customer or Supplier
    if (req.query.type) {
      filterQuery.type = req.query.type;
    }

    // Search by name, email, or phone
    if (req.query.search) {
      filterQuery.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const contacts = await Contact.find(filterQuery).sort({ name: 1 });
    res.json({ success: true, count: contacts.length, contacts });
  } catch (error) {
    next(error);
  }
});

// @desc    Get single contact
// @route   GET /api/contacts/:id
// @access  Private
router.get('/:id', protect, async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }
    res.json({ success: true, contact });
  } catch (error) {
    next(error);
  }
});

// @desc    Create contact
// @route   POST /api/contacts
// @access  Private (Admin, Sales, Purchase)
router.post('/', protect, authorize('Admin', 'Sales', 'Purchase'), async (req, res, next) => {
  try {
    const { name, type, email, phone, address } = req.body;

    if (!name || !type || !email || !phone || !address) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, type (Customer or Supplier), email, phone, and address',
      });
    }

    if (!['Customer', 'Supplier'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid contact type' });
    }

    const contact = await Contact.create({
      name,
      type,
      email,
      phone,
      address,
    });

    res.status(201).json({ success: true, contact });
  } catch (error) {
    next(error);
  }
});

// @desc    Update contact
// @route   PUT /api/contacts/:id
// @access  Private (Admin, Sales, Purchase)
router.put('/:id', protect, authorize('Admin', 'Sales', 'Purchase'), async (req, res, next) => {
  try {
    const { name, type, email, phone, address } = req.body;
    const contact = await Contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }

    if (type && !['Customer', 'Supplier'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid contact type' });
    }

    if (name !== undefined) contact.name = name;
    if (type !== undefined) contact.type = type;
    if (email !== undefined) contact.email = email;
    if (phone !== undefined) contact.phone = phone;
    if (address !== undefined) contact.address = address;

    const updatedContact = await contact.save();
    res.json({ success: true, contact: updatedContact });
  } catch (error) {
    next(error);
  }
});

// @desc    Delete contact
// @route   DELETE /api/contacts/:id
// @access  Private (Admin only)
router.delete('/:id', protect, authorize('Admin'), async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }

    await Contact.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Contact removed successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
