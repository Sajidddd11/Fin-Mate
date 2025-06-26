import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Typography, Box, Button, Grid, Card, CardContent,
  CircularProgress, Snackbar, Alert, Divider,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Paper, List, ListItem, ListItemText, ListItemAvatar,
  Avatar, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  FormControl, InputLabel, Select, MenuItem, Tabs, Tab
} from '@mui/material';
import {
  Add as AddIcon,
  ArrowBack as ArrowBackIcon,
  AccountBalance as AccountBalanceIcon,
  Payment as PaymentIcon,
  ArrowForward as ArrowForwardIcon,
  PersonAdd as PersonAddIcon,
  Edit as EditIcon,
  Refresh as RefreshIcon,
  TrendingUp as IncomeIcon,
  TrendingDown as ExpenseIcon,
  SwapHoriz as TransferIcon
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
  
  // Transaction dialogs
  const [transactionDialogOpen, setTransactionDialogOpen] = useState(false);
  const [transactionType, setTransactionType] = useState('income'); // 'income', 'expense', 'transfer'
  
  // Transaction form states
  const [incomeData, setIncomeData] = useState({
    user_id: '',
    amount: '',
    description: ''
  });
  
  const [expenseData, setExpenseData] = useState({
    user_id: '',
    amount: '',
    description: ''
  });
  
  const [transferData, setTransferData] = useState({
    from_user_id: '',
    to_user_id: '',
    amount: '',
    description: ''
  });
  
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    fetchHouseDetails();
    fetchBalances();
    fetchTransactions();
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

  const handleAddIncome = async () => {
    try {
      if (!incomeData.user_id) {
        setSnackbar({
          open: true,
          message: 'Please select a member',
          severity: 'error'
        });
        return;
      }

      if (!incomeData.amount || isNaN(parseFloat(incomeData.amount)) || parseFloat(incomeData.amount) <= 0) {
        setSnackbar({
          open: true,
          message: 'Please enter a valid amount',
          severity: 'error'
        });
        return;
      }

      setLoading(true);
      await balanceService.addIncome(id, incomeData);
      setTransactionDialogOpen(false);
      setIncomeData({
        user_id: '',
        amount: '',
        description: ''
      });
      setSnackbar({
        open: true,
        message: 'Income added successfully',
        severity: 'success'
      });
      
      // Refresh data
      fetchBalances();
      fetchTransactions();
    } catch (err) {
      console.error('Error adding income:', err);
      setSnackbar({
        open: true,
        message: 'Failed to add income',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = async () => {
    try {
      if (!expenseData.user_id) {
        setSnackbar({
          open: true,
          message: 'Please select a member',
          severity: 'error'
        });
        return;
      }

      if (!expenseData.amount || isNaN(parseFloat(expenseData.amount)) || parseFloat(expenseData.amount) <= 0) {
        setSnackbar({
          open: true,
          message: 'Please enter a valid amount',
          severity: 'error'
        });
        return;
      }

      setLoading(true);
      await balanceService.addExpense(id, expenseData);
      setTransactionDialogOpen(false);
      setExpenseData({
        user_id: '',
        amount: '',
        description: ''
      });
      setSnackbar({
        open: true,
        message: 'Expense added successfully',
        severity: 'success'
      });
      
      // Refresh data
      fetchBalances();
      fetchTransactions();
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

  const handleTransfer = async () => {
    try {
      if (!transferData.from_user_id || !transferData.to_user_id) {
        setSnackbar({
          open: true,
          message: 'Please select source and destination members',
          severity: 'error'
        });
        return;
      }

      if (transferData.from_user_id === transferData.to_user_id) {
        setSnackbar({
          open: true,
          message: 'Source and destination cannot be the same member',
          severity: 'error'
        });
        return;
      }

      if (!transferData.amount || isNaN(parseFloat(transferData.amount)) || parseFloat(transferData.amount) <= 0) {
        setSnackbar({
          open: true,
          message: 'Please enter a valid amount',
          severity: 'error'
        });
        return;
      }

      setLoading(true);
      await balanceService.transferAmount(id, transferData);
      setTransactionDialogOpen(false);
      setTransferData({
        from_user_id: '',
        to_user_id: '',
        amount: '',
        description: ''
      });
      setSnackbar({
        open: true,
        message: 'Transfer completed successfully',
        severity: 'success'
      });
      
      // Refresh data
      fetchBalances();
      fetchTransactions();
    } catch (err) {
      console.error('Error making transfer:', err);
      setSnackbar({
        open: true,
        message: 'Failed to complete transfer',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitTransaction = () => {
    switch (transactionType) {
      case 'income':
        handleAddIncome();
        break;
      case 'expense':
        handleAddExpense();
        break;
      case 'transfer':
        handleTransfer();
        break;
      default:
        break;
    }
  };

  const handleOpenTransactionDialog = (type) => {
    setTransactionType(type);
    setTransactionDialogOpen(true);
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
      case 'income':
        return 'Income';
      case 'expense':
        return 'Expense';
      case 'transfer':
        return 'Transfer';
      case 'adjustment':
        return 'Adjustment';
      case 'payment':
        return 'Payment';
      default:
        return type;
    }
  };

  const getTransactionTypeColor = (type) => {
    switch (type) {
      case 'income':
        return 'success';
      case 'expense':
        return 'error';
      case 'transfer':
        return 'info';
      case 'adjustment':
        return 'warning';
      case 'payment':
        return 'success';
      default:
        return 'default';
    }
  };

  const getTransactionTypeIcon = (type) => {
    switch (type) {
      case 'income':
        return <IncomeIcon />;
      case 'expense':
        return <ExpenseIcon />;
      case 'transfer':
        return <TransferIcon />;
      case 'payment':
        return <PaymentIcon />;
      case 'adjustment':
        return <EditIcon />;
      default:
        return <AccountBalanceIcon />;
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
          {isAdmin && (
            <>
              <Button
                variant="contained"
                color="success"
                startIcon={<IncomeIcon />}
                onClick={() => handleOpenTransactionDialog('income')}
                sx={{ mr: 1 }}
              >
                Add Income
              </Button>
              <Button
                variant="contained"
                color="error"
                startIcon={<ExpenseIcon />}
                onClick={() => handleOpenTransactionDialog('expense')}
                sx={{ mr: 1 }}
              >
                Add Expense
              </Button>
              <Button
                variant="contained"
                color="info"
                startIcon={<TransferIcon />}
                onClick={() => handleOpenTransactionDialog('transfer')}
                sx={{ mr: 1 }}
              >
                Transfer
              </Button>
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={handleRecalculateBalances}
                sx={{ ml: 1 }}
                disabled={loading}
              >
                Recalculate
              </Button>
            </>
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
                        {getTransactionTypeIcon(transaction.transaction_type)}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body1">
                            {transaction.description || getTransactionTypeLabel(transaction.transaction_type)}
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
                              label={getTransactionTypeLabel(transaction.transaction_type)} 
                              color={getTransactionTypeColor(transaction.transaction_type)}
                              size="small"
                            />
                          </Box>
                          {transaction.transaction_type === 'transfer' && (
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

      {/* Transaction Dialog */}
      <Dialog open={transactionDialogOpen} onClose={() => setTransactionDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {transactionType === 'income' && 'Add Income'}
          {transactionType === 'expense' && 'Add Expense'}
          {transactionType === 'transfer' && 'Transfer Amount'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
            <Tabs 
              value={transactionType} 
              onChange={(e, newValue) => setTransactionType(newValue)}
              aria-label="transaction type tabs"
            >
              <Tab 
                label="Income" 
                value="income" 
                icon={<IncomeIcon />} 
                iconPosition="start" 
              />
              <Tab 
                label="Expense" 
                value="expense" 
                icon={<ExpenseIcon />} 
                iconPosition="start" 
              />
              <Tab 
                label="Transfer" 
                value="transfer" 
                icon={<TransferIcon />} 
                iconPosition="start" 
              />
            </Tabs>
          </Box>

          <Grid container spacing={2} sx={{ mt: 1 }}>
            {/* Income Form */}
            {transactionType === 'income' && (
              <>
                <Grid item xs={12}>
                  <TextField
                    select
                    label="Member"
                    fullWidth
                    value={incomeData.user_id}
                    onChange={(e) => setIncomeData({ ...incomeData, user_id: e.target.value })}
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
                    label="Amount"
                    type="number"
                    fullWidth
                    value={incomeData.amount}
                    onChange={(e) => setIncomeData({ ...incomeData, amount: e.target.value })}
                    InputProps={{ inputProps: { min: 0, step: 0.01 } }}
                    required
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Description (Optional)"
                    fullWidth
                    value={incomeData.description}
                    onChange={(e) => setIncomeData({ ...incomeData, description: e.target.value })}
                  />
                </Grid>
              </>
            )}

            {/* Expense Form */}
            {transactionType === 'expense' && (
              <>
                <Grid item xs={12}>
                  <TextField
                    select
                    label="Member"
                    fullWidth
                    value={expenseData.user_id}
                    onChange={(e) => setExpenseData({ ...expenseData, user_id: e.target.value })}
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
                    label="Amount"
                    type="number"
                    fullWidth
                    value={expenseData.amount}
                    onChange={(e) => setExpenseData({ ...expenseData, amount: e.target.value })}
                    InputProps={{ inputProps: { min: 0, step: 0.01 } }}
                    required
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Description (Optional)"
                    fullWidth
                    value={expenseData.description}
                    onChange={(e) => setExpenseData({ ...expenseData, description: e.target.value })}
                  />
                </Grid>
              </>
            )}

            {/* Transfer Form */}
            {transactionType === 'transfer' && (
              <>
                <Grid item xs={12}>
                  <TextField
                    select
                    label="From Member"
                    fullWidth
                    value={transferData.from_user_id}
                    onChange={(e) => setTransferData({ ...transferData, from_user_id: e.target.value })}
                    required
                  >
                    <MenuItem value="">-- Select source member --</MenuItem>
                    {house?.members?.map((member) => (
                      <MenuItem key={member.user_id} value={member.user_id}>
                        {member.users?.name || 'Unknown'}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    select
                    label="To Member"
                    fullWidth
                    value={transferData.to_user_id}
                    onChange={(e) => setTransferData({ ...transferData, to_user_id: e.target.value })}
                    required
                  >
                    <MenuItem value="">-- Select destination member --</MenuItem>
                    {house?.members?.filter(m => m.user_id !== transferData.from_user_id).map((member) => (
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
                    value={transferData.amount}
                    onChange={(e) => setTransferData({ ...transferData, amount: e.target.value })}
                    InputProps={{ inputProps: { min: 0, step: 0.01 } }}
                    required
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Description (Optional)"
                    fullWidth
                    value={transferData.description}
                    onChange={(e) => setTransferData({ ...transferData, description: e.target.value })}
                  />
                </Grid>
              </>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTransactionDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleSubmitTransaction} 
            variant="contained" 
            color={
              transactionType === 'income' ? 'success' : 
              transactionType === 'expense' ? 'error' : 
              'primary'
            }
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Submit'}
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