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
} from '@mui/icons-material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { transactionService, accountService } from '../services/api';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';

interface Transaction {
  id: string;
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  description: string;
  category: string;
  date: string;
  from_account_id: string | null;
  to_account_id: string | null;
  from_account: Account | null;
  to_account: Account | null;
  created_at: string;
}

interface Account {
  id: string;
  name: string;
  type: string;
}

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

const Transactions: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);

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
      is: (val: string) => val === 'expense' || val === 'transfer',
      then: (schema) => schema.required('From account is required'),
      otherwise: (schema) => schema
    }),
    to_account_id: Yup.string().when('type', {
      is: (val: string) => val === 'income' || val === 'transfer',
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
          type: values.type as 'income' | 'expense' | 'transfer',
          amount: Number(values.amount),
          description: values.description,
          category: values.category,
          date: values.date.toISOString(),
          from_account_id: values.from_account_id || undefined,
          to_account_id: values.to_account_id || undefined,
        };

        await transactionService.createTransaction(transactionData);
        
        // Refresh the transactions list
        await fetchTransactions();
        
        handleCloseDialog();
        resetForm();
      } catch (err: any) {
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
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch accounts');
    }
  };

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const data = await transactionService.getTransactions();
      setTransactions(data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch transactions');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateDialog = () => {
    formik.resetForm();
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
  };

  const handleDeleteClick = (transaction: Transaction) => {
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
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to delete transaction');
      }
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getTransactionTypeIcon = (type: string) => {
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

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Transactions</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenCreateDialog}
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
        <Box display="flex" justifyContent="center" my={4}>
          <CircularProgress />
        </Box>
      ) : transactions.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body1" color="textSecondary">
            No transactions found. Create your first transaction to get started.
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreateDialog}
            sx={{ mt: 2 }}
          >
            Add Transaction
          </Button>
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>From Account</TableCell>
                <TableCell>To Account</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {transactions.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell>{formatDate(transaction.date)}</TableCell>
                  <TableCell>
                    <Box display="flex" alignItems="center">
                      {getTransactionTypeIcon(transaction.type)}
                      <Typography variant="body2" sx={{ ml: 1 }}>
                        {transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>{transaction.description}</TableCell>
                  <TableCell>{transaction.category}</TableCell>
                  <TableCell>
                    {transaction.from_account ? transaction.from_account.name : '-'}
                  </TableCell>
                  <TableCell>
                    {transaction.to_account ? transaction.to_account.name : '-'}
                  </TableCell>
                  <TableCell align="right">{formatCurrency(transaction.amount)}</TableCell>
                  <TableCell align="center">
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => handleDeleteClick(transaction)}
                    >
                      <DeleteIcon />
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
                onChange={formik.handleChange}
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

            <DatePicker
              label="Date"
              value={formik.values.date}
              onChange={(newValue: Date | null) => {
                formik.setFieldValue('date', newValue);
              }}
              slotProps={{
                textField: {
                  margin: 'normal',
                  fullWidth: true,
                  error: formik.touched.date && Boolean(formik.errors.date),
                  helperText: formik.touched.date && (formik.errors.date as string),
                },
              }}
            />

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