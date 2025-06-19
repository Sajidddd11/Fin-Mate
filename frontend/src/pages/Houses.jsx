import React, { useState, useEffect } from 'react';
import { 
  Container, Typography, Box, Button, Grid, Card, CardContent, 
  CardActions, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, CircularProgress, Snackbar, Alert, Divider, Chip
} from '@mui/material';
import { Add as AddIcon, Home as HomeIcon, Person as PersonIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const Houses = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [houses, setHouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newHouse, setNewHouse] = useState({ name: '', address: '' });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    fetchHouses();
  }, []);

  const fetchHouses = async () => {
    try {
      setLoading(true);
      const response = await api.get('/houses');
      setHouses(response.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching houses:', err);
      setError('Failed to load houses. Please try again.');
      setSnackbar({
        open: true,
        message: 'Failed to load houses',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateHouse = async () => {
    try {
      if (!newHouse.name.trim()) {
        setSnackbar({
          open: true,
          message: 'House name is required',
          severity: 'error'
        });
        return;
      }

      setLoading(true);
      const response = await api.post('/houses', newHouse);
      setHouses([response.data, ...houses]);
      setCreateDialogOpen(false);
      setNewHouse({ name: '', address: '' });
      setSnackbar({
        open: true,
        message: 'House created successfully',
        severity: 'success'
      });
    } catch (err) {
      console.error('Error creating house:', err);
      setSnackbar({
        open: true,
        message: 'Failed to create house',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleViewHouse = (houseId) => {
    navigate(`/houses/${houseId}`);
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1" gutterBottom>
          Bachelor Houses
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={() => setCreateDialogOpen(true)}
        >
          Create House
        </Button>
      </Box>

      {loading && houses.length === 0 ? (
        <Box display="flex" justifyContent="center" my={4}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error" sx={{ my: 2 }}>
          {error}
        </Alert>
      ) : houses.length === 0 ? (
        <Card variant="outlined" sx={{ textAlign: 'center', py: 4 }}>
          <CardContent>
            <HomeIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              No Houses Found
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Create a new house to start managing expenses with your roommates.
            </Typography>
          </CardContent>
          <CardActions sx={{ justifyContent: 'center' }}>
            <Button 
              variant="contained" 
              color="primary"
              startIcon={<AddIcon />}
              onClick={() => setCreateDialogOpen(true)}
            >
              Create House
            </Button>
          </CardActions>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {houses.map((house) => (
            <Grid item xs={12} md={6} lg={4} key={house.id}>
              <Card 
                variant="outlined" 
                sx={{ 
                  height: '100%', 
                  display: 'flex', 
                  flexDirection: 'column',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: 3
                  }
                }}
              >
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography variant="h5" component="h2" gutterBottom>
                    {house.name}
                  </Typography>
                  {house.address && (
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      {house.address}
                    </Typography>
                  )}
                  <Divider sx={{ my: 1.5 }} />
                  <Box display="flex" alignItems="center" mb={1}>
                    <PersonIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                    <Typography variant="body2">
                      {house.members?.length || 0} Members
                    </Typography>
                  </Box>
                  <Box mt={2}>
                    {house.members?.some(m => m.user_id === user.id && m.is_admin) && (
                      <Chip 
                        label="Admin" 
                        size="small" 
                        color="primary" 
                        variant="outlined" 
                        sx={{ mr: 1 }}
                      />
                    )}
                    <Chip 
                      label="Member" 
                      size="small" 
                      color="secondary" 
                      variant="outlined" 
                    />
                  </Box>
                </CardContent>
                <CardActions>
                  <Button 
                    size="small" 
                    color="primary"
                    onClick={() => handleViewHouse(house.id)}
                    fullWidth
                  >
                    View House
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Create House Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New House</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            id="name"
            label="House Name"
            type="text"
            fullWidth
            variant="outlined"
            value={newHouse.name}
            onChange={(e) => setNewHouse({ ...newHouse, name: e.target.value })}
            required
            sx={{ mb: 2, mt: 1 }}
          />
          <TextField
            margin="dense"
            id="address"
            label="House Address (Optional)"
            type="text"
            fullWidth
            variant="outlined"
            value={newHouse.address}
            onChange={(e) => setNewHouse({ ...newHouse, address: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleCreateHouse} 
            variant="contained" 
            color="primary"
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={6000} 
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default Houses; 