import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Paper,
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  FormControl,
  Select,
  MenuItem,
  CircularProgress,
  Chip,
} from '@mui/material';
import { Delete, ManageAccounts } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const AdminUserManagement = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/auth/users');
      if (res.data.success) {
        setUsers(res.data.users);
      }
    } catch (error) {
      toast.error('Failed to load system user accounts');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    if (userId === currentUser._id) {
      toast.error('You cannot change your own role to prevent locking yourself out.');
      return;
    }

    try {
      const res = await axios.put(`/auth/users/${userId}/role`, { role: newRole });
      if (res.data.success) {
        toast.success('User role updated successfully');
        fetchUsers();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error updating user role');
      console.error(error);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (userId === currentUser._id) {
      toast.error('You cannot delete your own account.');
      return;
    }

    if (!window.confirm('Are you sure you want to permanently delete this user account?')) {
      return;
    }

    try {
      const res = await axios.delete(`/auth/users/${userId}`);
      if (res.data.success) {
        toast.success('User account removed');
        fetchUsers();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error removing user');
      console.error(error);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <ManageAccounts sx={{ color: '#38bdf8', fontSize: 32 }} />
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b' }}>
          ERP Staff Access Management
        </Typography>
      </Box>

      {/* Users Table */}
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
                  <TableCell sx={{ fontWeight: 'bold' }}>Staff Name</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Email Address</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Active Role</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Change Role Action</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="center">Delete Account</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user._id} hover>
                    <TableCell sx={{ fontWeight: '700', color: '#1e293b' }}>
                      {user.name} {user._id === currentUser._id && <Chip label="You" size="small" color="primary" sx={{ ml: 1, fontSize: '0.65rem', height: '18px' }} />}
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Chip
                        label={user.role}
                        color={user.role === 'Admin' ? 'primary' : 'secondary'}
                        size="small"
                        sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}
                      />
                    </TableCell>
                    <TableCell>
                      <FormControl size="small" sx={{ minWidth: 140 }}>
                        <Select
                          value={user.role}
                          onChange={(e) => handleRoleChange(user._id, e.target.value)}
                          disabled={user._id === currentUser._id}
                        >
                          <MenuItem value="Admin">Admin</MenuItem>
                          <MenuItem value="Sales">Sales</MenuItem>
                          <MenuItem value="Purchase">Purchase</MenuItem>
                          <MenuItem value="Inventory">Inventory</MenuItem>
                        </Select>
                      </FormControl>
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        onClick={() => handleDeleteUser(user._id)}
                        color="error"
                        size="small"
                        disabled={user._id === currentUser._id}
                      >
                        <Delete />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  );
};

export default AdminUserManagement;
