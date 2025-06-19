import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Typography, Box, Button, Grid, Card, CardContent,
  CircularProgress, Snackbar, Alert, Divider,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Paper, List, ListItem, ListItemText, ListItemAvatar,
  Avatar, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  FormControl, InputLabel, Select, MenuItem
} from '@mui/material';
import {
  Add as AddIcon,
  ArrowBack as ArrowBackIcon,
  AccountBalance as AccountBalanceIcon,
  Payment as PaymentIcon,
  ArrowForward as ArrowForwardIcon,
  PersonAdd as PersonAddIcon,
  Edit as EditIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { balanceService, houseService } from '../services/api';
import { format } from 'date-fns';

const HouseBalance = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [house, setHouse] = useState(null);
  const [balances, setBalances] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [addPaymentDialogOpen, setAddPaymentDialogOpen] = useState(false);
  const [adjustBalanceDialogOpen, setAdjustBalanceDialogOpen] = useState(false);
  const [newPayment, setNewPayment] = useState({
    amount: '',
    description: '',
    to_user_id: ''
  });
  const [balanceAdjustment, setBalanceAdjustment] = useState({
    user_id: '',
    amount: '',
    description: ''
  });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    fetchHouseDetails();
    fetchBalances();
    fetchTransactions();
    
    // Auto-refresh removed - only fetch data when component mounts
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

  const fetchBalances = async (forceRecalculate = false) => {
    try {
      setLoading(true);
      console.log(`Fetching balances for house: ${id}, forceRecalculate: ${forceRecalculate}`);
      
      // Use the updated getBalances with forceRecalculate parameter
      const response = await balanceService.getBalances(id, forceRecalculate);
      console.log('Raw balance response:', response);
      
      if (response && response.member_balances && response.member_balances.length > 0) {
        // Deep clone the response to prevent any unintentional modifications
        let balanceData = JSON.parse(JSON.stringify(response.member_balances));
        console.log('Cloned balance data before setting state:', balanceData);
        
        // IMPORTANT: Check if any member balances are incorrectly set to 0
        // This fixes a cross-user viewing bug where other members' balances show as 0
        if (response.detailed_balances && Array.isArray(response.detailed_balances)) {
          const detailedBalances = response.detailed_balances;
          console.log('Checking all member balances for zeroing issues');
          
          // Fix all balances, not just the current user's
          balanceData.forEach(member => {
            // If a member's balance is 0, check the detailed balances
            if (member.balance === 0) {
              const detailedMember = detailedBalances.find(d => d.user_id === member.user_id);
              if (detailedMember && detailedMember.balance !== 0) {
                console.log(`Fixed ${member.name}'s balance from 0 to ${detailedMember.balance}`);
                member.balance = detailedMember.balance;
              }
            }
          });
        }
        
        // Store balances directly without further manipulation
        setBalances(balanceData);
        setError(null);
      } else {
        console.log('Invalid balance data, will try recalculation');
        await handleSilentRecalculate();
      }
    } catch (err) {
      console.error('Error fetching balances:', err);
      setError('Failed to load balances');
      
      // Try to recover with recalculation
      await handleSilentRecalculate();
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async () => {
    try {
      const response = await balanceService.getTransactions(id);
      setTransactions(response);
    } catch (err) {
      console.error('Error fetching transactions:', err);
    }
  };

  const handleAddPayment = async () => {
    try {
      if (!newPayment.amount || isNaN(parseFloat(newPayment.amount)) || parseFloat(newPayment.amount) <= 0) {
        setSnackbar({
          open: true,
          message: 'Please enter a valid amount',
          severity: 'error'
        });
        return;
      }

      if (!newPayment.to_user_id) {
        setSnackbar({
          open: true,
          message: 'Please select a recipient',
          severity: 'error'
        });
        return;
      }

      setLoading(true);
      await balanceService.createPayment(id, newPayment);
      setAddPaymentDialogOpen(false);
      setNewPayment({
        amount: '',
        description: '',
        to_user_id: ''
      });
      setSnackbar({
        open: true,
        message: 'Payment recorded successfully',
        severity: 'success'
      });
      
      // Refresh data
      fetchBalances();
      fetchTransactions();
    } catch (err) {
      console.error('Error adding payment:', err);
      setSnackbar({
        open: true,
        message: 'Failed to record payment',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAdjustBalance = async () => {
    try {
      if (!balanceAdjustment.user_id) {
        setSnackbar({
          open: true,
          message: 'Please select a member',
          severity: 'error'
        });
        return;
      }

      if (!balanceAdjustment.amount || isNaN(parseFloat(balanceAdjustment.amount))) {
        setSnackbar({
          open: true,
          message: 'Please enter a valid amount',
          severity: 'error'
        });
        return;
      }

      setLoading(true);
      await balanceService.adjustBalance(id, balanceAdjustment);
      setAdjustBalanceDialogOpen(false);
      setBalanceAdjustment({
        user_id: '',
        amount: '',
        description: ''
      });
      setSnackbar({
        open: true,
        message: 'Balance adjusted successfully',
        severity: 'success'
      });
      
      // Refresh data
      fetchBalances();
      fetchTransactions();
    } catch (err) {
      console.error('Error adjusting balance:', err);
      setSnackbar({
        open: true,
        message: 'Failed to adjust balance',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRecalculateBalances = async () => {
    try {
      setLoading(true);
      console.log('Manually recalculating balances for house:', id);
      
      // Force recalculation by passing true to fetchBalances
      await fetchBalances(true);
      
      setSnackbar({
        open: true,
        message: 'Balances recalculated successfully',
        severity: 'success'
      });
      
      // Fetch transactions to keep them up to date
      fetchTransactions();
    } catch (err) {
      console.error('Error recalculating balances:', err);
      setSnackbar({
        open: true,
        message: 'Failed to recalculate balances',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  // Silent recalculation without UI feedback
  const handleSilentRecalculate = async () => {
    try {
      console.log('Silently recalculating balances');
      const response = await balanceService.recalculateBalances(id);
      
      if (response && response.members) {
        console.log('Recalculation successful, using new data');
        setBalances(response.members);
        setError(null);
      }
    } catch (err) {
      console.error('Silent recalculation failed:', err);
      setSnackbar({
        open: true,
        message: 'Failed to load balance data',
        severity: 'error'
      });
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const formatDate = (dateString) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy h:mm a');
    } catch (e) {
      return dateString;
    }
  };

  const formatCurrency = (amount) => {
    return parseFloat(amount).toFixed(2);
  };

  const getUserName = (userId) => {
    const member = house?.members?.find(m => m.user_id === userId);
    return member?.users?.name || 'Unknown';
  };

  const getTransactionTypeLabel = (type) => {
    switch (type) {
      case 'expense':
        return 'Expense';
      case 'payment':
        return 'Payment';
      case 'adjustment':
        return 'Adjustment';
      default:
        return type;
    }
  };

  const getTransactionTypeColor = (type) => {
    switch (type) {
      case 'expense':
        return 'error';
      case 'payment':
        return 'success';
      case 'adjustment':
        return 'warning';
      default:
        return 'default';
    }
  };

  if (loading && !house && balances.length === 0) {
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
        <IconButton onClick={() => navigate(`/houses/${id}`)} sx={{ mr: 2 }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" component="h1" gutterBottom sx={{ flexGrow: 1 }}>
          Balance & Settlements
        </Typography>
        {house && (
          <Typography variant="h6" color="text.secondary">
            {house.name}
          </Typography>
        )}
      </Box>

      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h6">
          {house?.name || 'Loading...'}
        </Typography>
        <Box>
          <Button
            variant="contained"
            color="primary"
            startIcon={<PaymentIcon />}
            onClick={() => setAddPaymentDialogOpen(true)}
            sx={{ mr: 2 }}
          >
            Record Payment
          </Button>
          {isAdmin && (
            <Box>
              <Button
                variant="outlined"
                color="primary"
                startIcon={<RefreshIcon />}
                onClick={handleRecalculateBalances}
                sx={{ mr: 1 }}
                disabled={loading}
              >
                Recalculate
              </Button>
              <Button
                variant="outlined"
                color="primary"
                startIcon={<EditIcon />}
                onClick={() => setAdjustBalanceDialogOpen(true)}
              >
                Adjust Balance
              </Button>
            </Box>
          )}
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Member Balances
            </Typography>
            <Divider sx={{ mb: 2 }} />
            
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Member</TableCell>
                    <TableCell align="right">Balance</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {balances.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={2} align="center">
                        <Box py={2}>
                          <Typography variant="body2" color="text.secondary">
                            No balance information available
                          </Typography>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ) : (
                    balances.map((balance) => (
                      <TableRow key={balance.user_id}>
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            <Avatar sx={{ mr: 1, width: 32, height: 32 }}>
                              {getUserName(balance.user_id).charAt(0)}
                            </Avatar>
                            <Typography>
                              {getUserName(balance.user_id)}
                              {balance.user_id === user.id && ' (You)'}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="right">
                          <Typography
                            color={parseFloat(balance.balance) >= 0 ? 'success.main' : 'error.main'}
                            fontWeight="bold"
                          >
                            ${formatCurrency(balance.balance)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Recent Transactions
            </Typography>
            <Divider sx={{ mb: 2 }} />
            
            <List sx={{ maxHeight: 400, overflow: 'auto' }}>
              {transactions.length === 0 ? (
                <Box py={2} textAlign="center">
                  <Typography variant="body2" color="text.secondary">
                    No transactions available
                  </Typography>
                </Box>
              ) : (
                transactions.map((transaction) => (
                  <ListItem key={transaction.id} divider>
                    <ListItemAvatar>
                      <Avatar>
                        <AccountBalanceIcon />
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body1">
                            {transaction.description || getTransactionTypeLabel(transaction.type)}
                          </Typography>
                          <Typography 
                            variant="body1" 
                            color={transaction.amount >= 0 ? 'success.main' : 'error.main'}
                            fontWeight="bold"
                          >
                            ${formatCurrency(Math.abs(transaction.amount))}
                          </Typography>
                        </Box>
                      }
                      secondary={
                        <Box>
                          <Box display="flex" justifyContent="space-between">
                            <Typography variant="body2" color="text.secondary">
                              {formatDate(transaction.created_at)}
                            </Typography>
                            <Chip 
                              label={getTransactionTypeLabel(transaction.type)} 
                              color={getTransactionTypeColor(transaction.type)}
                              size="small"
                            />
                          </Box>
                          {transaction.type === 'payment' && (
                            <Box display="flex" alignItems="center" mt={0.5}>
                              <Typography variant="body2" color="text.secondary">
                                {getUserName(transaction.from_user_id)}
                              </Typography>
                              <ArrowForwardIcon sx={{ mx: 1, fontSize: 16 }} />
                              <Typography variant="body2" color="text.secondary">
                                {getUserName(transaction.to_user_id)}
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      }
                    />
                  </ListItem>
                ))
              )}
            </List>
          </Paper>
        </Grid>
      </Grid>

      {/* Add Payment Dialog */}
      <Dialog open={addPaymentDialogOpen} onClose={() => setAddPaymentDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Record Payment</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                select
                label="Pay To"
                fullWidth
                value={newPayment.to_user_id}
                onChange={(e) => setNewPayment({ ...newPayment, to_user_id: e.target.value })}
                required
              >
                <MenuItem value="">-- Select a member --</MenuItem>
                {house?.members?.filter(m => m.user_id !== user.id).map((member) => (
                  <MenuItem key={member.user_id} value={member.user_id}>
                    {member.users?.name || 'Unknown'}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Amount"
                type="number"
                fullWidth
                value={newPayment.amount}
                onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })}
                InputProps={{ inputProps: { min: 0, step: 0.01 } }}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Description (Optional)"
                fullWidth
                value={newPayment.description}
                onChange={(e) => setNewPayment({ ...newPayment, description: e.target.value })}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddPaymentDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleAddPayment} 
            variant="contained" 
            color="primary"
            disabled={loading || !newPayment.to_user_id || !newPayment.amount}
          >
            {loading ? <CircularProgress size={24} /> : 'Record Payment'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Adjust Balance Dialog */}
      <Dialog open={adjustBalanceDialogOpen} onClose={() => setAdjustBalanceDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Adjust Balance</DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2, mt: 1 }}>
            This action will manually adjust a member's balance. Use with caution.
          </Alert>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                select
                label="Member"
                fullWidth
                value={balanceAdjustment.user_id}
                onChange={(e) => setBalanceAdjustment({ ...balanceAdjustment, user_id: e.target.value })}
                required
              >
                <MenuItem value="">-- Select a member --</MenuItem>
                {house?.members?.map((member) => (
                  <MenuItem key={member.user_id} value={member.user_id}>
                    {member.users?.name || 'Unknown'}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Amount (positive to add, negative to subtract)"
                type="number"
                fullWidth
                value={balanceAdjustment.amount}
                onChange={(e) => setBalanceAdjustment({ ...balanceAdjustment, amount: e.target.value })}
                InputProps={{ inputProps: { step: 0.01 } }}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Reason for adjustment"
                fullWidth
                value={balanceAdjustment.description}
                onChange={(e) => setBalanceAdjustment({ ...balanceAdjustment, description: e.target.value })}
                required
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdjustBalanceDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleAdjustBalance} 
            variant="contained" 
            color="warning"
            disabled={loading || !balanceAdjustment.user_id || !balanceAdjustment.amount || !balanceAdjustment.description}
          >
            {loading ? <CircularProgress size={24} /> : 'Adjust Balance'}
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

export default HouseBalance; 