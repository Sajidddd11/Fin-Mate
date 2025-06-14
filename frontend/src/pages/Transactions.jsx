import React, { useState, useEffect } from 'react';
import {
  Typography,
  Button,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Alert,
  CircularProgress,
  FormHelperText,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Add as AddIcon,
  ArrowUpward as ExpenseIcon,
  ArrowDownward as IncomeIcon,
  SwapHoriz as TransferIcon,
  Edit as EditIcon,
} from '@mui/icons-material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { transactionService, accountService } from '../services/api';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';

const transactionCategories = [
  // Income categories
  { value: 'salary', label: 'Salary', type: 'income' },
  { value: 'investment', label: 'Investment', type: 'income' },
  { value: 'gift', label: 'Gift', type: 'income' },
  { value: 'other_income', label: 'Other Income', type: 'income' },
  
  // Expense categories
  { value: 'food', label: 'Food & Dining', type: 'expense' },
  { value: 'shopping', label: 'Shopping', type: 'expense' },
  { value: 'housing', label: 'Housing', type: 'expense' },
  { value: 'transportation', label: 'Transportation', type: 'expense' },
  { value: 'entertainment', label: 'Entertainment', type: 'expense' },
  { value: 'health', label: 'Health & Medical', type: 'expense' },
  { value: 'education', label: 'Education', type: 'expense' },
  { value: 'personal', label: 'Personal Care', type: 'expense' },
  { value: 'utilities', label: 'Utilities', type: 'expense' },
  { value: 'travel', label: 'Travel', type: 'expense' },
  { value: 'other_expense', label: 'Other Expense', type: 'expense' },
  
  // Transfer is a separate type, not a category
  { value: 'transfer', label: 'Transfer', type: 'transfer' },
];

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [transactionToDelete, setTransactionToDelete] = useState(null);
  const [editingTransaction, setEditingTransaction] = useState(null);

  const validationSchema = Yup.object({
    type: Yup.string()
      .oneOf(['income', 'expense', 'transfer'], 'Invalid transaction type')
      .required('Required'),
    amount: Yup.number()
      .positive('Amount must be positive')
      .required('Required'),
    description: Yup.string(),
    category: Yup.string(),
    date: Yup.date().required('Required'),
    from_account_id: Yup.string().when('type', {
      is: (val) => val === 'expense' || val === 'transfer',
      then: (schema) => schema.required('From account is required'),
      otherwise: (schema) => schema
    }),
    to_account_id: Yup.string().when('type', {
      is: (val) => val === 'income' || val === 'transfer',
      then: (schema) => schema.required('To account is required'),
      otherwise: (schema) => schema
    })
  });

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
    validationSchema,
    onSubmit: async (values, { resetForm }) => {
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

        if (editingTransaction) {
          await transactionService.updateTransaction(editingTransaction.id, transactionData);
        } else {
          await transactionService.createTransaction(transactionData);
        }
        
        // Refresh the transactions list
        await fetchTransactions();
        
        handleCloseDialog();
        resetForm();
      } catch (err) {
        setError(err.response?.data?.message || 'An error occurred');
      }
    },
  });

  useEffect(() => {
    fetchAccounts();
    fetchTransactions();
  }, []);

  const fetchAccounts = async () => {
    try {
      const data = await accountService.getAccounts();
      setAccounts(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch accounts');
    }
  };

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const data = await transactionService.getTransactions();
      setTransactions(data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch transactions');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateDialog = () => {
    formik.resetForm();
    setOpenDialog(true);
    setEditingTransaction(null);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingTransaction(null);
  };

  const handleDeleteClick = (transaction) => {
    setTransactionToDelete(transaction);
    setDeleteConfirmOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (transactionToDelete) {
      try {
        await transactionService.deleteTransaction(transactionToDelete.id);
        setTransactions(transactions.filter((t) => t.id !== transactionToDelete.id));
        setDeleteConfirmOpen(false);
        setTransactionToDelete(null);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to delete transaction');
      }
    }
  };

  const handleEditClick = (transaction) => {
    setEditingTransaction(transaction);
    
    // Set form values based on transaction type
    let fromAccountId = '';
    let toAccountId = '';
    
    if (transaction.type === 'expense') {
      fromAccountId = transaction.from_account ? transaction.from_account.id : '';
      toAccountId = '';
    } else if (transaction.type === 'income') {
      fromAccountId = '';
      toAccountId = transaction.to_account ? transaction.to_account.id : '';
    } else if (transaction.type === 'transfer') {
      fromAccountId = transaction.from_account ? transaction.from_account.id : '';
      toAccountId = transaction.to_account ? transaction.to_account.id : '';
    }
    
    formik.setValues({
      type: transaction.type,
      amount: transaction.amount,
      description: transaction.description || '',
      category: transaction.category || '',
      date: new Date(transaction.date),
      from_account_id: fromAccountId,
      to_account_id: toAccountId,
    });
    setOpenDialog(true);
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

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5" sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>Transactions</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenCreateDialog}
          size="small"
          sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
        >
          Add Transaction
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box display="flex" justifyContent="center" my={3}>
          <CircularProgress />
        </Box>
      ) : transactions.length === 0 ? (
        <Paper sx={{ p: { xs: 2, sm: 3 }, textAlign: 'center' }}>
          <Typography variant="body1" color="textSecondary" sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
            No transactions found. Create your first transaction to get started.
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreateDialog}
            sx={{ mt: 2, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
            size="small"
          >
            Add Transaction
          </Button>
        </Paper>
      ) : (
        <TableContainer component={Paper} sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>Date</TableCell>
                <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>Type</TableCell>
                <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>Description</TableCell>
                <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>Category</TableCell>
                <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>From Account</TableCell>
                <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>To Account</TableCell>
                <TableCell align="right" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>Amount</TableCell>
                <TableCell align="center" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {transactions.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>{formatDate(transaction.date)}</TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>
                    <Box display="flex" alignItems="center">
                      {getTransactionTypeIcon(transaction.type)}
                      <Typography variant="body2" sx={{ ml: 0.5, fontSize: { xs: '0.7rem', sm: '0.75rem' } }}>
                        {transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, maxWidth: { xs: '80px', sm: '120px' }, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{transaction.description}</TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>{transaction.category}</TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>
                    {transaction.from_account ? transaction.from_account.name : '-'}
                  </TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>
                    {transaction.to_account ? transaction.to_account.name : '-'}
                  </TableCell>
                  <TableCell align="right" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>{formatCurrency(transaction.amount)}</TableCell>
                  <TableCell align="center" sx={{ py: { xs: 0.5, sm: 1 }, whiteSpace: 'nowrap' }}>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => handleDeleteClick(transaction)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => handleEditClick(transaction)}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Create Transaction Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{editingTransaction ? 'Edit Transaction' : 'Create New Transaction'}</DialogTitle>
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
            {editingTransaction ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete this transaction?
          </Typography>
          <Typography color="error" variant="body2" sx={{ mt: 1 }}>
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Transactions; 