import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Contacts from './pages/Contacts';
import SalesOrders from './pages/SalesOrders';
import PurchaseOrders from './pages/PurchaseOrders';
import GRN from './pages/GRN';
import Invoices from './pages/Invoices';
import AdminUserManagement from './pages/AdminUserManagement';

import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Secure ERP Operations Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            
            {/* Catalogue page - viewable by all staff */}
            <Route path="products" element={<Products />} />

            {/* Contacts registry - Admin, Sales, Purchase roles */}
            <Route
              path="contacts"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Sales', 'Purchase']}>
                  <Contacts />
                </ProtectedRoute>
              }
            />

            {/* Sales Orders - Admin & Sales roles */}
            <Route
              path="sales-orders"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Sales']}>
                  <SalesOrders />
                </ProtectedRoute>
              }
            />

            {/* Purchase Orders - Admin & Purchase roles */}
            <Route
              path="purchase-orders"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Purchase']}>
                  <PurchaseOrders />
                </ProtectedRoute>
              }
            />

            {/* GRN Flow - Admin & Inventory roles */}
            <Route
              path="grn"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Inventory']}>
                  <GRN />
                </ProtectedRoute>
              }
            />

            {/* Billing Invoices - Admin & Sales roles */}
            <Route
              path="invoices"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Sales']}>
                  <Invoices />
                </ProtectedRoute>
              }
            />

            {/* Administrative Staff Panel - Admin role only */}
            <Route
              path="users"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminUserManagement />
                </ProtectedRoute>
              }
            />

            {/* Catch-all Redirect */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} />
    </AuthProvider>
  );
}

export default App;
