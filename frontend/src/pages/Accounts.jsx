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
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Edit as EditIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { accountService } from '../services/api';

const accountTypes = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank Account' },
  { value: 'credit', label: 'Credit Card' },
  { value: 'investment', label: 'Investment' },
  { value: 'loan', label: 'Loan' },
  { value: 'other', label: 'Other' },
];

const Accounts = () => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogMode, setDialogMode] = useState('create');
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState(null);

  const formik = useFormik({
    initialValues: {
      name: '',
      type: '',
      initial_balance: 0,
      balance: 0,
    },
    validationSchema: Yup.object({
      name: Yup.string().required('Required'),
      type: Yup.string().required('Required'),
      initial_balance: Yup.number().required('Required'),
      balance: Yup.number().required('Required'),
    }),
    onSubmit: async (values, { resetForm }) => {
      try {
        if (dialogMode === 'create') {
          const newAccount = await accountService.createAccount(values);
          setAccounts([...accounts, newAccount]);
        } else if (dialogMode === 'edit' && selectedAccount) {
          const updatedAccount = await accountService.updateAccount(selectedAccount.id, {
            name: values.name,
            type: values.type,
            balance: values.balance,
          });
          setAccounts(
            accounts.map((acc) => (acc.id === updatedAccount.id ? updatedAccount : acc))
          );
        }
        handleCloseDialog();
        resetForm();
      } catch (err) {
        setError(err.response?.data?.message || 'An error occurred');
      }
    },
  });

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const data = await accountService.getAccounts();
      setAccounts(data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch accounts');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateDialog = () => {
    formik.resetForm({
      values: {
        name: '',
        type: '',
        initial_balance: 0,
        balance: 0
      }
    });
    setDialogMode('create');
    setOpenDialog(true);
  };

  const handleOpenEditDialog = (account) => {
    formik.setValues({
      name: account.name,
      type: account.type,
      initial_balance: account.initial_balance,
      balance: account.balance,
    });
    setSelectedAccount(account);
    setDialogMode('edit');
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedAccount(null);
  };

  const handleDeleteClick = (account) => {
    setAccountToDelete(account);
    setDeleteConfirmOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (accountToDelete) {
      try {
        await accountService.deleteAccount(accountToDelete.id);
        setAccounts(accounts.filter((acc) => acc.id !== accountToDelete.id));
        setDeleteConfirmOpen(false);
        setAccountToDelete(null);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to delete account');
      }
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5" sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>Accounts</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenCreateDialog}
          size="small"
          sx={{ 
            borderRadius: 1,
            textTransform: 'none',
            fontWeight: 'bold',
            fontSize: { xs: '0.75rem', sm: '0.875rem' }
          }}
        >
          ADD ACCOUNT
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
      ) : accounts.length === 0 ? (
        <Paper sx={{ p: { xs: 2, sm: 3 }, textAlign: 'center' }}>
          <Typography variant="body1" color="textSecondary" sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
            No accounts found. Create your first account to get started.
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreateDialog}
            sx={{ mt: 2, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
            size="small"
          >
            Add Account
          </Button>
        </Paper>
      ) : (
        <TableContainer component={Paper} sx={{ overflowX: 'auto', boxShadow: 'none', borderRadius: 0 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ borderBottom: '1px solid rgba(224, 224, 224, 1)', fontWeight: 'bold', fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>Name</TableCell>
                <TableCell sx={{ borderBottom: '1px solid rgba(224, 224, 224, 1)', fontWeight: 'bold', fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>Type</TableCell>
                <TableCell align="right" sx={{ borderBottom: '1px solid rgba(224, 224, 224, 1)', fontWeight: 'bold', fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>Balance</TableCell>
                <TableCell align="center" sx={{ borderBottom: '1px solid rgba(224, 224, 224, 1)', fontWeight: 'bold', fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {accounts.map((account) => (
                <TableRow key={account.id} hover>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>{account.name}</TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>
                    {accountTypes.find((type) => type.value === account.type)?.label ||
                      account.type}
                  </TableCell>
                  <TableCell align="right" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>{formatCurrency(account.balance)}</TableCell>
                  <TableCell align="center" sx={{ py: { xs: 0.5, sm: 1 }, whiteSpace: 'nowrap' }}>
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => handleOpenEditDialog(account)}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => handleDeleteClick(account)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Create/Edit Account Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {dialogMode === 'create' ? 'Create New Account' : 'Edit Account'}
        </DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={formik.handleSubmit} sx={{ mt: 1 }}>
            <TextField
              margin="normal"
              required
              fullWidth
              id="name"
              label="Account Name"
              name="name"
              autoFocus
              value={formik.values.name}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
            />
            <FormControl
              fullWidth
              margin="normal"
              error={formik.touched.type && Boolean(formik.errors.type)}
            >
              <InputLabel id="account-type-label">Account Type</InputLabel>
              <Select
                labelId="account-type-label"
                id="type"
                name="type"
                value={formik.values.type}
                label="Account Type"
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              >
                {accountTypes.map((type) => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </Select>
              {formik.touched.type && formik.errors.type && (
                <Typography variant="caption" color="error">
                  {formik.errors.type}
                </Typography>
              )}
            </FormControl>
            <TextField
              margin="normal"
              required
              fullWidth
              id="initial_balance"
              label="Initial Balance"
              name="initial_balance"
              type="number"
              InputProps={{ inputProps: { step: '0.01' } }}
              value={formik.values.initial_balance}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.initial_balance && Boolean(formik.errors.initial_balance)}
              helperText={formik.touched.initial_balance && formik.errors.initial_balance}
              disabled={dialogMode === 'edit'}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              id="balance"
              label="Current Balance"
              name="balance"
              type="number"
              InputProps={{ inputProps: { step: '0.01' } }}
              value={formik.values.balance}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.balance && Boolean(formik.errors.balance)}
              helperText={formik.touched.balance && formik.errors.balance}
              disabled={dialogMode === 'create'}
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
            {dialogMode === 'create' ? 'Create' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete the account "{accountToDelete?.name}"?
          </Typography>
          <Typography color="error" variant="body2" sx={{ mt: 1 }}>
            This action cannot be undone. All transactions associated with this account must be
            deleted first.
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

export default Accounts; 