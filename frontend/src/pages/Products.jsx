import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Paper,
  Box,
  Typography,
  Button,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControlLabel,
  Checkbox,
  Chip,
  CircularProgress,
  Grid,
} from '@mui/material';
import { Add, Edit, Delete, Search, Warning } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const Products = () => {
  const { user } = useAuth();
  const isInventoryOrAdmin = ['Admin', 'Inventory'].includes(user?.role);
  const isAdmin = user?.role === 'Admin';

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Pagination State
  const [search, setSearch] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalProducts, setTotalProducts] = useState(0);
  const [pages, setPages] = useState(0);

  // Dialog State
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    SKU: '',
    price: '',
    stock: '',
    reorderLevel: '',
  });

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/products', {
        params: {
          page: page + 1,
          limit: rowsPerPage,
          search: search || undefined,
          lowStock: lowStock ? 'true' : undefined,
        },
      });
      if (res.data.success) {
        setProducts(res.data.products);
        setTotalProducts(res.data.total);
        setPages(res.data.pages);
      }
    } catch (error) {
      toast.error('Error fetching products list');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [page, rowsPerPage, lowStock]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    fetchProducts();
  };

  const handleOpenDialog = (product = null) => {
    if (product) {
      setEditId(product._id);
      setFormData({
        title: product.title,
        SKU: product.SKU,
        price: product.price,
        stock: product.stock,
        reorderLevel: product.reorderLevel,
      });
    } else {
      setEditId(null);
      setFormData({
        title: '',
        SKU: '',
        price: '',
        stock: '',
        reorderLevel: '10',
      });
    }
    setOpen(true);
  };

  const handleCloseDialog = () => {
    setOpen(false);
    setEditId(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSaveProduct = async () => {
    const { title, SKU, price, stock, reorderLevel } = formData;
    if (!title || !SKU || price === '' || stock === '' || reorderLevel === '') {
      toast.warn('Please fill in all required fields');
      return;
    }

    try {
      if (editId) {
        // Edit Product
        const res = await axios.put(`/products/${editId}`, {
          title,
          SKU,
          price: Number(price),
          stock: Number(stock),
          reorderLevel: Number(reorderLevel),
        });
        if (res.data.success) {
          toast.success('Product updated successfully!');
          fetchProducts();
          handleCloseDialog();
        }
      } else {
        // Create Product
        const res = await axios.post('/products', {
          title,
          SKU,
          price: Number(price),
          stock: Number(stock),
          reorderLevel: Number(reorderLevel),
        });
        if (res.data.success) {
          toast.success('Product created successfully!');
          fetchProducts();
          handleCloseDialog();
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error saving product');
      console.error(error);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product? This action is irreversible.')) {
      return;
    }

    try {
      const res = await axios.delete(`/products/${id}`);
      if (res.data.success) {
        toast.success('Product deleted successfully');
        fetchProducts();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error deleting product');
      console.error(error);
    }
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b' }}>
          Product Catalogue & Stock Levels
        </Typography>
        {isInventoryOrAdmin && (
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpenDialog()}
            sx={{
              bgcolor: '#38bdf8',
              color: '#0f172a',
              fontWeight: 'bold',
              textTransform: 'none',
              borderRadius: '8px',
              '&:hover': { bgcolor: '#0ea5e9' },
            }}
          >
            Add Product
          </Button>
        )}
      </Box>

      {/* Searching and Filter Bar */}
      <Paper sx={{ p: 2, mb: 3, border: '1px solid #e2e8f0', boxShadow: 'none', borderRadius: '12px' }}>
        <Grid container spacing={2} alignItems="center" component="form" onSubmit={handleSearchSubmit}>
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by Title or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: <Search sx={{ color: '#64748b', mr: 1 }} />,
              }}
            />
          </Grid>
          <Grid item xs={12} sm={3} md={2}>
            <Button
              type="submit"
              variant="outlined"
              fullWidth
              sx={{ textTransform: 'none', borderRadius: '8px', borderColor: '#cbd5e1', color: '#1e293b' }}
            >
              Search
            </Button>
          </Grid>
          <Grid item xs={12} sm={3} md={3}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={lowStock}
                  onChange={(e) => {
                    setLowStock(e.target.checked);
                    setPage(0);
                  }}
                  icon={<Warning sx={{ color: '#94a3b8' }} />}
                  checkedIcon={<Warning sx={{ color: '#f59e0b' }} />}
                />
              }
              label={
                <Typography variant="body2" sx={{ fontWeight: '600', color: lowStock ? '#f59e0b' : '#64748b' }}>
                  Filter Low Stock
                </Typography>
              }
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Products Table */}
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
                  <TableCell sx={{ fontWeight: 'bold' }}>SKU Code</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Title</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="right">Unit Price</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="right">Stock Level</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="right">Reorder Threshold</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="center">Stock Alert</TableCell>
                  {isInventoryOrAdmin && <TableCell sx={{ fontWeight: 'bold' }} align="center">Actions</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {products.map((product) => {
                  const isLow = product.stock <= product.reorderLevel;
                  return (
                    <TableRow key={product._id} hover>
                      <TableCell sx={{ fontWeight: '700', color: '#0f172a' }}>{product.SKU}</TableCell>
                      <TableCell>{product.title}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: '600' }}>${product.price.toFixed(2)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: '600', color: isLow ? '#ef4444' : '#1e293b' }}>
                        {product.stock}
                      </TableCell>
                      <TableCell align="right">{product.reorderLevel}</TableCell>
                      <TableCell align="center">
                        <Chip
                          label={isLow ? 'Low Stock' : 'In Stock'}
                          color={isLow ? 'warning' : 'success'}
                          size="small"
                          sx={{ fontWeight: 'bold', textTransform: 'uppercase', fontSize: '0.7rem' }}
                        />
                      </TableCell>
                      {isInventoryOrAdmin && (
                        <TableCell align="center">
                          <IconButton onClick={() => handleOpenDialog(product)} color="primary" size="small">
                            <Edit />
                          </IconButton>
                          {isAdmin && (
                            <IconButton onClick={() => handleDeleteProduct(product._id)} color="error" size="small">
                              <Delete />
                            </IconButton>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
                {products.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={isInventoryOrAdmin ? 7 : 6} align="center" sx={{ py: 6, color: '#64748b' }}>
                      No products found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <TablePagination
              rowsPerPageOptions={[5, 10, 25]}
              component="div"
              count={totalProducts}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          </TableContainer>
        )}
      </Paper>

      {/* Add / Edit Product Modal Dialog */}
      <Dialog open={open} onClose={handleCloseDialog} fullWidth maxWidth="sm" sx={{ '& .MuiDialog-paper': { borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 'bold', borderBottom: '1px solid #f1f5f9', pb: 2 }}>
          {editId ? 'Modify Product Specifications' : 'Register New Inventory Product'}
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Product Title"
                name="title"
                required
                value={formData.title}
                onChange={handleInputChange}
                sx={{ mb: 1 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="SKU Code"
                name="SKU"
                required
                disabled={!!editId} // SKU should not change once created
                value={formData.SKU}
                onChange={handleInputChange}
                helperText="Unique uppercase SKU identifier code"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Unit Price ($)"
                name="price"
                type="number"
                required
                value={formData.price}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Opening Stock Qty"
                name="stock"
                type="number"
                required
                value={formData.stock}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Reorder Stock Threshold"
                name="reorderLevel"
                type="number"
                required
                value={formData.reorderLevel}
                onChange={handleInputChange}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 3, borderTop: '1px solid #f1f5f9' }}>
          <Button onClick={handleCloseDialog} sx={{ textTransform: 'none', color: '#64748b' }}>
            Cancel
          </Button>
          <Button
            onClick={handleSaveProduct}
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
            Save Product
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Products;
