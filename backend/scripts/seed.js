const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

// Load environment variables
dotenv.config();

const User = require('../models/User');
const Product = require('../models/Product');
const Contact = require('../models/Contact');
const SalesOrder = require('../models/SalesOrder');
const PurchaseOrder = require('../models/PurchaseOrder');
const GRN = require('../models/GRN');
const Invoice = require('../models/Invoice');

const seedData = async () => {
  try {
    // Connect to database
    const connStr = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/erp_management';
    console.log(`Connecting to MongoDB at ${connStr} for seeding...`);
    await mongoose.connect(connStr);
    console.log('Connected to database.');

    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Product.deleteMany({});
    await Contact.deleteMany({});
    await SalesOrder.deleteMany({});
    await PurchaseOrder.deleteMany({});
    await GRN.deleteMany({});
    await Invoice.deleteMany({});
    console.log('Data cleared.');

    // Seed Users (Pre-save hook will hash passwords automatically)
    console.log('Seeding users...');
    const users = await User.create([
      { name: 'System Admin', email: 'admin@erp.com', password: 'admin123', role: 'Admin' },
      { name: 'Sales Representative', email: 'sales@erp.com', password: 'sales123', role: 'Sales' },
      { name: 'Procurement Specialist', email: 'purchase@erp.com', password: 'purchase123', role: 'Purchase' },
      { name: 'Inventory Manager', email: 'inventory@erp.com', password: 'inventory123', role: 'Inventory' },
    ]);
    console.log(`Seeded ${users.length} users successfully.`);

    // Seed Products
    console.log('Seeding products...');
    const products = await Product.create([
      { title: 'Wireless Office Mouse', SKU: 'MOU-WL-001', price: 29.99, stock: 150, reorderLevel: 20 },
      { title: 'Mechanical Keyboard Blue Switch', SKU: 'KEY-ME-002', price: 79.99, stock: 45, reorderLevel: 15 },
      { title: '27-inch 4K UHD Monitor', SKU: 'MON-27-003', price: 349.99, stock: 8, reorderLevel: 10 }, // Low Stock
      { title: 'USB-C Multiport Docking Station', SKU: 'DOC-UC-004', price: 59.99, stock: 80, reorderLevel: 12 },
      { title: 'Noise Cancelling Wireless Headphones', SKU: 'HD-NC-005', price: 199.99, stock: 3, reorderLevel: 5 }, // Low Stock
      { title: 'Ergonomic Desk Chair', SKU: 'CHR-EG-006', price: 249.99, stock: 25, reorderLevel: 5 },
    ]);
    console.log(`Seeded ${products.length} products successfully.`);

    // Seed Contacts (Customers & Suppliers)
    console.log('Seeding contacts...');
    const contacts = await Contact.create([
      // Customers
      { name: 'Acme Corporates Ltd', type: 'Customer', email: 'billing@acme.com', phone: '+1-555-0199', address: '123 Industrial Parkway, Suite A, New York, NY' },
      { name: 'Global Tech Systems', type: 'Customer', email: 'purchasing@globaltech.com', phone: '+1-555-0142', address: '456 Innovation Boulevard, San Francisco, CA' },
      { name: 'Vertex Solutions Inc', type: 'Customer', email: 'accounts@vertex.com', phone: '+1-555-0177', address: '789 Enterprise Way, Austin, TX' },
      // Suppliers
      { name: 'Logitech Wholesale Corp', type: 'Supplier', email: 'sales@logitechwholesale.com', phone: '+1-800-444-1234', address: '1000 Logitech Drive, Fremont, CA' },
      { name: 'Dell Enterprise Suppliers', type: 'Supplier', email: 'orders@dellsuppliers.com', phone: '+1-800-555-6789', address: '1 Dell Way, Round Rock, TX' },
      { name: 'Apex Logistics & Supplies', type: 'Supplier', email: 'support@apexsupplies.com', phone: '+1-888-222-3333', address: '12 Logistics Center, Chicago, IL' },
    ]);
    console.log(`Seeded ${contacts.length} contacts (Customers & Suppliers) successfully.`);

    // Extract created documents to link them in transactions
    const customerAcme = contacts.find(c => c.name === 'Acme Corporates Ltd');
    const customerGlobal = contacts.find(c => c.name === 'Global Tech Systems');
    const supplierLogitech = contacts.find(c => c.name === 'Logitech Wholesale Corp');
    const supplierDell = contacts.find(c => c.name === 'Dell Enterprise Suppliers');

    const mouseProduct = products.find(p => p.SKU === 'MOU-WL-001');
    const keyboardProduct = products.find(p => p.SKU === 'KEY-ME-002');
    const monitorProduct = products.find(p => p.SKU === 'MON-27-003');
    const headphonesProduct = products.find(p => p.SKU === 'HD-NC-005');

    // Seed Sales Orders (updates stock manually or matches quantities)
    // Note: To match stock, let's create historical completed and pending orders.
    console.log('Seeding sales orders...');
    const salesOrders = await SalesOrder.create([
      {
        customer: customerAcme._id,
        products: [
          { product: mouseProduct._id, quantity: 10, price: mouseProduct.price },
          { product: keyboardProduct._id, quantity: 5, price: keyboardProduct.price }
        ],
        status: 'Shipped',
        totalPrice: (mouseProduct.price * 10) + (keyboardProduct.price * 5),
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) // 10 days ago
      },
      {
        customer: customerGlobal._id,
        products: [
          { product: monitorProduct._id, quantity: 2, price: monitorProduct.price }
        ],
        status: 'Pending',
        totalPrice: monitorProduct.price * 2,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
      }
    ]);
    console.log(`Seeded ${salesOrders.length} sales orders.`);

    // Seed Invoices for Sales Orders
    console.log('Seeding invoices...');
    const invoice1 = await Invoice.create({
      salesOrder: salesOrders[0]._id,
      invoiceNumber: 'INV-20260611-1001',
      issueDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      status: 'Paid',
      totalPrice: salesOrders[0].totalPrice
    });

    const invoice2 = await Invoice.create({
      salesOrder: salesOrders[1]._id,
      invoiceNumber: 'INV-20260619-2004',
      issueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      dueDate: new Date(Date.now() + 13 * 24 * 60 * 60 * 1000),
      status: 'Unpaid',
      totalPrice: salesOrders[1].totalPrice
    });
    console.log(`Seeded 2 invoices.`);

    // Seed Purchase Orders
    console.log('Seeding purchase orders...');
    const purchaseOrders = await PurchaseOrder.create([
      {
        supplier: supplierLogitech._id,
        products: [
          { product: mouseProduct._id, quantity: 100, price: 15.00 },
          { product: keyboardProduct._id, quantity: 50, price: 40.00 }
        ],
        status: 'Received',
        totalPrice: (15.00 * 100) + (40.00 * 50),
        createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000) // 15 days ago
      },
      {
        supplier: supplierDell._id,
        products: [
          { product: monitorProduct._id, quantity: 15, price: 200.00 }
        ],
        status: 'Ordered',
        totalPrice: 200.00 * 15,
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // Yesterday
      }
    ]);
    console.log(`Seeded ${purchaseOrders.length} purchase orders.`);

    // Seed GRN for the first Purchase Order
    console.log('Seeding GRN...');
    const grnUser = users.find(u => u.role === 'Inventory');
    await GRN.create({
      purchaseOrder: purchaseOrders[0]._id,
      productsReceived: [
        { product: mouseProduct._id, quantityReceived: 100 },
        { product: keyboardProduct._id, quantityReceived: 50 }
      ],
      receivedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
      receivedBy: grnUser._id
    });
    console.log('Seeded 1 GRN.');

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedData();
