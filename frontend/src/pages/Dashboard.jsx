import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Grid,
  Paper,
  Box,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Alert,
  CircularProgress,
  Button,
} from '@mui/material';
import {
  TrendingUp,
  Receipt,
  ShoppingCart,
  Warning,
  ArrowForward,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { toast } from 'react-toastify';

const Dashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    salesCount: 0,
    purchaseCount: 0,
    lowStockCount: 0,
  });
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        // Fetch products, sales orders, purchase orders, invoices
        const [resProducts, resSales, resPurchases] = await Promise.all([
          axios.get('/products?limit=100'),
          axios.get('/sales-orders'),
          axios.get('/purchase-orders'),
        ]);

        const allProducts = resProducts.data.products || [];
        const allSales = resSales.data.orders || [];
        const allPurchases = resPurchases.data.orders || [];

        // 1. Calculate stats
        const lowStock = allProducts.filter((p) => p.stock <= p.reorderLevel);
        const shippedSales = allSales.filter((o) => o.status === 'Shipped');
        const revenue = shippedSales.reduce((acc, curr) => acc + curr.totalPrice, 0);

        setStats({
          totalRevenue: revenue,
          salesCount: allSales.length,
          purchaseCount: allPurchases.length,
          lowStockCount: lowStock.length,
        });

        setLowStockProducts(lowStock.slice(0, 5));

        // 2. Generate chart data (Grouped by date, matching sales vs purchase over last 7 entries)
        const dailyTotals = {};
        
        allSales.forEach((order) => {
          const date = new Date(order.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
          if (!dailyTotals[date]) dailyTotals[date] = { name: date, Sales: 0, Purchases: 0 };
          if (order.status !== 'Cancelled') {
            dailyTotals[date].Sales += order.totalPrice;
          }
        });

        allPurchases.forEach((order) => {
          const date = new Date(order.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
          if (!dailyTotals[date]) dailyTotals[date] = { name: date, Sales: 0, Purchases: 0 };
          if (order.status !== 'Cancelled') {
            dailyTotals[date].Purchases += order.totalPrice;
          }
        });

        const sortedChartData = Object.values(dailyTotals)
          .sort((a, b) => new Date(a.name) - new Date(b.name))
          .slice(-7);

        setChartData(sortedChartData.length > 0 ? sortedChartData : [
          { name: 'Day 1', Sales: 0, Purchases: 0 },
          { name: 'Day 2', Sales: 0, Purchases: 0 },
        ]);

        // 3. Compile recent transactions list
        const txs = [];
        allSales.slice(0, 4).forEach((o) => {
          txs.push({
            id: o._id,
            type: 'Sales Order',
            ref: o.customer?.name || 'Customer',
            amount: o.totalPrice,
            status: o.status,
            date: o.createdAt,
            color: o.status === 'Shipped' ? 'success' : o.status === 'Cancelled' ? 'error' : 'warning',
          });
        });

        allPurchases.slice(0, 4).forEach((o) => {
          txs.push({
            id: o._id,
            type: 'Purchase Order',
            ref: o.supplier?.name || 'Supplier',
            amount: o.totalPrice,
            status: o.status,
            date: o.createdAt,
            color: o.status === 'Received' ? 'success' : o.status === 'Cancelled' ? 'error' : 'warning',
          });
        });

        const sortedTxs = txs.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
        setRecentTransactions(sortedTxs);

      } catch (error) {
        toast.error('Failed to load dashboard metrics');
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <CircularProgress size={50} sx={{ color: '#38bdf8' }} />
      </Box>
    );
  }

  const statCards = [
    { title: 'Total Revenue (Shipped)', value: `$${stats.totalRevenue.toFixed(2)}`, icon: <TrendingUp fontSize="large" />, color: '#0ea5e9', bg: 'rgba(14, 165, 233, 0.08)' },
    { title: 'Sales Orders Placed', value: stats.salesCount, icon: <Receipt fontSize="large" />, color: '#10b981', bg: 'rgba(16, 185, 129, 0.08)' },
    { title: 'Purchase Orders Placed', value: stats.purchaseCount, icon: <ShoppingCart fontSize="large" />, color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.08)' },
    { title: 'Low Stock Alerts', value: stats.lowStockCount, icon: <Warning fontSize="large" />, color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.08)' },
  ];

  return (
    <Box>
      {/* Metric Cards Grid */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {statCards.map((card, idx) => (
          <Grid item xs={12} sm={6} md={3} key={idx}>
            <Card sx={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: 'none' }}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 3 }}>
                <Box>
                  <Typography variant="body2" sx={{ color: '#64748b', fontWeight: '600', mb: 1 }}>
                    {card.title}
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: '800', color: '#1e293b' }}>
                    {card.value}
                  </Typography>
                </Box>
                <Box sx={{ p: 1.5, borderRadius: '12px', color: card.color, bgcolor: card.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {card.icon}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Analytics Chart & Recent Activity */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Recharts Area Chart */}
        <Grid item xs={12} lg={8}>
          <Paper sx={{ p: 3, borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: 'none' }}>
            <Typography variant="h6" sx={{ fontWeight: '700', mb: 3, color: '#1e293b' }}>
              Sales vs Purchases Revenue Flow
            </Typography>
            <Box sx={{ width: '100%', height: 350 }}>
              <ResponsiveContainer>
                <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorPurchases" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                  <Legend />
                  <Area type="monotone" dataKey="Sales" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                  <Area type="monotone" dataKey="Purchases" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorPurchases)" />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        {/* Low Stock Alerts list */}
        <Grid item xs={12} lg={4}>
          <Paper sx={{ p: 3, borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: 'none', height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: '700', color: '#1e293b' }}>
                Low Stock Alerts
              </Typography>
              <Button size="small" onClick={() => navigate('/products')} endIcon={<ArrowForward />}>
                View All
              </Button>
            </Box>
            
            {lowStockProducts.length === 0 ? (
              <Alert severity="success" sx={{ mt: 2, borderRadius: '8px' }}>
                All inventory levels are optimal.
              </Alert>
            ) : (
              <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 'bold' }}>SKU</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Title</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }} align="right">Stock</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {lowStockProducts.map((prod) => (
                        <TableRow key={prod._id} hover>
                          <TableCell sx={{ fontSize: '0.85rem', fontWeight: 'bold' }}>{prod.SKU}</TableCell>
                          <TableCell sx={{ fontSize: '0.85rem' }}>{prod.title}</TableCell>
                          <TableCell align="right">
                            <Chip
                              label={`${prod.stock} left`}
                              size="small"
                              color="error"
                              sx={{ fontWeight: 'bold', height: '20px', fontSize: '0.75rem' }}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Recent Transactions List */}
      <Paper sx={{ p: 3, borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: 'none' }}>
        <Typography variant="h6" sx={{ fontWeight: '700', mb: 2, color: '#1e293b' }}>
          Recent Activity Logs
        </Typography>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: '#f8fafc' }}>
                <TableCell sx={{ fontWeight: 'bold' }}>Transaction Type</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Partner Reference</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Date</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }} align="right">Amount</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }} align="center">Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {recentTransactions.map((tx) => (
                <TableRow key={tx.id} hover>
                  <TableCell sx={{ fontWeight: 'bold', color: '#1e293b' }}>{tx.type}</TableCell>
                  <TableCell>{tx.ref}</TableCell>
                  <TableCell>{new Date(tx.date).toLocaleDateString()} {new Date(tx.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>${tx.amount.toFixed(2)}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={tx.status}
                      color={tx.color}
                      size="small"
                      sx={{ fontWeight: 'bold', textTransform: 'uppercase', fontSize: '0.75rem' }}
                    />
                  </TableCell>
                </TableRow>
              ))}
              {recentTransactions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 3, color: '#64748b' }}>
                    No recent transactions found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
};

export default Dashboard;
