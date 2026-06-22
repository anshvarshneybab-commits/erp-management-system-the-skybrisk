const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Product = require('../models/Product');
const Contact = require('../models/Contact');
const SalesOrder = require('../models/SalesOrder');
const PurchaseOrder = require('../models/PurchaseOrder');
const GRN = require('../models/GRN');
const Invoice = require('../models/Invoice');

// Configure test DB URI before connection
const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/erp_management_test';

let adminToken;
let salesToken;
let inventoryToken;
let purchaseToken;
let testProduct;
let testCustomer;
let testSupplier;

beforeAll(async () => {
  // Connect to test database
  await mongoose.connect(TEST_MONGO_URI);

  // Clear data
  await User.deleteMany({});
  await Product.deleteMany({});
  await Contact.deleteMany({});
  await SalesOrder.deleteMany({});
  await PurchaseOrder.deleteMany({});
  await GRN.deleteMany({});
  await Invoice.deleteMany({});

  // Seed test users
  const admin = await User.create({ name: 'Admin User', email: 'admin_t@erp.com', password: 'password123', role: 'Admin' });
  const sales = await User.create({ name: 'Sales User', email: 'sales_t@erp.com', password: 'password123', role: 'Sales' });
  const inv = await User.create({ name: 'Inventory User', email: 'inv_t@erp.com', password: 'password123', role: 'Inventory' });
  const purch = await User.create({ name: 'Purchase User', email: 'purch_t@erp.com', password: 'password123', role: 'Purchase' });

  // Authenticate and retrieve tokens
  const resAdmin = await request(app).post('/api/auth/login').send({ email: 'admin_t@erp.com', password: 'password123' });
  adminToken = resAdmin.body.token;

  const resSales = await request(app).post('/api/auth/login').send({ email: 'sales_t@erp.com', password: 'password123' });
  salesToken = resSales.body.token;

  const resInv = await request(app).post('/api/auth/login').send({ email: 'inv_t@erp.com', password: 'password123' });
  inventoryToken = resInv.body.token;

  const resPurch = await request(app).post('/api/auth/login').send({ email: 'purch_t@erp.com', password: 'password123' });
  purchaseToken = resPurch.body.token;
});

afterAll(async () => {
  // Clear and close mongoose connection
  await User.deleteMany({});
  await Product.deleteMany({});
  await Contact.deleteMany({});
  await SalesOrder.deleteMany({});
  await PurchaseOrder.deleteMany({});
  await GRN.deleteMany({});
  await Invoice.deleteMany({});
  await mongoose.connection.close();
});

describe('ERP Backend Endpoints Testing', () => {
  // 1. AUTH TESTING
  describe('Auth Endpoints', () => {
    it('should register a new user successfully', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Jane Doe',
          email: 'jane@erp.com',
          password: 'password123',
          role: 'Sales',
        });
      expect(res.statusCode).toEqual(201);
      expect(res.body.success).toBe(true);
      expect(res.body.email).toEqual('jane@erp.com');
      expect(res.body.token).toBeDefined();
    });

    it('should fail to login with wrong credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin_t@erp.com',
          password: 'wrongpassword',
        });
      expect(res.statusCode).toEqual(401);
      expect(res.body.success).toBe(false);
    });

    it('should permit Admin role to fetch all users list', async () => {
      const res = await request(app)
        .get('/api/auth/users')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.users.length).toBeGreaterThan(0);
    });

    it('should block non-Admin role from fetching users list', async () => {
      const res = await request(app)
        .get('/api/auth/users')
        .set('Authorization', `Bearer ${salesToken}`);
      expect(res.statusCode).toEqual(403);
      expect(res.body.success).toBe(false);
    });
  });

  // 2. PRODUCT CRUD TESTING
  describe('Product CRUD Endpoints', () => {
    it('should allow Inventory to create a new product', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${inventoryToken}`)
        .send({
          title: 'Test Laptop M1',
          SKU: 'LAP-M1-100',
          price: 999.99,
          stock: 20,
          reorderLevel: 5,
        });
      expect(res.statusCode).toEqual(201);
      expect(res.body.success).toBe(true);
      expect(res.body.product.title).toEqual('Test Laptop M1');
      testProduct = res.body.product;
    });

    it('should block Sales role from creating products', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${salesToken}`)
        .send({
          title: 'Unauthorized Keyboard',
          SKU: 'KEY-UN-999',
          price: 49.99,
          stock: 10,
          reorderLevel: 2,
        });
      expect(res.statusCode).toEqual(403);
    });

    it('should list products and support search', async () => {
      const res = await request(app)
        .get('/api/products?search=Laptop')
        .set('Authorization', `Bearer ${salesToken}`);
      expect(res.statusCode).toEqual(200);
      expect(res.body.products.length).toBeGreaterThan(0);
      expect(res.body.products[0].SKU).toEqual('LAP-M1-100');
    });
  });

  // 3. CONTACT TESTING
  describe('Contact Management', () => {
    it('should create a Customer contact', async () => {
      const res = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${salesToken}`)
        .send({
          name: 'Acme Test Corp',
          type: 'Customer',
          email: 'acme_test@gmail.com',
          phone: '+12345678',
          address: '456 Test Drive, Suite B',
        });
      expect(res.statusCode).toEqual(201);
      expect(res.body.contact.type).toEqual('Customer');
      testCustomer = res.body.contact;
    });

    it('should create a Supplier contact', async () => {
      const res = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${purchaseToken}`)
        .send({
          name: 'Logitech Test Supplies',
          type: 'Supplier',
          email: 'logi_test@supply.com',
          phone: '+98765432',
          address: '12 Logistics Lane',
        });
      expect(res.statusCode).toEqual(201);
      expect(res.body.contact.type).toEqual('Supplier');
      testSupplier = res.body.contact;
    });
  });

  // 4. TRANSACTION FLOW (SALES ORDER, PO, GRN)
  describe('ERP Workflows & Inventory Deductions', () => {
    let salesOrderId;
    let purchaseOrderId;

    it('should fail sales order creation if stock is insufficient', async () => {
      const res = await request(app)
        .post('/api/sales-orders')
        .set('Authorization', `Bearer ${salesToken}`)
        .send({
          customerId: testCustomer._id,
          products: [{ productId: testProduct._id, quantity: 50, price: 900.0 }],
        });
      expect(res.statusCode).toEqual(400);
      expect(res.body.message).toContain('Insufficient stock');
    });

    it('should create sales order and deduct stock', async () => {
      const res = await request(app)
        .post('/api/sales-orders')
        .set('Authorization', `Bearer ${salesToken}`)
        .send({
          customerId: testCustomer._id,
          products: [{ productId: testProduct._id, quantity: 5, price: 999.99 }],
        });
      expect(res.statusCode).toEqual(201);
      expect(res.body.order.status).toEqual('Pending');
      salesOrderId = res.body.order._id;

      // Confirm stock was decremented from 20 to 15
      const product = await Product.findById(testProduct._id);
      expect(product.stock).toEqual(15);
    });

    it('should generate an invoice from the Sales Order', async () => {
      const res = await request(app)
        .post('/api/invoices')
        .set('Authorization', `Bearer ${salesToken}`)
        .send({ salesOrderId });
      expect(res.statusCode).toEqual(201);
      expect(res.body.invoice.status).toEqual('Unpaid');
      expect(res.body.invoice.totalPrice).toBeCloseTo(4999.95);
    });

    it('should place a purchase order', async () => {
      const res = await request(app)
        .post('/api/purchase-orders')
        .set('Authorization', `Bearer ${purchaseToken}`)
        .send({
          supplierId: testSupplier._id,
          products: [{ productId: testProduct._id, quantity: 30, price: 800.00 }],
        });
      expect(res.statusCode).toEqual(201);
      purchaseOrderId = res.body.order._id;

      // Purchase Order creation should NOT increment stock directly
      const product = await Product.findById(testProduct._id);
      expect(product.stock).toEqual(15);
    });

    it('should increment stock on goods receipt (GRN)', async () => {
      const res = await request(app)
        .post('/api/grn')
        .set('Authorization', `Bearer ${inventoryToken}`)
        .send({
          purchaseOrderId,
          productsReceived: [{ productId: testProduct._id, quantityReceived: 30 }],
        });
      expect(res.statusCode).toEqual(201);
      expect(res.body.grn.purchaseOrder._id).toEqual(purchaseOrderId.toString());

      // Product stock should increase: 15 + 30 = 45
      const product = await Product.findById(testProduct._id);
      expect(product.stock).toEqual(45);

      // Confirm Purchase Order status is now Received
      const po = await PurchaseOrder.findById(purchaseOrderId);
      expect(po.status).toEqual('Received');
    });
  });
});
