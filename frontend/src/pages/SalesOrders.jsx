import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Paper,
  Box,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Grid,
  TextField,
  Divider,
} from '@mui/material';
import { Add, Remove, Receipt, Info, AddCircleOutlined } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const SalesOrders = () => {
  const { user } = useAuth();
  const isSalesOrAdmin = ['Admin', 'Sales'].includes(user?.role);

  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Dialog State
  const [open, setOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [orderItems, setOrderItems] = useState([{ productId: '', quantity: 1, maxStock: 0, price: 0 }]);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resOrders, resCustomers, resProducts] = await Promise.all([
        axios.get('/sales-orders'),
        axios.get('/contacts?type=Customer'),
        axios.get('/products?limit=100'),
      ]);

      if (resOrders.data.success) setOrders(resOrders.data.orders);
      if (resCustomers.data.success) setCustomers(resCustomers.data.contacts);
      if (resProducts.data.success) setProducts(resProducts.data.products);
    } catch (error) {
      toast.error('Error fetching Sales Orders data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenDialog = () => {
    setSelectedCustomerId('');
    setOrderItems([{ productId: '', quantity: 1, maxStock: 0, price: 0 }]);
    setOpen(true);
  };

  const handleCloseDialog = () => {
    setOpen(false);
  };

  // Dynamic Item List Operations
  const handleAddItem = () => {
    setOrderItems([...orderItems, { productId: '', quantity: 1, maxStock: 0, price: 0 }]);
  };

  const handleRemoveItem = (index) => {
    if (orderItems.length === 1) return;
    const items = [...orderItems];
    items.splice(index, 1);
    setOrderItems(items);
  };

  const handleItemProductChange = (index, productId) => {
    const selectedProd = products.find((p) => p._id === productId);
    if (!selectedProd) return;

    const items = [...orderItems];
    items[index] = {
      productId,
      quantity: 1,
      maxStock: selectedProd.stock,
      price: selectedProd.price,
    };
    setOrderItems(items);
  };

  const handleItemQtyChange = (index, qty) => {
    const items = [...orderItems];
    const quantity = Math.max(1, Number(qty));
    
    if (quantity > items[index].maxStock) {
      toast.warn(`Only ${items[index].maxStock} units available in stock.`);
      items[index].quantity = items[index].maxStock;
    } else {
      items[index].quantity = quantity;
    }
    
    setOrderItems(items);
  };

  const calculateTotal = () => {
    return orderItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  };

  const handleCreateOrder = async () => {
    if (!selectedCustomerId) {
      toast.warn('Please select a customer');
      return;
    }

    const invalidItem = orderItems.some((item) => !item.productId || item.quantity <= 0);
    if (invalidItem) {
      toast.warn('Please select a product and specify quantity for all order rows');
      return;
    }

    try {
      const payload = {
        customerId: selectedCustomerId,
        products: orderItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
        })),
      };

      const res = await axios.post('/sales-orders', payload);
      if (res.data.success) {
        toast.success('Sales Order created successfully!');
        fetchData();
        handleCloseDialog();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to place Sales Order');
      console.error(error);
    }
  };

  const handleGenerateInvoice = async (orderId) => {
    try {
      const res = await axios.post('/invoices', { salesOrderId: orderId });
      if (res.data.success) {
        toast.success(`Invoice generated successfully: ${res.data.invoice.invoiceNumber}`);
        fetchData();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error generating invoice');
      console.error(error);
    }
  };

  const handleViewDetails = (order) => {
    setSelectedOrder(order);
    setDetailsOpen(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Shipped': return 'success';
      case 'Cancelled': return 'error';
      default: return 'warning';
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b' }}>
          Sales Orders Dashboard
        </Typography>
        {isSalesOrAdmin && (
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={handleOpenDialog}
            sx={{
              bgcolor: '#38bdf8',
              color: '#0f172a',
              fontWeight: 'bold',
              textTransform: 'none',
              borderRadius: '8px',
              '&:hover': { bgcolor: '#0ea5e9' },
            }}
          >
            Create Sales Order
          </Button>
        )}
      </Box>

      {/* Orders List */}
      <Paper sx={{ border: '1px solid #e2e8f0', boxShadow: 'none', borderRadius: '12px', overflow: 'hidden' }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress sx={{ color: '#38bdf8' }} />
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: '#f8fafc' }}>
                  <TableCell sx={{ fontWeight: 'bold' }}>Customer Name</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Date Created</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="right">Items Count</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="right">Total Amount</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="center">Status</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order._id} hover>
                    <TableCell sx={{ fontWeight: '700', color: '#1e293b' }}>
                      {order.customer?.name || 'Customer'}
                    </TableCell>
                    <TableCell>{new Date(order.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell align="right" sx={{ pr: 4 }}>{order.products?.length || 0}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>${order.totalPrice?.toFixed(2)}</TableCell>
                    <TableCell align="center">
                      <Chip
                        label={order.status}
                        color={getStatusColor(order.status)}
                        size="small"
                        sx={{ fontWeight: 'bold', textTransform: 'uppercase', fontSize: '0.7rem' }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton onClick={() => handleViewDetails(order)} color="info" size="small" title="View details">
                        <Info />
                      </IconButton>
                      {isSalesOrAdmin && order.status !== 'Cancelled' && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="success"
                          startIcon={<Receipt />}
                          onClick={() => handleGenerateInvoice(order._id)}
                          sx={{ ml: 1, textTransform: 'none', fontWeight: 'bold', fontSize: '0.75rem', py: 0.2 }}
                        >
                          Invoice
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {orders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6, color: '#64748b' }}>
                      No sales orders logged.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Create Order Modal */}
      <Dialog open={open} onClose={handleCloseDialog} fullWidth maxWidth="md" sx={{ '& .MuiDialog-paper': { borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 'bold', borderBottom: '1px solid #f1f5f9' }}>
          Compose Sales Order
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {/* Select Customer */}
          <FormControl fullWidth sx={{ mb: 4 }}>
            <InputLabel id="cust-label">Select Customer</InputLabel>
            <Select
              labelId="cust-label"
              value={selectedCustomerId}
              label="Select Customer"
              onChange={(e) => setSelectedCustomerId(e.target.value)}
            >
              {customers.map((c) => (
                <MenuItem key={c._id} value={c._id}>
                  {c.name} ({c.email})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2, color: '#475569' }}>
            Products list
          </Typography>
          <Divider sx={{ mb: 2 }} />

          {/* Dynamic Item Form Rows */}
          {orderItems.map((item, index) => (
            <Grid container spacing={2} key={index} alignItems="center" sx={{ mb: 2 }}>
              <Grid item xs={12} sm={5}>
                <FormControl fullWidth size="small">
                  <InputLabel>Product</InputLabel>
                  <Select
                    value={item.productId}
                    label="Product"
                    onChange={(e) => handleItemProductChange(index, e.target.value)}
                  >
                    {products.map((p) => (
                      <MenuItem key={p._id} value={p._id} disabled={p.stock <= 0}>
                        {p.title} (SKU: {p.SKU}) - Stock: {p.stock}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6} sm={2}>
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Qty"
                  value={item.quantity}
                  onChange={(e) => handleItemQtyChange(index, e.target.value)}
                />
              </Grid>
              <Grid item xs={6} sm={2}>
                <TextField
                  fullWidth
                  size="small"
                  label="Price ($)"
                  value={item.price ? item.price.toFixed(2) : '0.00'}
                  disabled
                />
              </Grid>
              <Grid item xs={6} sm={2}>
                <TextField
                  fullWidth
                  size="small"
                  label="Total ($)"
                  value={(item.price * item.quantity).toFixed(2)}
                  disabled
                />
              </Grid>
              <Grid item xs={6} sm={1}>
                <IconButton color="error" onClick={() => handleRemoveItem(index)} disabled={orderItems.length === 1}>
                  <Remove />
                </IconButton>
              </Grid>
            </Grid>
          ))}

          <Button
            startIcon={<AddCircleOutlined />}
            onClick={handleAddItem}
            sx={{ textTransform: 'none', fontWeight: 'bold', color: '#0ea5e9' }}
          >
            Add Another Product
          </Button>

          <Box sx={{ mt: 4, p: 2, bgcolor: '#f8fafc', borderRadius: '8px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
            <Typography variant="h6" sx={{ fontWeight: '800', color: '#1e293b' }}>
              Aggregate Total: ${calculateTotal().toFixed(2)}
            </Typography>
          </Box>
        </DialogContent>
        
        <DialogActions sx={{ p: 3, borderTop: '1px solid #f1f5f9' }}>
          <Button onClick={handleCloseDialog} sx={{ textTransform: 'none', color: '#64748b' }}>
            Cancel
          </Button>
          <Button
            onClick={handleCreateOrder}
            variant="contained"
            sx={{
              bgcolor: '#38bdf8',
              color: '#0f172a',
              fontWeight: 'bold',
              textTransform: 'none',
              borderRadius: '8px',
              '&:hover': { bgcolor: '#0ea5e9' },
            }}
          >
            Submit Sales Order
          </Button>
        </DialogActions>
      </Dialog>

      {/* Details View Drawer/Dialog */}
      <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} fullWidth maxWidth="sm" sx={{ '& .MuiDialog-paper': { borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 'bold', borderBottom: '1px solid #f1f5f9' }}>
          Sales Order Specifications
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {selectedOrder && (
            <Box>
              <Typography variant="body2" sx={{ color: '#64748b', mb: 1 }}>Customer Profile</Typography>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#0f172a' }}>{selectedOrder.customer?.name}</Typography>
              <Typography variant="body2" sx={{ color: '#475569' }}>Email: {selectedOrder.customer?.email}</Typography>
              <Typography variant="body2" sx={{ color: '#475569', mb: 3 }}>Address: {selectedOrder.customer?.address}</Typography>

              <Typography variant="body2" sx={{ color: '#64748b', mb: 1 }}>Order Details</Typography>
              <Table size="small" sx={{ mb: 3 }}>
                <TableHead sx={{ bgcolor: '#f8fafc' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold' }}>Product Title</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>Qty</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>Price</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {selectedOrder.products?.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{item.product?.title || 'Unknown Product'}</TableCell>
                      <TableCell align="right">{item.quantity}</TableCell>
                      <TableCell align="right">${item.price?.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell colSpan={2} sx={{ fontWeight: 'bold' }}>Grand Total</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>${selectedOrder.totalPrice?.toFixed(2)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #f1f5f9' }}>
          <Button onClick={() => setDetailsOpen(false)} sx={{ textTransform: 'none' }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default SalesOrders;
