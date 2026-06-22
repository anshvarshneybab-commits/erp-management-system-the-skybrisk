import React, { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { Box, Typography, TextField, Button, InputAdornment, IconButton, Alert, Link, Card, CardContent } from '@mui/material';
import { Email, Lock, Visibility, VisibilityOff, Business } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const fieldSx = {
  '& label': { color: '#64748b' },
  '& label.Mui-focused': { color: '#38bdf8' },
  '& .MuiOutlinedInput-root': {
    color: '#f1f5f9',
    '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
    '&:hover fieldset': { borderColor: 'rgba(56,189,248,0.4)' },
    '&.Mui-focused fieldset': { borderColor: '#38bdf8' },
  },
};

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError('Please fill in all fields'); return; }
    try {
      setError(''); setLoading(true);
      const res = await login(email, password);
      if (res.success) { toast.success('Logged in!'); navigate('/dashboard'); }
      else setError(res.message);
    } catch { setError('Unexpected error'); }
    finally { setLoading(false); }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)', p: 2 }}>
      <Card sx={{ width: '100%', maxWidth: 460, borderRadius: '16px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', border: '1px solid rgba(56,189,248,0.15)', bgcolor: 'rgba(15,23,42,0.95)', color: '#fff' }}>
        <CardContent sx={{ p: { xs: 4, sm: 5 } }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 4 }}>
            <Box sx={{ width: 64, height: 64, borderRadius: '16px', bgcolor: '#38bdf8', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
              <Business sx={{ color: '#0f172a', fontSize: 36 }} />
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#f8fafc' }}>Skybrisk ERP</Typography>
            <Typography variant="body2" sx={{ color: '#94a3b8', mt: 0.5 }}>Sign in to manage your business</Typography>
          </Box>
          {error && <Alert severity="error" sx={{ mb: 3, borderRadius: '8px', bgcolor: 'rgba(239,68,68,0.1)', color: '#fca5a5' }}>{error}</Alert>}
          <Box component="form" onSubmit={handleSubmit} noValidate>
            <TextField margin="normal" required fullWidth id="email" label="Email Address" name="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)}
              InputProps={{ startAdornment: (<InputAdornment position="start"><Email sx={{ color: '#64748b' }} /></InputAdornment>) }} sx={fieldSx} />
            <TextField margin="normal" required fullWidth name="password" label="Password" type={showPassword ? 'text' : 'password'} id="password" value={password} onChange={(e) => setPassword(e.target.value)}
              InputProps={{
                startAdornment: (<InputAdornment position="start"><Lock sx={{ color: '#64748b' }} /></InputAdornment>),
                endAdornment: (<InputAdornment position="end"><IconButton onClick={() => setShowPassword(!showPassword)} edge="end" sx={{ color: '#64748b' }}>{showPassword ? <VisibilityOff /> : <Visibility />}</IconButton></InputAdornment>)
              }} sx={fieldSx} />
            <Button type="submit" fullWidth variant="contained" disabled={loading}
              sx={{ mt: 3, mb: 2, py: 1.5, borderRadius: '10px', bgcolor: '#38bdf8', color: '#0f172a', fontWeight: 800, fontSize: '1rem', textTransform: 'none', '&:hover': { bgcolor: '#0ea5e9' } }}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                No account? <Link component={RouterLink} to="/register" sx={{ color: '#38bdf8', fontWeight: 'bold', textDecoration: 'none' }}>Register here</Link>
              </Typography>
            </Box>
          </Box>
          <Box sx={{ mt: 3, p: 2, bgcolor: 'rgba(56,189,248,0.05)', borderRadius: '8px', border: '1px dashed rgba(56,189,248,0.2)' }}>
            <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 0.5, fontWeight: 700 }}>Demo Accounts:</Typography>
            <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block' }}>admin@erp.com / admin123 | sales@erp.com / sales123</Typography>
            <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block' }}>purchase@erp.com / purchase123 | inventory@erp.com / inventory123</Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Login;
