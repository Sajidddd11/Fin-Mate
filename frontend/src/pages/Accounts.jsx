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
  Switch,
  FormControlLabel,
  Divider,
  Chip,
  Tooltip,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Edit as EditIcon,
  Add as AddIcon,
  Sync as SyncIcon,
  ContentCopy as CopyIcon,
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

const bankOptions = [
  { value: 'brac', label: 'BRAC Bank' },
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
  const [isBankAccount, setIsBankAccount] = useState(false);
  const [apiKeyCopied, setApiKeyCopied] = useState(false);

  const formik = useFormik({
    initialValues: {
      name: '',
      type: '',
      initial_balance: 0,
      balance: 0,
      is_bank_account: false,
      bank_name: '',
      account_number: '',
      card_number: '',
    },
    validationSchema: Yup.object({
      name: Yup.string().required('Required'),
      type: Yup.string().required('Required'),
      initial_balance: Yup.number().required('Required'),
      balance: Yup.number().required('Required'),
      is_bank_account: Yup.boolean(),
      bank_name: Yup.string().when('is_bank_account', {
        is: true,
        then: () => Yup.string().required('Bank name is required'),
      }),
      account_number: Yup.string().when('is_bank_account', {
        is: true,
        then: () => Yup.string().required('Account number is required'),
      }),
      card_number: Yup.string(),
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
            is_bank_account: values.is_bank_account,
            bank_name: values.bank_name,
            account_number: values.account_number,
            card_number: values.card_number,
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
        balance: 0,
        is_bank_account: false,
        bank_name: '',
        account_number: '',
        card_number: '',
      }
    });
    setIsBankAccount(false);
    setDialogMode('create');
    setOpenDialog(true);
  };

  const handleOpenEditDialog = (account) => {
    formik.setValues({
      name: account.name,
      type: account.type,
      initial_balance: account.initial_balance,
      balance: account.balance,
      is_bank_account: account.is_bank_account || false,
      bank_name: account.bank_name || '',
      account_number: account.account_number || '',
      card_number: account.card_number || '',
    });
    setIsBankAccount(account.is_bank_account || false);
    setSelectedAccount(account);
    setDialogMode('edit');
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedAccount(null);
    setApiKeyCopied(false);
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

  const handleBankAccountToggle = (event) => {
    const checked = event.target.checked;
    setIsBankAccount(checked);
    formik.setFieldValue('is_bank_account', checked);
    if (!checked) {
      formik.setFieldValue('bank_name', '');
      formik.setFieldValue('account_number', '');
      formik.setFieldValue('card_number', '');
    }
  };

  const copyApiKey = (apiKey) => {
    navigator.clipboard.writeText(apiKey);
    setApiKeyCopied(true);
    setTimeout(() => setApiKeyCopied(false), 2000);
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
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>
                    {account.name}
                    {account.is_bank_account && (
                      <Chip 
                        icon={<SyncIcon fontSize="small" />} 
                        label="Synced" 
                        size="small" 
                        color="primary" 
                        variant="outlined"
                        sx={{ ml: 1, height: '20px', fontSize: '0.65rem' }}
                      />
                    )}
                  </TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' }, py: { xs: 1, sm: 1.5 }, whiteSpace: 'nowrap' }}>
                    {accountTypes.find((type) => type.value === account.type)?.label ||
                      account.type}
                    {account.bank_name && (
                      <Typography variant="caption" display="block" color="text.secondary">
                        {account.bank_name}
                      </Typography>
                    )}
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
                    {account.is_bank_account && account.api_key && (
                      <Tooltip title={apiKeyCopied ? "Copied!" : "Copy API Key"}>
                        <IconButton
                          size="small"
                          color="secondary"
                          onClick={() => copyApiKey(account.api_key)}
                        >
                          <CopyIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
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

            {/* Bank Account Sync Section */}
            <Box sx={{ mt: 3, mb: 1 }}>
              <Divider>
                <Chip label="Bank Synchronization" />
              </Divider>
            </Box>

            <FormControlLabel
              control={
                <Switch
                  checked={isBankAccount}
                  onChange={handleBankAccountToggle}
                  name="is_bank_account"
                />
              }
              label="Enable bank account synchronization"
            />

            {isBankAccount && (
              <>
                <FormControl
                  fullWidth
                  margin="normal"
                  error={formik.touched.bank_name && Boolean(formik.errors.bank_name)}
                >
                  <InputLabel id="bank-name-label">Bank Name</InputLabel>
                  <Select
                    labelId="bank-name-label"
                    id="bank_name"
                    name="bank_name"
                    value={formik.values.bank_name}
                    label="Bank Name"
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                  >
                    {bankOptions.map((bank) => (
                      <MenuItem key={bank.value} value={bank.value}>
                        {bank.label}
                      </MenuItem>
                    ))}
                  </Select>
                  {formik.touched.bank_name && formik.errors.bank_name && (
                    <Typography variant="caption" color="error">
                      {formik.errors.bank_name}
                    </Typography>
                  )}
                </FormControl>

                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="account_number"
                  label="Account Number"
                  name="account_number"
                  value={formik.values.account_number}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.account_number && Boolean(formik.errors.account_number)}
                  helperText={formik.touched.account_number && formik.errors.account_number}
                />

                <TextField
                  margin="normal"
                  fullWidth
                  id="card_number"
                  label="Card Number (Optional)"
                  name="card_number"
                  value={formik.values.card_number}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.card_number && Boolean(formik.errors.card_number)}
                  helperText={formik.touched.card_number && formik.errors.card_number}
                />

                {dialogMode === 'edit' && selectedAccount?.api_key && (
                  <Box sx={{ mt: 2, p: 2, bgcolor: 'rgba(0, 0, 0, 0.04)', borderRadius: 1 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      API Key for Bank Sync
                    </Typography>
                    <Box display="flex" alignItems="center">
                      <TextField
                        fullWidth
                        size="small"
                        value={selectedAccount.api_key}
                        InputProps={{
                          readOnly: true,
                        }}
                        variant="outlined"
                      />
                      <Tooltip title={apiKeyCopied ? "Copied!" : "Copy API Key"}>
                        <IconButton 
                          onClick={() => copyApiKey(selectedAccount.api_key)}
                          color="primary"
                          size="small"
                          sx={{ ml: 1 }}
                        >
                          <CopyIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                      Use this API key to connect your bank's SMS notifications to your account.
                    </Typography>
                  </Box>
                )}
              </>
            )}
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