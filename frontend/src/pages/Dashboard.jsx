import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Typography,
  Box,
  Card,
  CardContent,
  Divider,
  List,
  ListItem,
  ListItemText,
  Alert,
  CircularProgress,
  Tabs,
  Tab,
  IconButton,
  Fab,
  Container,
  useTheme,
  useMediaQuery,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
} from '@mui/material';
import {
  Add as AddIcon,
  ArrowUpward as ExpenseIcon,
  ArrowDownward as IncomeIcon,
  SwapHoriz as TransferIcon,
  Settings as SettingsIcon,
  List as ListIcon,
} from '@mui/icons-material';
import { accountService, transactionService } from '../services/api';
import { useFormik } from 'formik';
import * as yup from 'yup';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';

// Account card colors
const accountColors = [
  '#1976d2', // Blue
  '#673ab7', // Deep Purple
  '#2196f3', // Light Blue
  '#3f51b5', // Indigo
  '#03a9f4', // Cyan
  '#009688', // Teal
];

// Transaction categories
const transactionCategories = [
  // Income categories
  { type: 'income', value: 'salary', label: 'Salary' },
  { type: 'income', value: 'freelance', label: 'Freelance' },
  { type: 'income', value: 'investment', label: 'Investment' },
  { type: 'income', value: 'gift', label: 'Gift' },
  { type: 'income', value: 'other_income', label: 'Other Income' },
  
  // Expense categories
  { type: 'expense', value: 'food', label: 'Food & Dining' },
  { type: 'expense', value: 'shopping', label: 'Shopping' },
  { type: 'expense', value: 'housing', label: 'Housing' },
  { type: 'expense', value: 'transportation', label: 'Transportation' },
  { type: 'expense', value: 'utilities', label: 'Utilities' },
  { type: 'expense', value: 'entertainment', label: 'Entertainment' },
  { type: 'expense', value: 'healthcare', label: 'Healthcare' },
  { type: 'expense', value: 'education', label: 'Education' },
  { type: 'expense', value: 'personal', label: 'Personal' },
  { type: 'expense', value: 'other_expense', label: 'Other Expense' },
  
  // Transfer category
  { type: 'transfer', value: 'transfer', label: 'Transfer' },
];

// Validation schema for transaction form
const validationSchema = yup.object({
  type: yup.string().required('Transaction type is required'),
  amount: yup.number().positive('Amount must be positive').required('Amount is required'),
  date: yup.date().required('Date is required'),
  from_account_id: yup.string().when('type', {
    is: (type) => type === 'expense' || type === 'transfer',
    then: () => yup.string().required('From account is required'),
  }),
  to_account_id: yup.string().when('type', {
    is: (type) => type === 'income' || type === 'transfer',
    then: () => yup.string().required('To account is required'),
  }),
  category: yup.string().required('Category is required'),
});

const Dashboard = () => {
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [openDialog, setOpenDialog] = useState(false);
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // Initialize formik
  const formik = useFormik({
    initialValues: {
      type: 'expense',
      amount: '',
      description: '',
      category: '',
      date: new Date(),
      from_account_id: '',
      to_account_id: '',
    },
    validationSchema: validationSchema,
    onSubmit: async (values) => {
      try {
        const transactionData = {
          type: values.type,
          amount: Number(values.amount),
          description: values.description,
          category: values.category,
          date: values.date.toISOString(),
          from_account_id: values.from_account_id || undefined,
          to_account_id: values.to_account_id || undefined,
        };

        // Create transaction
        await transactionService.createTransaction(transactionData);
        
        // Refresh data
        const transactionsData = await transactionService.getTransactions();
        setTransactions(transactionsData);
        
        const updatedAccounts = await accountService.getAccounts();
        setAccounts(updatedAccounts);
        
        // Close dialog
        handleCloseDialog();
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to create transaction');
      }
    },
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch accounts
        const accountsData = await accountService.getAccounts();
        setAccounts(accountsData);
        
        // Fetch transactions
        const transactionsData = await transactionService.getTransactions();
        setTransactions(transactionsData);
        
        setError(null);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleOpenCreateDialog = () => {
    formik.resetForm();
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
  };

  const handleAccountSettings = () => {
    navigate('/accounts');
  };

  const getTotalBalance = () => {
    return accounts.reduce((total, account) => total + account.balance, 0);
  };

  const getRecentTransactions = () => {
    return [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getTransactionTypeIcon = (type) => {
    switch (type) {
      case 'income':
        return <IncomeIcon color="success" />;
      case 'expense':
        return <ExpenseIcon color="error" />;
      case 'transfer':
        return <TransferIcon color="primary" />;
      default:
        return null;
    }
  };

  // Filter categories based on selected transaction type
  const filteredCategories = transactionCategories.filter(
    (cat) => cat.type === formik.values.type || (cat.type === 'transfer' && formik.values.type === 'transfer')
  );

  const handleTypeChange = (e) => {
    const newType = e.target.value;
    
    // Reset account fields based on new type
    if (newType === 'income') {
      formik.setFieldValue('from_account_id', '');
    } else if (newType === 'expense') {
      formik.setFieldValue('to_account_id', '');
    }
    
    formik.setFieldValue('type', newType);
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Container disableGutters maxWidth="md" sx={{ position: 'relative', pb: 10 }}>
      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mt: 1 }}>
        <Tabs 
          value={tabValue} 
          onChange={handleTabChange} 
          variant="fullWidth"
          sx={{ 
            '& .MuiTab-root': { 
              fontWeight: 'bold',
              fontSize: { xs: '0.75rem', sm: '0.875rem' },
              py: { xs: 1, sm: 1.5 }
            } 
          }}
        >
          <Tab label="ACCOUNTS" />
          <Tab label="BUDGETS & GOALS" />
        </Tabs>
      </Box>

      {/* Tab Content */}
      <Box sx={{ mt: 2, px: { xs: 1, sm: 2 } }}>
        {tabValue === 0 && (
          <>
            {/* Accounts List Header */}
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6">List of accounts</Typography>
              <IconButton 
                onClick={handleAccountSettings}
                sx={{ bgcolor: 'background.paper', boxShadow: 1 }}
              >
                <SettingsIcon />
              </IconButton>
            </Box>

            {/* Account Cards */}
            {accounts.length === 0 ? (
              <Typography variant="body2" color="textSecondary" sx={{ py: 2, textAlign: 'center' }}>
                No accounts found. Add your first account to get started.
              </Typography>
            ) : (
              <Box sx={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(2, 1fr)', 
                gap: { xs: 1, sm: 2 }
              }}>
                {accounts.map((account, index) => (
                  <Card 
                    key={account.id} 
                    sx={{ 
                      bgcolor: accountColors[index % accountColors.length],
                      color: 'white',
                      borderRadius: 2,
                      p: { xs: 0.5, sm: 1 },
                      height: { xs: '70px', sm: '90px' },
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center'
                    }}
                  >
                    <CardContent sx={{ p: { xs: 1, sm: 2 }, '&:last-child': { pb: { xs: 1, sm: 2 } } }}>
                      <Typography 
                        variant="subtitle1" 
                        noWrap 
                        sx={{ 
                          fontSize: { xs: '0.875rem', sm: '1rem' },
                          fontWeight: 'bold',
                          mb: 0.5
                        }}
                      >
                        {account.name}
                      </Typography>
                      <Typography 
                        variant="h6" 
                        sx={{ 
                          fontWeight: 'bold',
                          fontSize: { xs: '1.1rem', sm: '1.25rem' }
                        }}
                      >
                        {formatCurrency(account.balance)}
                      </Typography>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            )}
            
            {/* Total Balance - Small and below account cards */}
            <Box 
              sx={{ 
                display: 'flex', 
                justifyContent: 'flex-end', 
                alignItems: 'center',
                mt: 2,
                mb: 2
              }}
            >
              <Typography variant="body2" sx={{ mr: 1, color: 'text.secondary' }}>
                Total Balance:
              </Typography>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                {formatCurrency(getTotalBalance())}
              </Typography>
            </Box>

            {/* Records Button */}
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2, mb: 2 }}>
              <Button
                variant="outlined"
                startIcon={<ListIcon />}
                onClick={() => navigate('/transactions')}
                size="small"
                sx={{ 
                  borderRadius: 4,
                  px: 2,
                  py: 0.5,
                  fontSize: { xs: '0.75rem', sm: '0.875rem' },
                  textTransform: 'none'
                }}
              >
                RECORDS
              </Button>
            </Box>

            {/* Recent Transactions */}
            {transactions.length > 0 && (
              <Box sx={{ mt: 3 }}>
                <Typography variant="h6" gutterBottom sx={{ fontSize: { xs: '0.9rem', sm: '1rem' }, fontWeight: 'bold' }}>
                  Recent Transactions
                </Typography>
                <List sx={{ p: 0 }}>
                  {getRecentTransactions().map((transaction) => (
                    <React.Fragment key={transaction.id}>
                      <ListItem 
                        sx={{ 
                          px: { xs: 1, sm: 2 }, 
                          py: { xs: 1, sm: 1.5 },
                          borderBottom: '1px solid #eee'
                        }}
                      >
                        <Box sx={{ mr: 1, color: transaction.type === 'expense' ? 'error.main' : 'success.main' }}>
                          {getTransactionTypeIcon(transaction.type)}
                        </Box>
                        <ListItemText
                          primary={
                            <Typography 
                              variant="body1" 
                              noWrap
                              sx={{ fontSize: { xs: '0.8rem', sm: '0.9rem' }, fontWeight: 'medium' }}
                            >
                              {transaction.description || transaction.category || transaction.type}
                            </Typography>
                          }
                          secondary={
                            <Typography 
                              variant="body2" 
                              sx={{ fontSize: { xs: '0.7rem', sm: '0.75rem' }, color: 'text.secondary' }}
                            >
                              {formatDate(transaction.date)}
                            </Typography>
                          }
                          sx={{ my: 0 }}
                        />
                        <Box sx={{ textAlign: 'right' }}>
                          <Typography
                            variant="body1"
                            color={transaction.type === 'expense' ? 'error.main' : transaction.type === 'income' ? 'success.main' : 'primary.main'}
                            sx={{ 
                              fontSize: { xs: '0.8rem', sm: '0.9rem' },
                              fontWeight: 'bold'
                            }}
                          >
                            {transaction.type === 'expense' ? '-' : transaction.type === 'income' ? '+' : ''}{formatCurrency(transaction.amount)}
                          </Typography>
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              fontSize: { xs: '0.7rem', sm: '0.75rem' },
                              color: 'text.secondary'
                            }}
                          >
                            {transaction.from_account?.name || transaction.to_account?.name || ''}
                          </Typography>
                        </Box>
                      </ListItem>
                    </React.Fragment>
                  ))}
                </List>
              </Box>
            )}
          </>
        )}
        
        {tabValue === 1 && (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="h6">Budgets & Goals feature coming soon!</Typography>
          </Box>
        )}
      </Box>

      {/* Floating Action Button for adding transactions */}
      <Fab 
        color="primary" 
        aria-label="add transaction" 
        onClick={handleOpenCreateDialog}
        size={isMobile ? "medium" : "large"}
        sx={{ 
          position: 'fixed', 
          bottom: { xs: 16, sm: 24 }, 
          right: { xs: 16, sm: 24 },
          zIndex: 1000,
          bgcolor: '#1976d2',
          '&:hover': {
            bgcolor: '#1565c0'
          }
        }}
      >
        <AddIcon />
      </Fab>

      {/* Create Transaction Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Transaction</DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={formik.handleSubmit} sx={{ mt: 1 }}>
            <FormControl
              fullWidth
              margin="normal"
              error={formik.touched.type && Boolean(formik.errors.type)}
            >
              <InputLabel id="transaction-type-label">Transaction Type</InputLabel>
              <Select
                labelId="transaction-type-label"
                id="type"
                name="type"
                value={formik.values.type}
                label="Transaction Type"
                onChange={handleTypeChange}
                onBlur={formik.handleBlur}
              >
                <MenuItem value="income">Income</MenuItem>
                <MenuItem value="expense">Expense</MenuItem>
                <MenuItem value="transfer">Transfer</MenuItem>
              </Select>
              {formik.touched.type && formik.errors.type && (
                <FormHelperText>{formik.errors.type}</FormHelperText>
              )}
            </FormControl>

            <TextField
              margin="normal"
              required
              fullWidth
              id="amount"
              label="Amount"
              name="amount"
              type="number"
              InputProps={{ inputProps: { min: 0, step: '0.01' } }}
              value={formik.values.amount}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.amount && Boolean(formik.errors.amount)}
              helperText={formik.touched.amount && formik.errors.amount}
            />

            <LocalizationProvider dateAdapter={AdapterDateFns}>
              <DatePicker
                label="Date"
                value={formik.values.date}
                onChange={(newValue) => {
                  formik.setFieldValue('date', newValue);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    margin="normal"
                    required
                    fullWidth
                    error={formik.touched.date && Boolean(formik.errors.date)}
                    helperText={formik.touched.date && formik.errors.date}
                  />
                )}
              />
            </LocalizationProvider>

            {(formik.values.type === 'expense' || formik.values.type === 'transfer') && (
              <FormControl
                fullWidth
                margin="normal"
                error={formik.touched.from_account_id && Boolean(formik.errors.from_account_id)}
              >
                <InputLabel id="from-account-label">From Account</InputLabel>
                <Select
                  labelId="from-account-label"
                  id="from_account_id"
                  name="from_account_id"
                  value={formik.values.from_account_id}
                  label="From Account"
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                >
                  {accounts.map((account) => (
                    <MenuItem key={account.id} value={account.id}>
                      {account.name}
                    </MenuItem>
                  ))}
                </Select>
                {formik.touched.from_account_id && formik.errors.from_account_id && (
                  <FormHelperText>{formik.errors.from_account_id}</FormHelperText>
                )}
              </FormControl>
            )}

            {(formik.values.type === 'income' || formik.values.type === 'transfer') && (
              <FormControl
                fullWidth
                margin="normal"
                error={formik.touched.to_account_id && Boolean(formik.errors.to_account_id)}
              >
                <InputLabel id="to-account-label">To Account</InputLabel>
                <Select
                  labelId="to-account-label"
                  id="to_account_id"
                  name="to_account_id"
                  value={formik.values.to_account_id}
                  label="To Account"
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                >
                  {accounts.map((account) => (
                    <MenuItem key={account.id} value={account.id}>
                      {account.name}
                    </MenuItem>
                  ))}
                </Select>
                {formik.touched.to_account_id && formik.errors.to_account_id && (
                  <FormHelperText>{formik.errors.to_account_id}</FormHelperText>
                )}
              </FormControl>
            )}

            <FormControl
              fullWidth
              margin="normal"
              error={formik.touched.category && Boolean(formik.errors.category)}
            >
              <InputLabel id="category-label">Category</InputLabel>
              <Select
                labelId="category-label"
                id="category"
                name="category"
                value={formik.values.category}
                label="Category"
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              >
                {filteredCategories.map((category) => (
                  <MenuItem key={category.value} value={category.value}>
                    {category.label}
                  </MenuItem>
                ))}
              </Select>
              {formik.touched.category && formik.errors.category && (
                <FormHelperText>{formik.errors.category}</FormHelperText>
              )}
            </FormControl>

            <TextField
              margin="normal"
              fullWidth
              id="description"
              label="Description"
              name="description"
              value={formik.values.description}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.description && Boolean(formik.errors.description)}
              helperText={formik.touched.description && formik.errors.description}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={() => formik.handleSubmit()}
            variant="contained"
            disabled={formik.isSubmitting}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Dashboard; 