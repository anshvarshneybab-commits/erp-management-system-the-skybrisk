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
  Divider,
  IconButton,
} from '@mui/material';
import { PictureAsPdf, CheckCircle, Info } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';
import { toast } from 'react-toastify';

const Invoices = () => {
  const { user } = useAuth();
  const isSalesOrAdmin = ['Admin', 'Sales'].includes(user?.role);

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [open, setOpen] = useState(false);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/invoices');
      if (res.data.success) {
        setInvoices(res.data.invoices);
      }
    } catch (error) {
      toast.error('Error fetching invoices');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const handleOpenDialog = async (invoiceId) => {
    try {
      const res = await axios.get(`/invoices/${invoiceId}`);
      if (res.data.success) {
        setSelectedInvoice(res.data.invoice);
        setOpen(true);
      }
    } catch (error) {
      toast.error('Failed to load invoice details');
      console.error(error);
    }
  };

  const handleCloseDialog = () => {
    setOpen(false);
    setSelectedInvoice(null);
  };

  const handleTogglePaidStatus = async (invoiceId, currentStatus) => {
    try {
      const nextStatus = currentStatus === 'Paid' ? 'Unpaid' : 'Paid';
      const res = await axios.put(`/invoices/${invoiceId}/status`, { status: nextStatus });
      if (res.data.success) {
        toast.success(`Invoice status updated to ${nextStatus}`);
        fetchInvoices();
        if (selectedInvoice && selectedInvoice._id === invoiceId) {
          setSelectedInvoice({ ...selectedInvoice, status: nextStatus });
        }
      }
    } catch (error) {
      toast.error('Failed to change payment status');
      console.error(error);
    }
  };

  // PDF Download using jsPDF
  const handleDownloadPdf = (invoice) => {
    if (!invoice) return;

    try {
      const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      });

      // Colors
      const primaryColor = '#0f172a';
      const secondaryColor = '#38bdf8';
      const textColor = '#334155';
      const lightBg = '#f8fafc';

      // Title & Corporate Header
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(0, 0, 210, 40, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.text('SKYBRISK ERP SOLUTIONS', 15, 18);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text('123 Innovation Boulevard, Suite A, New York, NY', 15, 26);
      doc.text('Email: accounts@skybrisk.com | Phone: +1-800-SKY-BRISK', 15, 32);

      // Invoice metadata (Top Right inside header)
      doc.setTextColor(56, 189, 248); // sky-400
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('INVOICE', 155, 16);

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Invoice No: ${invoice.invoiceNumber}`, 155, 22);
      doc.text(`Status: ${invoice.status}`, 155, 28);

      // Customer Info Section
      doc.setTextColor(primaryColor);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('BILL TO:', 15, 55);

      const customer = invoice.salesOrder?.customer;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(textColor);
      doc.text(customer?.name || 'Valued Customer', 15, 62);
      doc.text(`Email: ${customer?.email || 'N/A'}`, 15, 68);
      doc.text(`Phone: ${customer?.phone || 'N/A'}`, 15, 74);
      doc.text(`Address: ${customer?.address || 'N/A'}`, 15, 80, { maxWidth: 100 });

      // Invoice Dates (Middle Right)
      doc.setTextColor(primaryColor);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(`Issue Date:`, 140, 62);
      doc.text(`Due Date:`, 140, 68);
      doc.text(`Sales Order Ref:`, 140, 74);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(textColor);
      doc.text(new Date(invoice.issueDate).toLocaleDateString(), 170, 62);
      doc.text(new Date(invoice.dueDate).toLocaleDateString(), 170, 68);
      doc.text(invoice.salesOrder?._id?.slice(-6).toUpperCase() || 'N/A', 170, 74);

      // Table Header
      let y = 100;
      doc.setFillColor(241, 245, 249); // slate-100
      doc.rect(15, y, 180, 8, 'F');

      doc.setTextColor(primaryColor);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text('Description / Item', 18, y + 5);
      doc.text('Quantity', 115, y + 5, { align: 'right' });
      doc.text('Unit Price', 150, y + 5, { align: 'right' });
      doc.text('Total Amount', 190, y + 5, { align: 'right' });

      // Table Body
      y += 8;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(textColor);
      
      const items = invoice.salesOrder?.products || [];
      items.forEach((item, index) => {
        y += 8;
        // Check page overflow
        if (y > 260) {
          doc.addPage();
          y = 20;
        }

        doc.text(item.product?.title || 'Unknown Product', 18, y);
        doc.text(item.quantity.toString(), 115, y, { align: 'right' });
        doc.text(`$${item.price.toFixed(2)}`, 150, y, { align: 'right' });
        doc.text(`$${(item.price * item.quantity).toFixed(2)}`, 190, y, { align: 'right' });

        // Small divider line between rows
        doc.setDrawColor(226, 232, 240);
        doc.line(15, y + 2, 195, y + 2);
        y += 2;
      });

      // Total Calculations
      y += 12;
      doc.setFillColor(248, 250, 252);
      doc.rect(120, y, 75, 20, 'F');

      doc.setTextColor(primaryColor);
      doc.setFont('helvetica', 'bold');
      doc.text('Subtotal:', 125, y + 6);
      doc.text('Invoice Total:', 125, y + 14);

      doc.setFont('helvetica', 'normal');
      doc.text(`$${invoice.totalPrice.toFixed(2)}`, 190, y + 6, { align: 'right' });
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(16, 185, 129); // green
      doc.text(`$${invoice.totalPrice.toFixed(2)}`, 190, y + 14, { align: 'right' });

      // Terms & Conditions / Footer
      doc.setTextColor(primaryColor);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('TERMS & CONDITIONS', 15, y + 30);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('1. Please quote Invoice Number on all bank transfers.', 15, y + 35);
      doc.text('2. Payments are due within terms defined on this invoice.', 15, y + 39);
      doc.text('3. Thank you for your business!', 15, y + 43);

      doc.save(`Invoice_${invoice.invoiceNumber}.pdf`);
      toast.success('Invoice PDF downloaded successfully!');
    } catch (err) {
      toast.error('Error generating PDF file');
      console.error(err);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e293b' }}>
          Sales Billing Invoices
        </Typography>
      </Box>

      {/* Invoices List */}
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
                  <TableCell sx={{ fontWeight: 'bold' }}>Invoice Serial</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Customer</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Issue Date</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Due Date</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="right">Amount</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="center">Payment Status</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }} align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv._id} hover>
                    <TableCell sx={{ fontWeight: '700', color: '#0f172a' }}>{inv.invoiceNumber}</TableCell>
                    <TableCell>{inv.salesOrder?.customer?.name || 'Customer'}</TableCell>
                    <TableCell>{new Date(inv.issueDate).toLocaleDateString()}</TableCell>
                    <TableCell>{new Date(inv.dueDate).toLocaleDateString()}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>${inv.totalPrice?.toFixed(2) ?? '0.00'}</TableCell>
                    <TableCell align="center">
                      <Chip
                        label={inv.status}
                        color={inv.status === 'Paid' ? 'success' : 'error'}
                        size="small"
                        sx={{ fontWeight: 'bold', textTransform: 'uppercase', fontSize: '0.7rem' }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton onClick={() => handleOpenDialog(inv._id)} color="primary" size="small" title="View Specifications">
                        <Info />
                      </IconButton>
                      <IconButton onClick={() => handleDownloadPdf(inv)} color="secondary" size="small" title="Download PDF">
                        <PictureAsPdf />
                      </IconButton>
                      {isSalesOrAdmin && (
                        <IconButton
                          onClick={() => handleTogglePaidStatus(inv._id, inv.status)}
                          color={inv.status === 'Paid' ? 'warning' : 'success'}
                          size="small"
                          title={inv.status === 'Paid' ? 'Mark as Unpaid' : 'Mark as Paid'}
                        >
                          <CheckCircle />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {invoices.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 6, color: '#64748b' }}>
                      No invoices generated yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Invoice Detail Dialog */}
      <Dialog open={open} onClose={handleCloseDialog} fullWidth maxWidth="sm" sx={{ '& .MuiDialog-paper': { borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 'bold', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            Invoice Specifications
          </Typography>
          {selectedInvoice && (
            <Chip
              label={selectedInvoice.status}
              color={selectedInvoice.status === 'Paid' ? 'success' : 'error'}
              size="small"
              sx={{ fontWeight: 'bold' }}
            />
          )}
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {selectedInvoice && (
            <Box>
              <Typography variant="subtitle2" sx={{ color: '#64748b', mb: 0.5 }}>Invoice Serial</Typography>
              <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>{selectedInvoice.invoiceNumber}</Typography>

              <Typography variant="subtitle2" sx={{ color: '#64748b', mb: 0.5 }}>Customer Name</Typography>
              <Typography variant="body1" sx={{ fontWeight: '600', mb: 2 }}>{selectedInvoice.salesOrder?.customer?.name}</Typography>

              <Typography variant="subtitle2" sx={{ color: '#64748b', mb: 0.5 }}>Mailing & Billing Address</Typography>
              <Typography variant="body2" sx={{ mb: 3 }}>{selectedInvoice.salesOrder?.customer?.address}</Typography>

              <Divider sx={{ mb: 2 }} />

              <Typography variant="subtitle2" sx={{ color: '#64748b', mb: 1 }}>Item Breakdown</Typography>
              <Table size="small" sx={{ mb: 3 }}>
                <TableHead sx={{ bgcolor: '#f8fafc' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold' }}>Item Description</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>Qty</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>Subtotal</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {selectedInvoice.salesOrder?.products?.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{item.product?.title || 'Unknown Item'}</TableCell>
                      <TableCell align="right">{item.quantity}</TableCell>
                      <TableCell align="right">${(item.price * item.quantity).toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell colSpan={2} sx={{ fontWeight: 'bold' }}>Total Due</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold', color: '#10b981' }}>${selectedInvoice.totalPrice?.toFixed(2) ?? '0.00'}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, borderTop: '1px solid #f1f5f9' }}>
          <Button onClick={handleCloseDialog} sx={{ textTransform: 'none', color: '#64748b' }}>
            Close
          </Button>
          {selectedInvoice && (
            <Button
              variant="contained"
              startIcon={<PictureAsPdf />}
              onClick={() => handleDownloadPdf(selectedInvoice)}
              sx={{
                bgcolor: '#38bdf8',
                color: '#0f172a',
                fontWeight: 'bold',
                textTransform: 'none',
                borderRadius: '8px',
                '&:hover': { bgcolor: '#0ea5e9' },
              }}
            >
              Export PDF
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Invoices;
