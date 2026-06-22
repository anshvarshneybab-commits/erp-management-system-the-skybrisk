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
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Tabs,
  Tab,
  Grid,
} from '@mui/material';
import { Add, Edit, Delete, Search, Phone, Email, LocationOn } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const Contacts = () => {
  const { user } = useAuth();
  const isSalesOrPurchaseOrAdmin = ['Admin', 'Sales', 'Purchase'].includes(user?.role);
  const isAdmin = user?.role === 'Admin';

  const [activeTab, setActiveTab] = useState(0); // 0 = Customers, 1 = Suppliers
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Form State
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'Customer',
    email: '',
    phone: '',
    address: '',
  });

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const contactType = activeTab === 0 ? 'Customer' : 'Supplier';
      const res = await axios.get('/contacts', {
        params: {
          type: contactType,
          search: search || undefined,
        },
      });
      if (res.data.success) {
        setContacts(res.data.contacts);
      }
    } catch (error) {
      toast.error('Error fetching contacts list');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [activeTab]);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    setSearch('');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchContacts();
  };

  const handleOpenDialog = (contact = null) => {
    if (contact) {
      setEditId(contact._id);
      setFormData({
        name: contact.name,
        type: contact.type,
        email: contact.email,
        phone: contact.phone,
        address: contact.address,
      });
    } else {
      setEditId(null);
      setFormData({
        name: '',
        type: activeTab === 0 ? 'Customer' : 'Supplier',
        email: '',
        phone: '',
        address: '',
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

  const handleSaveContact = async () => {
    const { name, type, email, phone, address } = formData;
    if (!name || !type || !email || !phone || !address) {
      toast.warn('Please fill in all fields');
      return;
    }

    try {
      if (editId) {
        // Edit Contact
        const res = await axios.put(`/contacts/${editId}`, formData);
        if (res.data.success) {
          toast.success('Contact details updated successfully!');
          fetchContacts();
          handleCloseDialog();
        }
      } else {
        // Create Contact
        const res = await axios.post('/contacts', formData);
        if (res.data.success) {
          toast.success('New contact created successfully!');
          fetchContacts();
          handleCloseDialog();
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error saving contact');
      console.error(error);
    }
  };

  const handleDeleteContact = async (id) => {
    if (!window.confirm('Are you sure you want to delete this contact registry?')) {
      return;
    }

    try {
      const res = await axios.delete(`/contacts/${id}`);
      if (res.data.success) {
        toast.success('Contact successfully removed');
        fetchContacts();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error removing contact');
      console.error(error);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b' }}>
          Customer & Supplier Directories
        </Typography>
        {isSalesOrPurchaseOrAdmin && (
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
            Add Contact
          </Button>
        )}
      </Box>

      {/* Tabs */}
      <Paper sx={{ mb: 3, border: '1px solid #e2e8f0', boxShadow: 'none', borderRadius: '12px', overflow: 'hidden' }}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          indicatorColor="primary"
          textColor="primary"
          sx={{
            borderBottom: '1px solid #f1f5f9',
            '& .MuiTab-root': { fontWeight: '700', textTransform: 'none' },
          }}
        >
          <Tab label="Customers" />
          <Tab label="Suppliers" />
        </Tabs>
        
        {/* Search Bar */}
        <Box sx={{ p: 2 }}>
          <Grid container spacing={2} alignItems="center" component="form" onSubmit={handleSearchSubmit}>
            <Grid item xs={12} sm={8} md={6}>
              <TextField
                fullWidth
                size="small"
                placeholder={activeTab === 0 ? 'Search Customers by Name/Email...' : 'Search Suppliers by Name/Email...'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ color: '#64748b', mr: 1 }} />,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={4} md={2}>
              <Button
                type="submit"
                variant="outlined"
                fullWidth
                sx={{ textTransform: 'none', borderRadius: '8px', borderColor: '#cbd5e1', color: '#1e293b' }}
              >
                Search
              </Button>
            </Grid>
          </Grid>
        </Box>
      </Paper>

      {/* Contacts List */}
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
                  <TableCell sx={{ fontWeight: 'bold' }}>Company Name</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Contact Details</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Mailing Address</TableCell>
                  {isSalesOrPurchaseOrAdmin && <TableCell sx={{ fontWeight: 'bold' }} align="center">Actions</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {contacts.map((contact) => (
                  <TableRow key={contact._id} hover>
                    <TableCell sx={{ fontWeight: '700', color: '#0f172a', fontSize: '1rem' }}>
                      {contact.name}
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: '0.85rem', color: '#475569' }}>
                          <Email fontSize="inherit" /> {contact.email}
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: '0.85rem', color: '#475569' }}>
                          <Phone fontSize="inherit" /> {contact.phone}
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ maxWidth: '300px' }}>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5, fontSize: '0.85rem', color: '#475569' }}>
                        <LocationOn sx={{ color: '#ef4444', mr: 0.5, mt: 0.2 }} fontSize="small" />
                        {contact.address}
                      </Box>
                    </TableCell>
                    {isSalesOrPurchaseOrAdmin && (
                      <TableCell align="center">
                        <IconButton onClick={() => handleOpenDialog(contact)} color="primary" size="small">
                          <Edit />
                        </IconButton>
                        {isAdmin && (
                          <IconButton onClick={() => handleDeleteContact(contact._id)} color="error" size="small">
                            <Delete />
                          </IconButton>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
                {contacts.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={isSalesOrPurchaseOrAdmin ? 4 : 3} align="center" sx={{ py: 6, color: '#64748b' }}>
                      No {activeTab === 0 ? 'customers' : 'suppliers'} registered yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Add / Edit Contact Dialog */}
      <Dialog open={open} onClose={handleCloseDialog} fullWidth maxWidth="sm" sx={{ '& .MuiDialog-paper': { borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 'bold', borderBottom: '1px solid #f1f5f9', pb: 2 }}>
          {editId ? 'Edit Contact Profile' : `Add New ${activeTab === 0 ? 'Customer' : 'Supplier'}`}
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Company / Contact Name"
                name="name"
                required
                value={formData.name}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Email Address"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Phone Number"
                name="phone"
                required
                value={formData.phone}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Mailing & Billing Address"
                name="address"
                required
                multiline
                rows={3}
                value={formData.address}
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
            onClick={handleSaveContact}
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
            Save Contact
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Contacts;
