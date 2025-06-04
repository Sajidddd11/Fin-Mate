import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Typography,
  Paper,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  List,
  ListItem,
  ListItemText,
  Alert,
  CircularProgress,
  Stack,
} from '@mui/material';
import {
  Add as AddIcon,
  ArrowUpward as ExpenseIcon,
  ArrowDownward as IncomeIcon,
  SwapHoriz as TransferIcon,
} from '@mui/icons-material';
import { accountService, transactionService } from '../services/api';

interface Account {
  id: string;
  name: string;
  type: string;
  balance: number;
  initial_balance: number;
}

interface Transaction {
  id: string;
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  description: string;
  category: string;
  date: string;
  from_account: Account | null;
  to_account: Account | null;
}

const Dashboard: React.FC = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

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
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getTotalBalance = () => {
    return accounts.reduce((total, account) => total + account.balance, 0);
  };

  const getRecentTransactions = () => {
    return [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);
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
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>

      {/* Total Balance */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" color="textSecondary" gutterBottom>
          Total Balance
        </Typography>
        <Typography variant="h3">{formatCurrency(getTotalBalance())}</Typography>
      </Paper>

      <Stack direction="row" spacing={3} sx={{ mb: 3 }}>
        {/* Accounts Summary */}
        <Box sx={{ flex: 1 }}>
          <Paper sx={{ p: 2 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6">Accounts</Typography>
              <Button
                size="small"
                startIcon={<AddIcon />}
                onClick={() => navigate('/accounts')}
              >
                Add Account
              </Button>
            </Box>
            {accounts.length === 0 ? (
              <Typography variant="body2" color="textSecondary" sx={{ py: 2 }}>
                No accounts found. Create your first account to get started.
              </Typography>
            ) : (
              <Stack spacing={2}>
                {accounts.map((account) => (
                  <Card key={account.id} variant="outlined">
                    <CardContent>
                      <Typography variant="h6" noWrap>
                        {account.name}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {account.type.charAt(0).toUpperCase() + account.type.slice(1)}
                      </Typography>
                      <Typography variant="h6" sx={{ mt: 1 }}>
                        {formatCurrency(account.balance)}
                      </Typography>
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            )}
            {accounts.length > 0 && (
              <Box mt={2} display="flex" justifyContent="flex-end">
                <Button size="small" onClick={() => navigate('/accounts')}>
                  View All Accounts
                </Button>
              </Box>
            )}
          </Paper>
        </Box>

        {/* Recent Transactions */}
        <Box sx={{ flex: 1 }}>
          <Paper sx={{ p: 2 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6">Recent Transactions</Typography>
              <Button
                size="small"
                startIcon={<AddIcon />}
                onClick={() => navigate('/transactions')}
              >
                Add Transaction
              </Button>
            </Box>
            {transactions.length === 0 ? (
              <Typography variant="body2" color="textSecondary" sx={{ py: 2 }}>
                No transactions found. Create your first transaction to get started.
              </Typography>
            ) : (
              <List>
                {getRecentTransactions().map((transaction) => (
                  <React.Fragment key={transaction.id}>
                    <ListItem>
                      <Box sx={{ mr: 2 }}>{getTransactionTypeIcon(transaction.type)}</Box>
                      <ListItemText
                        primary={
                          <Typography variant="body1" noWrap>
                            {transaction.description || transaction.category || transaction.type}
                          </Typography>
                        }
                        secondary={formatDate(transaction.date)}
                      />
                      <Box>
                        <Typography
                          variant="body1"
                          color={transaction.type === 'expense' ? 'error' : 'inherit'}
                        >
                          {formatCurrency(transaction.amount)}
                        </Typography>
                        <Typography variant="body2" color="textSecondary" align="right">
                          {transaction.from_account?.name || ''} 
                          {transaction.from_account && transaction.to_account ? ' → ' : ''} 
                          {transaction.to_account?.name || ''}
                        </Typography>
                      </Box>
                    </ListItem>
                    <Divider />
                  </React.Fragment>
                ))}
              </List>
            )}
            {transactions.length > 0 && (
              <Box mt={2} display="flex" justifyContent="flex-end">
                <Button size="small" onClick={() => navigate('/transactions')}>
                  View All Transactions
                </Button>
              </Box>
            )}
          </Paper>
        </Box>
      </Stack>
    </Box>
  );
};

export default Dashboard; 