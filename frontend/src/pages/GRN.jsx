import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Paper,
  Box,
  Typography,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  TextField,
  CircularProgress,
  Divider,
} from '@mui/material';
import { FactCheck } from '@mui/icons-material';
import { toast } from 'react-toastify';

const GRN = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const poIdParam = searchParams.get('poId');

  const [loading, setLoading] = useState(true);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [selectedPoId, setSelectedPoId] = useState('');
  const [selectedPo, setSelectedPo] = useState(null);
  const [itemsReceived, setItemsReceived] = useState([]);

  useEffect(() => {
    const fetchPOList = async () => {
      try {
        setLoading(true);
        // Only fetch orders that are in "Ordered" status or similar (not yet Received)
        const res = await axios.get('/purchase-orders');
        if (res.data.success) {
          const activePos = res.data.orders.filter((po) => po.status === 'Ordered');
          setPurchaseOrders(activePos);

          // Auto-select if redirected with query param
          if (poIdParam) {
            setSelectedPoId(poIdParam);
          }
        }
      } catch (error) {
        toast.error('Failed to load pending Purchase Orders');
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchPOList();
  }, [poIdParam]);

  // Fetch full details of selected PO
  useEffect(() => {
    const fetchPoDetails = async () => {
      if (!selectedPoId) {
        setSelectedPo(null);
        setItemsReceived([]);
        return;
      }

      try {
        const res = await axios.get(`/purchase-orders/${selectedPoId}`);
        if (res.data.success) {
          setSelectedPo(res.data.order);
          // Set up received counts starting at what was ordered
          const items = res.data.order.products.map((item) => ({
            productId: item.product._id,
            productTitle: item.product.title,
            productSku: item.product.SKU,
            orderedQuantity: item.quantity,
            quantityReceived: item.quantity, // Default to ordered qty
          }));
          setItemsReceived(items);
        }
      } catch (error) {
        toast.error('Failed to fetch Purchase Order details');
        console.error(error);
      }
    };

    fetchPoDetails();
  }, [selectedPoId]);

  const handleQtyReceivedChange = (index, value) => {
    const items = [...itemsReceived];
    items[index].quantityReceived = Math.max(0, Number(value));
    setItemsReceived(items);
  };

  const handleSubmitGrn = async () => {
    if (!selectedPoId || itemsReceived.length === 0) {
      toast.warn('Please select a Purchase Order first');
      return;
    }

    try {
      const payload = {
        purchaseOrderId: selectedPoId,
        productsReceived: itemsReceived.map((item) => ({
          productId: item.productId,
          quantityReceived: item.quantityReceived,
        })),
      };

      const res = await axios.post('/grn', payload);
      if (res.data.success) {
        toast.success('Goods Receipt Note submitted successfully! Inventory stock updated.');
        navigate('/products');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit GRN');
      console.error(error);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress sx={{ color: '#38bdf8' }} />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: '800px', mx: 'auto' }}>
      <Paper sx={{ p: 4, border: '1px solid #e2e8f0', boxShadow: 'none', borderRadius: '12px' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <FactCheck sx={{ color: '#38bdf8', fontSize: 32 }} />
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b' }}>
            Goods Receipt Note (GRN) Registry
          </Typography>
        </Box>
        <Divider sx={{ mb: 4 }} />

        {/* PO Selector */}
        <FormControl fullWidth sx={{ mb: 4 }}>
          <InputLabel id="po-label">Select Pending Purchase Order</InputLabel>
          <Select
            labelId="po-label"
            value={selectedPoId}
            label="Select Pending Purchase Order"
            onChange={(e) => setSelectedPoId(e.target.value)}
          >
            {purchaseOrders.map((po) => (
              <MenuItem key={po._id} value={po._id}>
                PO Ref: {po._id.slice(-6).toUpperCase()} - Supplier: {po.supplier?.name} (Total: ${po.totalPrice?.toFixed(2)})
              </MenuItem>
            ))}
            {purchaseOrders.length === 0 && (
              <MenuItem value="" disabled>
                No pending 'Ordered' Purchase Orders found
              </MenuItem>
            )}
          </Select>
        </FormControl>

        {selectedPo && (
          <Box>
            <Box sx={{ mb: 3, p: 2, bgcolor: '#f8fafc', borderRadius: '8px' }}>
              <Typography variant="subtitle2" sx={{ color: '#64748b', mb: 1 }}>Supplier Details</Typography>
              <Typography variant="body1" sx={{ fontWeight: 'bold' }}>{selectedPo.supplier?.name}</Typography>
              <Typography variant="body2" sx={{ color: '#475569' }}>Email: {selectedPo.supplier?.email}</Typography>
            </Box>

            <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2, color: '#1e293b' }}>
              Verify Received Quantities
            </Typography>

            {itemsReceived.map((item, index) => (
              <Grid container spacing={3} key={index} alignItems="center" sx={{ mb: 2.5 }}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body1" sx={{ fontWeight: '600' }}>
                    {item.productTitle}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.8rem' }}>
                    SKU: {item.productSku} | Ordered: {item.orderedQuantity} units
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Quantity Received"
                    value={item.quantityReceived}
                    onChange={(e) => handleQtyReceivedChange(index, e.target.value)}
                    helperText={`Confirm units received into warehouse`}
                  />
                </Grid>
              </Grid>
            ))}

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 4 }}>
              <Button onClick={() => navigate('/purchase-orders')} sx={{ textTransform: 'none', color: '#64748b' }}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmitGrn}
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
                Log Goods Receipt (GRN)
              </Button>
            </Box>
          </Box>
        )}
      </Paper>
    </Box>
  );
};

export default GRN;
