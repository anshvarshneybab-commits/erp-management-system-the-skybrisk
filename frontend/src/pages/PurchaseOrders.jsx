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
import { Add, Remove, LocalShipping, AddCircleOutlined, CheckCircle } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

const PurchaseOrders = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isPurchaseOrAdmin = ['Admin', 'Purchase'].includes(user?.role);

  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [open, setOpen] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [orderItems, setOrderItems] = useState([{ productId: '', quantity: 1, price: 0 }]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resOrders, resSuppliers, resProducts] = await Promise.all([
        axios.get('/purchase-orders'),
        axios.get('/contacts?type=Supplier'),
        axios.get('/products?limit=100'),
      ]);

      if (resOrders.data.success) setOrders(resOrders.data.orders);
      if (resSuppliers.data.success) setSuppliers(resSuppliers.data.contacts);
      if (resProducts.data.success) setProducts(resProducts.data.products);
    } catch (error) {
      toast.error('Error fetching Purchase Orders data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenDialog = () => {
    setSelectedSupplierId('');
    setOrderItems([{ productId: '', quantity: 1, price: 0 }]);
    setOpen(true);
  };

  const handleCloseDialog = () => {
    setOpen(false);
  };

  const handleAddItem = () => {
    setOrderItems([...orderItems, { productId: '', quantity: 1, price: 0 }]);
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
      price: selectedProd.price,
    };
    setOrderItems(items);
  };

  const handleItemQtyPriceChange = (index, field, value) => {
    const items = [...orderItems];
    items[index][field] = Number(value);
    setOrderItems(items);
  };

  const calculateTotal = () => {
    return orderItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  };

  const handleCreateOrder = async () => {
    if (!selectedSupplierId) {
      toast.warn('Please select a supplier');
      return;
    }

    const invalidItem = orderItems.some((item) => !item.productId || item.quantity <= 0 || item.price < 0);
    if (invalidItem) {
      toast.warn('Please specify correct product, quantity and price for all rows');
      return;
    }

    try {
      const payload = {
        supplierId: selectedSupplierId,
        products: orderItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
        })),
      };

      const res = await axios.post('/purchase-orders', payload);
      if (res.data.success) {
        toast.success('Purchase Order created successfully!');
        fetchData();
        handleCloseDialog();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit Purchase Order');
      console.error(error);
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      const res = await axios.put(`/purchase-orders/${orderId}/status`, { status: newStatus });
      if (res.data.success) {
        toast.success(`Purchase Order is now ${newStatus}`);
        fetchData();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update order status');
      console.error(error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Received': return 'success';
      case 'Ordered': return 'info';
      case 'Cancelled': return 'error';
      default: return 'warning';
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b' }}>
          Purchase Orders Dashboard
        </Typography>
        {isPurchaseOrAdmin && (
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
            Create Purchase Order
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
                  <TableCell sx={{ fontWeight: 'bold' }}>Supplier Name</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Date Created</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="right">Items Count</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="right">Total Price</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="center">Status</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order._id} hover>
                    <TableCell sx={{ fontWeight: '700', color: '#1e293b' }}>
                      {order.supplier?.name || 'Supplier'}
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
                      {/* Mark as Ordered */}
                      {isPurchaseOrAdmin && order.status === 'Pending' && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="info"
                          startIcon={<CheckCircle />}
                          onClick={() => handleUpdateStatus(order._id, 'Ordered')}
                          sx={{ textTransform: 'none', fontWeight: 'bold', fontSize: '0.75rem', py: 0.2 }}
                        >
                          Approve/Order
                        </Button>
                      )}
                      
                      {/* Trigger GRN Flow if Ordered (for Inventory or Admin roles) */}
                      {['Admin', 'Inventory'].includes(user?.role) && order.status === 'Ordered' && (
                        <Button
                          size="small"
                          variant="contained"
                          color="success"
                          startIcon={<LocalShipping />}
                          onClick={() => navigate(`/grn?poId=${order._id}`)}
                          sx={{ ml: 1, textTransform: 'none', fontWeight: 'bold', fontSize: '0.75rem', py: 0.2 }}
                        >
                          Receive Goods
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {orders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6, color: '#64748b' }}>
                      No purchase orders logged.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Create Purchase Order Modal */}
      <Dialog open={open} onClose={handleCloseDialog} fullWidth maxWidth="md" sx={{ '& .MuiDialog-paper': { borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 'bold', borderBottom: '1px solid #f1f5f9' }}>
          Draft Purchase Order
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {/* Select Supplier */}
          <FormControl fullWidth sx={{ mb: 4 }}>
            <InputLabel id="supp-label">Select Supplier</InputLabel>
            <Select
              labelId="supp-label"
              value={selectedSupplierId}
              label="Select Supplier"
              onChange={(e) => setSelectedSupplierId(e.target.value)}
            >
              {suppliers.map((s) => (
                <MenuItem key={s._id} value={s._id}>
                  {s.name} ({s.email})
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
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Product</InputLabel>
                  <Select
                    value={item.productId}
                    label="Product"
                    onChange={(e) => handleItemProductChange(index, e.target.value)}
                  >
                    {products.map((p) => (
                      <MenuItem key={p._id} value={p._id}>
                        {p.title} (SKU: {p.SKU})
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
                  onChange={(e) => handleItemQtyPriceChange(index, 'quantity', e.target.value)}
                />
              </Grid>
              <Grid item xs={6} sm={2}>
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Cost Price ($)"
                  value={item.price}
                  onChange={(e) => handleItemQtyPriceChange(index, 'price', e.target.value)}
                />
              </Grid>
              <Grid item xs={6} sm={3}>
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
              Aggregate Cost Total: ${calculateTotal().toFixed(2)}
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
            Submit Purchase Order
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PurchaseOrders;
