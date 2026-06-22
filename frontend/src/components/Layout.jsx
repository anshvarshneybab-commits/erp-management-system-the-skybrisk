import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Chip,
  Button,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  Inventory as InventoryIcon,
  People as PeopleIcon,
  ReceiptLong as SalesIcon,
  LocalShipping as PurchaseIcon,
  FactCheck as GrnIcon,
  Description as InvoiceIcon,
  ManageAccounts as AdminIcon,
  Logout as LogoutIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';

const drawerWidth = 260;

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const menuItems = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard', roles: ['Admin', 'Sales', 'Purchase', 'Inventory'] },
    { text: 'Products / Inventory', icon: <InventoryIcon />, path: '/products', roles: ['Admin', 'Sales', 'Purchase', 'Inventory'] },
    { text: 'Contacts (Cust/Supp)', icon: <PeopleIcon />, path: '/contacts', roles: ['Admin', 'Sales', 'Purchase'] },
    { text: 'Sales Orders', icon: <SalesIcon />, path: '/sales-orders', roles: ['Admin', 'Sales'] },
    { text: 'Purchase Orders', icon: <PurchaseIcon />, path: '/purchase-orders', roles: ['Admin', 'Purchase'] },
    { text: 'Goods Receipts (GRN)', icon: <GrnIcon />, path: '/grn', roles: ['Admin', 'Inventory'] },
    { text: 'Invoices', icon: <InvoiceIcon />, path: '/invoices', roles: ['Admin', 'Sales'] },
    { text: 'User Management', icon: <AdminIcon />, path: '/users', roles: ['Admin'] },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Filter items matching user's role
  const allowedMenuItems = menuItems.filter(item => item.roles.includes(user?.role));

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#0f172a', color: '#fff' }}>
      <Toolbar sx={{ justifyContent: 'center', py: 2 }}>
        <Typography variant="h5" component="div" sx={{ fontWeight: 800, letterSpacing: '1px', color: '#38bdf8' }}>
          SKYBRISK ERP
        </Typography>
      </Toolbar>
      <Divider sx={{ bgcolor: 'rgba(255, 255, 255, 0.08)' }} />
      
      {/* Active User Section in Sidebar */}
      <Box sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        <Avatar sx={{ bgcolor: '#38bdf8', fontWeight: 'bold' }}>
          {user?.name?.charAt(0).toUpperCase()}
        </Avatar>
        <Box sx={{ overflow: 'hidden' }}>
          <Typography variant="body1" sx={{ fontWeight: 'bold', noWrap: true }}>
            {user?.name}
          </Typography>
          <Chip 
            label={user?.role} 
            size="small" 
            sx={{ 
              bgcolor: 'rgba(56, 189, 248, 0.15)', 
              color: '#38bdf8', 
              fontWeight: 'bold', 
              mt: 0.5,
              fontSize: '0.75rem'
            }} 
          />
        </Box>
      </Box>
      <Divider sx={{ bgcolor: 'rgba(255, 255, 255, 0.08)', mb: 1 }} />

      {/* Navigation List */}
      <List sx={{ flexGrow: 1, px: 2 }}>
        {allowedMenuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                onClick={() => {
                  navigate(item.path);
                  if (isMobile) setMobileOpen(false);
                }}
                sx={{
                  borderRadius: '8px',
                  bgcolor: isActive ? '#38bdf8' : 'transparent',
                  color: isActive ? '#0f172a' : '#94a3b8',
                  '&:hover': {
                    bgcolor: isActive ? '#38bdf8' : 'rgba(255, 255, 255, 0.04)',
                    color: isActive ? '#0f172a' : '#fff',
                    '& .MuiListItemIcon-root': {
                      color: isActive ? '#0f172a' : '#fff',
                    }
                  },
                  transition: 'all 0.2s',
                }}
              >
                <ListItemIcon 
                  sx={{ 
                    color: isActive ? '#0f172a' : '#64748b',
                    minWidth: '40px'
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText 
                  primary={item.text} 
                  primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: isActive ? '700' : '500' }} 
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Box sx={{ p: 2 }}>
        <Button
          fullWidth
          variant="contained"
          color="error"
          startIcon={<LogoutIcon />}
          onClick={handleLogout}
          sx={{
            borderRadius: '8px',
            bgcolor: 'rgba(239, 68, 68, 0.1)',
            color: '#ef4444',
            '&:hover': {
              bgcolor: '#ef4444',
              color: '#fff',
            },
            boxShadow: 'none',
            textTransform: 'none',
            fontWeight: 'bold',
          }}
        >
          Logout
        </Button>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#f8fafc' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          bgcolor: '#ffffff',
          color: '#1e293b',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <IconButton
              color="inherit"
              aria-label="open drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2, display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" noWrap component="div" sx={{ fontWeight: 700 }}>
              {allowedMenuItems.find(item => item.path === location.pathname)?.text || 'ERP Panel'}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="body2" sx={{ color: '#64748b', display: { xs: 'none', sm: 'block' } }}>
              Active Session:
            </Typography>
            <Chip 
              label={`${user?.name} (${user?.role})`} 
              variant="outlined" 
              size="small" 
              sx={{ fontWeight: '600', borderColor: '#e2e8f0', color: '#1e293b' }} 
            />
          </Box>
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
        aria-label="mailbox folders"
      >
        {/* Mobile Drawer */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true, // Better open performance on mobile.
          }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
        >
          {drawerContent}
        </Drawer>
        
        {/* Desktop Drawer */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth, border: 'none' },
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { md: `calc(100% - ${drawerWidth}px)` },
          mt: '64px',
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
};

export default Layout;
