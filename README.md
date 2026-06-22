# 🏭 ERP Management System

> A full-stack **Enterprise Resource Planning (ERP)** web application built during my internship — designed to streamline business operations including inventory, sales, procurement, and invoicing in a single unified platform.

---

## 📋 Table of Contents

- [Project Overview](#-project-overview)
- [Tech Stack](#-tech-stack)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [API Endpoints](#-api-endpoints)
- [Role-Based Access Control](#-role-based-access-control)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Running Tests](#-running-tests)
- [What I Learned](#-what-i-learned)

---

## 🎯 Project Overview

This ERP system was developed as an internship project to replace manual, fragmented business workflows with a centralized digital platform. It supports multiple departments — Sales, Purchase, Inventory, and Administration — each with their own tailored access and workflows.

**Core Business Flows Covered:**
- 📦 Product catalogue & inventory management
- 👥 Contacts (customers & suppliers) registry
- 🛒 Sales Order lifecycle management
- 📥 Purchase Order & Goods Receipt Note (GRN) workflow
- 🧾 Invoice generation & payment tracking
- 🔐 Role-based multi-user authentication system

---

## 🛠 Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| **React 19** | UI component library |
| **Vite** | Lightning-fast build tool & dev server |
| **React Router v7** | Client-side SPA routing |
| **Material UI (MUI v9)** | Component design system |
| **Recharts** | Dashboard analytics charts |
| **Axios** | HTTP client for REST API calls |
| **jsPDF** | Invoice PDF generation |
| **React Toastify** | User notifications & alerts |
| **Jest** | Frontend unit testing |

### Backend
| Technology | Purpose |
|---|---|
| **Node.js + Express.js** | REST API server |
| **MongoDB + Mongoose** | NoSQL database & ODM |
| **JSON Web Tokens (JWT)** | Stateless authentication |
| **bcryptjs** | Password hashing & security |
| **Joi** | Request body validation |
| **Morgan** | HTTP request logging |
| **Supertest + Jest** | Backend API testing |

---

## ✨ Key Features

### 🔐 Authentication & Security
- JWT-based stateless authentication
- Passwords hashed with bcrypt (salt rounds: 10)
- Protected routes — both on frontend and backend middleware
- Role-based access control with 4 distinct user roles

### 📊 Dashboard
- Real-time business KPI overview
- Interactive charts powered by Recharts
- Summary cards for Sales, Purchases, Products & Invoices

### 📦 Product Management
- Add, edit, and delete products
- Track stock levels and pricing
- Searchable & filterable product catalogue

### 👥 Contacts Management
- Unified registry for Customers and Suppliers
- Full CRUD operations
- Linked to Sales and Purchase Orders

### 🛒 Sales Orders
- Create and manage Sales Orders with line items
- Status workflow: `Pending → Confirmed → Delivered`
- Linked to Contacts and Invoices

### 📥 Purchase Orders & GRN
- Create Purchase Orders sent to suppliers
- Goods Receipt Note (GRN) to confirm delivery
- Inventory auto-update on GRN completion

### 🧾 Invoices
- Generate invoices linked to confirmed Sales Orders
- **Export as PDF** using jsPDF
- Track payment status: `Paid / Unpaid`

### 👤 Admin User Management
- Admin can create, view, and manage all system users
- Assign roles: `Admin`, `Sales`, `Purchase`, `Inventory`

---

## 🏗 System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                        CLIENT                           │
│              React SPA (Vite + MUI)                     │
│   Dashboard │ Products │ Orders │ GRN │ Invoices        │
└───────────────────────┬─────────────────────────────────┘
                        │ HTTP / REST (Axios)
                        │ JWT in Authorization Header
┌───────────────────────▼─────────────────────────────────┐
│                     BACKEND                             │
│              Express.js REST API                        │
│  ┌──────────┐ ┌─────────┐ ┌──────────┐ ┌───────────┐  │
│  │  Auth    │ │Products │ │  Orders  │ │ Invoices  │  │
│  │ Routes   │ │ Routes  │ │  Routes  │ │  Routes   │  │
│  └──────────┘ └─────────┘ └──────────┘ └───────────┘  │
│              JWT Middleware + Joi Validation             │
└───────────────────────┬─────────────────────────────────┘
                        │ Mongoose ODM
┌───────────────────────▼─────────────────────────────────┐
│                    MongoDB Atlas                         │
│   Users │ Products │ Contacts │ Orders │ GRN │ Invoices │
└─────────────────────────────────────────────────────────┘
```

---

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| `POST` | `/api/auth/register` | Register new user | Admin |
| `POST` | `/api/auth/login` | Login & get JWT token | Public |
| `GET` | `/api/auth/profile` | Get logged-in user profile | Protected |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/products` | Get all products |
| `POST` | `/api/products` | Create a product |
| `PUT` | `/api/products/:id` | Update a product |
| `DELETE` | `/api/products/:id` | Delete a product |

### Sales Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/sales-orders` | Get all sales orders |
| `POST` | `/api/sales-orders` | Create new sales order |
| `PUT` | `/api/sales-orders/:id` | Update order status |
| `DELETE` | `/api/sales-orders/:id` | Delete order |

### Purchase Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/purchase-orders` | Get all purchase orders |
| `POST` | `/api/purchase-orders` | Create purchase order |
| `PUT` | `/api/purchase-orders/:id` | Update purchase order |

### GRN (Goods Receipt Notes)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/grn` | Get all GRNs |
| `POST` | `/api/grn` | Create GRN for a purchase order |

### Invoices
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/invoices` | Get all invoices |
| `POST` | `/api/invoices` | Generate invoice from sales order |
| `PUT` | `/api/invoices/:id` | Update payment status |

---

## 🔑 Role-Based Access Control

| Module | Admin | Sales | Purchase | Inventory |
|--------|:-----:|:-----:|:--------:|:---------:|
| Dashboard | ✅ | ✅ | ✅ | ✅ |
| Products | ✅ | ✅ | ✅ | ✅ |
| Contacts | ✅ | ✅ | ✅ | ❌ |
| Sales Orders | ✅ | ✅ | ❌ | ❌ |
| Purchase Orders | ✅ | ❌ | ✅ | ❌ |
| GRN | ✅ | ❌ | ❌ | ✅ |
| Invoices | ✅ | ✅ | ❌ | ❌ |
| User Management | ✅ | ❌ | ❌ | ❌ |

---

## 📁 Project Structure

```
Inten/
├── frontend/                    # React + Vite SPA
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   │   ├── Layout.jsx       # App shell with sidebar nav
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # Global auth state (React Context)
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx    # KPI overview with charts
│   │   │   ├── Products.jsx     # Product CRUD
│   │   │   ├── Contacts.jsx     # Customer/Supplier registry
│   │   │   ├── SalesOrders.jsx  # Sales order management
│   │   │   ├── PurchaseOrders.jsx
│   │   │   ├── GRN.jsx          # Goods receipt notes
│   │   │   ├── Invoices.jsx     # Invoice & PDF export
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   └── AdminUserManagement.jsx
│   │   ├── App.jsx              # Router & protected route config
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
└── backend/                     # Express.js REST API
    ├── config/
    │   └── db.js                # MongoDB connection setup
    ├── middleware/              # Auth & error middleware
    ├── models/                  # Mongoose schemas
    │   ├── User.js
    │   ├── Product.js
    │   ├── Contact.js
    │   ├── SalesOrder.js
    │   ├── PurchaseOrder.js
    │   ├── GRN.js
    │   └── Invoice.js
    ├── routes/                  # Express route handlers
    ├── scripts/
    │   └── seed.js              # Database seeding script
    ├── tests/                   # Jest + Supertest API tests
    ├── server.js                # App entry point
    └── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** v18+
- **MongoDB** (local or [MongoDB Atlas](https://www.mongodb.com/atlas))
- **npm** v9+

### 1. Clone the Repository
```bash
git clone <repository-url>
cd Inten
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create your `.env` file (see [Environment Variables](#-environment-variables) below), then:
```bash
# Seed the database with sample data (optional)
npm run seed

# Start development server
npm run dev
```
Backend runs on: `http://localhost:5000`

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on: `http://localhost:5173`

---

## 🔧 Environment Variables

Create a `.env` file inside the `backend/` directory:

```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/erp-db

# Authentication
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRE=30d
```

> ⚠️ **Never commit your `.env` file to version control.** It is already listed in `.gitignore`.

---

## 🧪 Running Tests

### Backend Tests (Jest + Supertest)
```bash
cd backend
npm test
```

### Frontend Tests (Jest)
```bash
cd frontend
npm test
```

---

## 📚 What I Learned

This internship project gave me hands-on experience with:

- **Full-Stack Development** — Connecting a React frontend to a Node/Express REST API end-to-end
- **Database Design** — Modeling relational-like data in MongoDB with Mongoose references and schemas
- **Authentication & Security** — Implementing JWT auth flow, bcrypt password hashing, and protecting API routes
- **Role-Based Authorization** — Designing a multi-role permission system across both frontend routing and backend middleware
- **State Management** — Using React Context API for global auth state across the entire app
- **RESTful API Design** — Structuring clean, versioned, and well-organized API endpoints
- **PDF Generation** — Client-side invoice PDF export using jsPDF
- **Testing** — Writing API integration tests with Jest and Supertest
- **Professional Workflow** — Working with Git version control, environment configs, and code organization best practices

---

## 👨‍💻 Developer

**Ansh** — Intern  
Built with ❤️ as part of an internship project.

---

*This project demonstrates practical implementation of a real-world ERP system — covering the complete software development lifecycle from database design to a production-ready frontend.*
