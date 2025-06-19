import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Typography, Box, Button, Grid, Card, CardContent,
  Tabs, Tab, CircularProgress, Snackbar, Alert, Divider,
  List, ListItem, ListItemText, ListItemAvatar, Avatar, ListItemSecondaryAction,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Switch, FormControlLabel, FormControl, InputLabel, Select, MenuItem,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  CheckCircle as CheckCircleIcon,
  ArrowBack as ArrowBackIcon,
  AttachMoney as MoneyIcon,
  Restaurant as RestaurantIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { houseExpenseService, houseService } from '../services/api';
import { format } from 'date-fns';

const HouseExpenses = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [house, setHouse] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [addExpenseDialogOpen, setAddExpenseDialogOpen] = useState(false);
  const [newExpense, setNewExpense] = useState({
    amount: '',
    description: '',
    is_meal: false,
    expense_date: format(new Date(), 'yyyy-MM-dd')
  });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    fetchHouseDetails();
    fetchExpenses();
  }, [id]);

  const fetchHouseDetails = async () => {
    try {
      const response = await houseService.getHouse(id);
      setHouse(response);
      
      // Check if current user is admin
      const currentUserMember = response.members?.find(m => m.user_id === user.id);
      setIsAdmin(currentUserMember?.is_admin || false);
    } catch (err) {
      console.error('Error fetching house details:', err);
      setError('Failed to load house details');
    }
  };

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const response = await houseExpenseService.getExpenses(id);
      setExpenses(response);
      setError(null);
    } catch (err) {
      console.error('Error fetching expenses:', err);
      setError('Failed to load expenses');
      setSnackbar({
        open: true,
        message: 'Failed to load expenses',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = async () => {
    try {
      if (!newExpense.amount || isNaN(parseFloat(newExpense.amount)) || parseFloat(newExpense.amount) <= 0) {
        setSnackbar({
          open: true,
          message: 'Please enter a valid amount',
          severity: 'error'
        });
        return;
      }

      setLoading(true);
      await houseExpenseService.createExpense(id, newExpense);
      setAddExpenseDialogOpen(false);
      setNewExpense({
        amount: '',
        description: '',
        is_meal: false,
        expense_date: format(new Date(), 'yyyy-MM-dd')
      });
      setSnackbar({
        open: true,
        message: 'Expense added successfully',
        severity: 'success'
      });
      
      // Refresh expenses list
      fetchExpenses();
    } catch (err) {
      console.error('Error adding expense:', err);
      setSnackbar({
        open: true,
        message: 'Failed to add expense',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApproveExpense = async (expenseId) => {
    try {
      setLoading(true);
      await houseExpenseService.approveExpense(id, expenseId);
      setSnackbar({
        open: true,
        message: 'Expense approved successfully',
        severity: 'success'
      });
      
      // Refresh expenses list
      fetchExpenses();
    } catch (err) {
      console.error('Error approving expense:', err);
      setSnackbar({
        open: true,
        message: 'Failed to approve expense',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      if (!window.confirm('Are you sure you want to delete this expense?')) {
        return;
      }

      setLoading(true);
      await houseExpenseService.deleteExpense(id, expenseId);
      setSnackbar({
        open: true,
        message: 'Expense deleted successfully',
        severity: 'success'
      });
      
      // Refresh expenses list
      fetchExpenses();
    } catch (err) {
      console.error('Error deleting expense:', err);
      setSnackbar({
        open: true,
        message: 'Failed to delete expense',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const formatDate = (dateString) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy');
    } catch (e) {
      return dateString;
    }
  };

  const getExpenseCreator = (expense) => {
    return expense.creator?.name || 'Unknown';
  };

  if (loading && !house && expenses.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="center" my={8}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box display="flex" alignItems="center" mb={3}>
        <Button 
          startIcon={<ArrowBackIcon />} 
          onClick={() => navigate(`/houses/${id}`)}
          sx={{ mr: 2 }}
        >
          Back
        </Button>
        <Typography variant="h4" component="h1">
          House Expenses
        </Typography>
      </Box>

      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h6">
          {house?.name || 'Loading...'}
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={() => setAddExpenseDialogOpen(true)}
        >
          Add Expense
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <TableContainer component={Paper} variant="outlined">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Description</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Created By</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {expenses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  <Box py={3}>
                    <Typography variant="body1" color="text.secondary">
                      No expenses found
                    </Typography>
                    <Button
                      variant="outlined"
                      startIcon={<AddIcon />}
                      onClick={() => setAddExpenseDialogOpen(true)}
                      sx={{ mt: 2 }}
                    >
                      Add First Expense
                    </Button>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              expenses.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>{formatDate(expense.expense_date)}</TableCell>
                  <TableCell>{expense.description || '-'}</TableCell>
                  <TableCell>${parseFloat(expense.amount).toFixed(2)}</TableCell>
                  <TableCell>
                    {expense.is_meal ? (
                      <Chip 
                        icon={<RestaurantIcon />} 
                        label="Meal" 
                        color="secondary" 
                        size="small" 
                        variant="outlined" 
                      />
                    ) : (
                      <Chip 
                        icon={<MoneyIcon />} 
                        label="Non-meal" 
                        color="primary" 
                        size="small" 
                        variant="outlined" 
                      />
                    )}
                  </TableCell>
                  <TableCell>{getExpenseCreator(expense)}</TableCell>
                  <TableCell>
                    {expense.is_approved ? (
                      <Chip 
                        icon={<CheckCircleIcon />} 
                        label="Approved" 
                        color="success" 
                        size="small" 
                      />
                    ) : (
                      <Chip 
                        label="Pending" 
                        color="warning" 
                        size="small" 
                      />
                    )}
                  </TableCell>
                  <TableCell align="right">
                    {isAdmin && !expense.is_approved && (
                      <IconButton 
                        color="success" 
                        size="small" 
                        onClick={() => handleApproveExpense(expense.id)}
                        title="Approve"
                        sx={{ mr: 1 }}
                      >
                        <CheckCircleIcon />
                      </IconButton>
                    )}
                    {(isAdmin || (!expense.is_approved && expense.created_by === user.id)) && (
                      <IconButton 
                        color="error" 
                        size="small" 
                        onClick={() => handleDeleteExpense(expense.id)}
                        title="Delete"
                      >
                        <DeleteIcon />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add Expense Dialog */}
      <Dialog open={addExpenseDialogOpen} onClose={() => setAddExpenseDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Expense</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                label="Amount"
                type="number"
                fullWidth
                value={newExpense.amount}
                onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                InputProps={{ inputProps: { min: 0, step: 0.01 } }}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Description"
                fullWidth
                value={newExpense.description}
                onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Date"
                type="date"
                fullWidth
                value={newExpense.expense_date}
                onChange={(e) => setNewExpense({ ...newExpense, expense_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={newExpense.is_meal}
                    onChange={(e) => setNewExpense({ ...newExpense, is_meal: e.target.checked })}
                  />
                }
                label="This is a meal expense"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddExpenseDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleAddExpense} 
            variant="contained" 
            color="primary"
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Add Expense'}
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

export default HouseExpenses; 