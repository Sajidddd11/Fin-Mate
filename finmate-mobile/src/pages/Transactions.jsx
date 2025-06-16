import DateTimePicker from '@react-native-community/datetimepicker';
import { Formik } from 'formik';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import {
    ActivityIndicator,
    Button,
    Card,
    DataTable,
    Dialog,
    IconButton,
    Portal,
    Searchbar,
    SegmentedButtons,
    Text,
    TextInput,
    Title
} from 'react-native-paper';
import * as Yup from 'yup';
import ModernLayout from '../components/ModernLayout';
import { FloatingButton } from '../components/ui';
import { accountService, transactionService } from '../services/api';
import { colors, shadows, spacing } from '../theme';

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
const validationSchema = Yup.object().shape({
  type: Yup.string().required('Transaction type is required'),
  amount: Yup.number().positive('Amount must be positive').required('Amount is required'),
  date: Yup.date().required('Date is required'),
  from_account_id: Yup.string().when('type', {
    is: (type) => type === 'expense' || type === 'transfer',
    then: () => Yup.string().required('From account is required'),
  }),
  to_account_id: Yup.string().when('type', {
    is: (type) => type === 'income' || type === 'transfer',
    then: () => Yup.string().required('To account is required'),
  }),
  category: Yup.string().required('Category is required'),
});

const Transactions = () => {
  const formikRef = React.useRef(null);
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [transactionType, setTransactionType] = useState('expense');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [categoryDialogVisible, setCategoryDialogVisible] = useState(false);
  const [accountDialogVisible, setAccountDialogVisible] = useState(false);
  const [selectedAccountField, setSelectedAccountField] = useState('');
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [transactionToDelete, setTransactionToDelete] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [page, setPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);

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
      console.error('Error fetching data:', err);
      setError('Failed to fetch data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleCreateTransaction = async (values) => {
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
      fetchData();
      
      // Close dialog
      setDialogVisible(false);
    } catch (err) {
      setError('Failed to create transaction');
    }
  };

  const handleDeleteTransaction = (transaction) => {
    setTransactionToDelete(transaction);
    setDeleteConfirmVisible(true);
  };

  const confirmDeleteTransaction = async () => {
    if (transactionToDelete) {
      try {
        await transactionService.deleteTransaction(transactionToDelete.id);
        setTransactions(transactions.filter((t) => t.id !== transactionToDelete.id));
        setDeleteConfirmVisible(false);
        setTransactionToDelete(null);
      } catch (err) {
        setError('Failed to delete transaction');
      }
    }
  };

  const formatCurrency = (amount) => {
    return parseFloat(amount).toFixed(2);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getTransactionIcon = (type) => {
    switch (type) {
      case 'income':
        return 'arrow-down';
      case 'expense':
        return 'arrow-up';
      case 'transfer':
        return 'swap-horizontal';
      default:
        return 'help';
    }
  };

  const getTransactionColor = (type) => {
    switch (type) {
      case 'income':
        return colors.status.success;
      case 'expense':
        return colors.status.error;
      case 'transfer':
        return colors.primary.main;
      default:
        return colors.neutral.text.secondary;
    }
  };

  const getCategoryLabel = (categoryValue) => {
    const category = transactionCategories.find(c => c.value === categoryValue);
    return category ? category.label : categoryValue;
  };

  const getAccountName = (accountId) => {
    const account = accounts.find(a => a.id === accountId);
    return account ? account.name : 'Unknown Account';
  };

  // Filter transactions based on search query and filter type
  const filteredTransactions = transactions.filter(transaction => {
    // Filter by type
    if (filterType !== 'all' && transaction.type !== filterType) {
      return false;
    }
    
    // Filter by search query
    if (searchQuery) {
      const lowerCaseQuery = searchQuery.toLowerCase();
      const matchesDescription = transaction.description?.toLowerCase().includes(lowerCaseQuery);
      const matchesCategory = getCategoryLabel(transaction.category).toLowerCase().includes(lowerCaseQuery);
      const matchesFromAccount = transaction.from_account_id && 
        getAccountName(transaction.from_account_id).toLowerCase().includes(lowerCaseQuery);
      const matchesToAccount = transaction.to_account_id && 
        getAccountName(transaction.to_account_id).toLowerCase().includes(lowerCaseQuery);
      
      return matchesDescription || matchesCategory || matchesFromAccount || matchesToAccount;
    }
    
    return true;
  });

  // Pagination
  const from = page * itemsPerPage;
  const to = Math.min((page + 1) * itemsPerPage, filteredTransactions.length);
  const paginatedTransactions = filteredTransactions.slice(from, to);

  if (loading && !refreshing) {
    return (
      <ModernLayout>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary.main} />
          <Text style={styles.loadingText}>Loading transactions...</Text>
        </View>
      </ModernLayout>
    );
  }

  return (
    <ModernLayout title="Transactions">
      <View style={styles.container}>
        {error ? (
          <Card style={[styles.card, styles.errorCard]}>
            <Card.Content>
              <Text style={styles.errorText}>{error}</Text>
              <Button mode="contained" onPress={fetchData} style={styles.retryButton}>
                Retry
              </Button>
            </Card.Content>
          </Card>
        ) : null}

        {/* Search and Filter */}
        <Card style={styles.card}>
          <Card.Content>
            <Searchbar
              placeholder="Search transactions"
              onChangeText={setSearchQuery}
              value={searchQuery}
              style={styles.searchBar}
            />
            <SegmentedButtons
              value={filterType}
              onValueChange={setFilterType}
              buttons={[
                { value: 'all', label: 'All' },
                { value: 'income', label: 'Income' },
                { value: 'expense', label: 'Expense' },
                { value: 'transfer', label: 'Transfer' },
              ]}
              style={styles.filterButtons}
            />
          </Card.Content>
        </Card>

        {/* Transactions List */}
        <Card style={[styles.card, styles.transactionsCard]}>
          <Card.Content>
            <Title>Transactions</Title>
            {filteredTransactions.length > 0 ? (
              <>
                <ScrollView>
                  {paginatedTransactions.map((transaction) => (
                    <View key={transaction.id} style={styles.transactionItem}>
                      <View style={styles.transactionIconContainer}>
                        <IconButton
                          icon={getTransactionIcon(transaction.type)}
                          size={20}
                          iconColor={getTransactionColor(transaction.type)}
                        />
                      </View>
                      <View style={styles.transactionDetails}>
                        <Text style={styles.transactionDescription}>
                          {transaction.description || 'No description'}
                        </Text>
                        <Text style={styles.transactionCategory}>
                          {getCategoryLabel(transaction.category)}
                        </Text>
                        <Text style={styles.transactionDate}>
                          {formatDate(transaction.date)}
                        </Text>
                        {transaction.from_account_id && (
                          <Text style={styles.transactionAccount}>
                            From: {getAccountName(transaction.from_account_id)}
                          </Text>
                        )}
                        {transaction.to_account_id && (
                          <Text style={styles.transactionAccount}>
                            To: {getAccountName(transaction.to_account_id)}
                          </Text>
                        )}
                      </View>
                      <View style={styles.transactionActions}>
                        <Text
                          style={[
                            styles.transactionAmount,
                            { color: getTransactionColor(transaction.type) },
                          ]}
                        >
                          {transaction.type === 'income' ? '+' : transaction.type === 'expense' ? '-' : ''}
                          ${formatCurrency(transaction.amount)}
                        </Text>
                        <IconButton
                          icon="delete"
                          size={20}
                          onPress={() => handleDeleteTransaction(transaction)}
                        />
                      </View>
                    </View>
                  ))}
                </ScrollView>
                <DataTable.Pagination
                  page={page}
                  numberOfPages={Math.ceil(filteredTransactions.length / itemsPerPage)}
                  onPageChange={page => setPage(page)}
                  label={`${from + 1}-${to} of ${filteredTransactions.length}`}
                />
              </>
            ) : (
              <Text style={styles.emptyText}>
                {searchQuery || filterType !== 'all'
                  ? 'No transactions match your search criteria'
                  : 'No transactions found. Add your first transaction!'}
              </Text>
            )}
          </Card.Content>
        </Card>
      </View>
      <Portal>
        <FloatingButton
          icon="plus"
          onPress={() => setDialogVisible(true)}
        />
      </Portal>
      {/* Transaction Form Dialog */}
      <Portal>
        <Dialog 
          visible={dialogVisible} 
          onDismiss={() => setDialogVisible(false)}
          style={styles.dialogContainer}
        >
          <Dialog.Title>Add Transaction</Dialog.Title>
          <Dialog.Content>
            <Formik
              initialValues={{
                type: transactionType,
                amount: '',
                description: '',
                category: '',
                date: new Date(),
                from_account_id: '',
                to_account_id: '',
              }}
              validationSchema={validationSchema}
              onSubmit={handleCreateTransaction}
              innerRef={formikRef}
            >
              {({ handleChange, handleBlur, handleSubmit, setFieldValue, values, errors, touched }) => (
                <View>
                  {/* Transaction Type */}
                  <View style={styles.formField}>
                    <Text>Transaction Type</Text>
                    <View style={styles.segmentedButtons}>
                      <TouchableOpacity
                        style={[
                          styles.segmentButton,
                          values.type === 'expense' && styles.segmentButtonActive,
                        ]}
                        onPress={() => {
                          setFieldValue('type', 'expense');
                          setFieldValue('to_account_id', '');
                          setTransactionType('expense');
                        }}
                      >
                        <Text style={values.type === 'expense' ? styles.segmentButtonTextActive : null}>
                          Expense
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.segmentButton,
                          values.type === 'income' && styles.segmentButtonActive,
                        ]}
                        onPress={() => {
                          setFieldValue('type', 'income');
                          setFieldValue('from_account_id', '');
                          setTransactionType('income');
                        }}
                      >
                        <Text style={values.type === 'income' ? styles.segmentButtonTextActive : null}>
                          Income
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.segmentButton,
                          values.type === 'transfer' && styles.segmentButtonActive,
                        ]}
                        onPress={() => {
                          setFieldValue('type', 'transfer');
                          setTransactionType('transfer');
                        }}
                      >
                        <Text style={values.type === 'transfer' ? styles.segmentButtonTextActive : null}>
                          Transfer
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Amount */}
                  <TextInput
                    label="Amount"
                    value={values.amount}
                    onChangeText={handleChange('amount')}
                    onBlur={handleBlur('amount')}
                    keyboardType="numeric"
                    style={styles.input}
                    error={touched.amount && errors.amount}
                  />
                  {touched.amount && errors.amount && (
                    <Text style={styles.errorText}>{errors.amount}</Text>
                  )}

                  {/* Description */}
                  <TextInput
                    label="Description"
                    value={values.description}
                    onChangeText={handleChange('description')}
                    onBlur={handleBlur('description')}
                    style={styles.input}
                  />

                  {/* Category */}
                  <TouchableOpacity
                    style={styles.input}
                    onPress={() => {
                      setCategoryDialogVisible(true);
                    }}
                  >
                    <TextInput
                      label="Category"
                      value={values.category ? getCategoryLabel(values.category) : ''}
                      editable={false}
                      right={<TextInput.Icon icon="chevron-down" />}
                      error={touched.category && errors.category}
                    />
                  </TouchableOpacity>
                  {touched.category && errors.category && (
                    <Text style={styles.errorText}>{errors.category}</Text>
                  )}

                  {/* Date */}
                  <TouchableOpacity
                    style={styles.input}
                    onPress={() => setShowDatePicker(true)}
                  >
                    <TextInput
                      label="Date"
                      value={values.date.toLocaleDateString()}
                      editable={false}
                      right={<TextInput.Icon icon="calendar" />}
                    />
                  </TouchableOpacity>

                  {showDatePicker && (
                    <DateTimePicker
                      value={values.date}
                      mode="date"
                      display="default"
                      onChange={(event, selectedDate) => {
                        setShowDatePicker(false);
                        if (selectedDate) {
                          setFieldValue('date', selectedDate);
                        }
                      }}
                    />
                  )}

                  {/* From Account (for expense and transfer) */}
                  {(values.type === 'expense' || values.type === 'transfer') && (
                    <TouchableOpacity
                      style={styles.input}
                      onPress={() => {
                        setSelectedAccountField('from_account_id');
                        setAccountDialogVisible(true);
                      }}
                    >
                      <TextInput
                        label="From Account"
                        value={values.from_account_id ? getAccountName(values.from_account_id) : ''}
                        editable={false}
                        right={<TextInput.Icon icon="chevron-down" />}
                        error={touched.from_account_id && errors.from_account_id}
                      />
                    </TouchableOpacity>
                  )}
                  {touched.from_account_id && errors.from_account_id && (
                    <Text style={styles.errorText}>{errors.from_account_id}</Text>
                  )}

                  {/* To Account (for income and transfer) */}
                  {(values.type === 'income' || values.type === 'transfer') && (
                    <TouchableOpacity
                      style={styles.input}
                      onPress={() => {
                        setSelectedAccountField('to_account_id');
                        setAccountDialogVisible(true);
                      }}
                    >
                      <TextInput
                        label="To Account"
                        value={values.to_account_id ? getAccountName(values.to_account_id) : ''}
                        editable={false}
                        right={<TextInput.Icon icon="chevron-down" />}
                        error={touched.to_account_id && errors.to_account_id}
                      />
                    </TouchableOpacity>
                  )}
                  {touched.to_account_id && errors.to_account_id && (
                    <Text style={styles.errorText}>{errors.to_account_id}</Text>
                  )}

                  <View style={styles.dialogActions}>
                    <Button onPress={() => setDialogVisible(false)}>Cancel</Button>
                    <Button mode="contained" onPress={handleSubmit}>Save</Button>
                  </View>
                </View>
              )}
            </Formik>
          </Dialog.Content>
        </Dialog>
      </Portal>

      {/* Category Selection Dialog */}
      <Portal>
        <Dialog 
          visible={categoryDialogVisible} 
          onDismiss={() => setCategoryDialogVisible(false)}
          style={styles.dialogContainer}
        >
          <Dialog.Title>Select Category</Dialog.Title>
          <Dialog.Content>
            <ScrollView style={styles.selectionList}>
              {transactionCategories
                .filter(cat => cat.type === transactionType || (cat.type === 'transfer' && transactionType === 'transfer'))
                .map((category) => (
                  <TouchableOpacity
                    key={category.value}
                    style={styles.selectionItem}
                    onPress={() => {
                      // Fix: Use formikRef to access the Formik instance
                      formikRef.current?.setFieldValue('category', category.value);
                      setCategoryDialogVisible(false);
                    }}
                  >
                    <Text>{category.label}</Text>
                  </TouchableOpacity>
                ))
              }
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setCategoryDialogVisible(false)}>Cancel</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Account Selection Dialog */}
      <Portal>
        <Dialog 
          visible={accountDialogVisible} 
          onDismiss={() => setAccountDialogVisible(false)}
          style={styles.dialogContainer}
        >
          <Dialog.Title>Select Account</Dialog.Title>
          <Dialog.Content>
            <ScrollView style={styles.selectionList}>
              {accounts.map((account) => (
                                  <TouchableOpacity
                  key={account.id}
                  style={styles.selectionItem}
                  onPress={() => {
                    // Fix: Use formikRef to access the Formik instance
                    formikRef.current?.setFieldValue(selectedAccountField, account.id);
                    setAccountDialogVisible(false);
                  }}
                >
                  <Text>{account.name}</Text>
                  <Text style={styles.accountItemBalance}>${formatCurrency(account.balance)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setAccountDialogVisible(false)}>Cancel</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Delete Confirmation Dialog */}
      <Portal>
        <Dialog 
          visible={deleteConfirmVisible} 
          onDismiss={() => setDeleteConfirmVisible(false)}
          style={styles.dialogContainer}
        >
          <Dialog.Title>Delete Transaction</Dialog.Title>
          <Dialog.Content>
            <Text>
              Are you sure you want to delete this transaction? This action cannot be undone.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteConfirmVisible(false)}>Cancel</Button>
            <Button mode="contained" color="#f44336" onPress={confirmDeleteTransaction}>
              Delete
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ModernLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative', // Ensure proper positioning context for FAB
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.neutral.text.secondary,
  },
  card: {
    marginBottom: spacing.md,
    borderRadius: 8,
    ...shadows.small,
  },
  transactionsCard: {
    flex: 1,
  },
  errorCard: {
    backgroundColor: `${colors.status.error}10`,
  },
  errorText: {
    color: colors.status.error,
    fontSize: 12,
    marginBottom: spacing.sm,
  },
  retryButton: {
    marginTop: spacing.sm,
  },
  searchBar: {
    marginBottom: spacing.md,
  },
  filterButtons: {
    marginBottom: spacing.sm,
  },
  emptyText: {
    textAlign: 'center',
    marginVertical: spacing.md,
    color: colors.neutral.text.secondary,
  },
  transactionItem: {
    flexDirection: 'row',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  transactionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${colors.primary.main}10`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.neutral.text.primary,
  },
  transactionCategory: {
    fontSize: 14,
    color: colors.neutral.text.secondary,
  },
  transactionDate: {
    fontSize: 12,
    color: colors.neutral.text.secondary,
  },
  transactionAccount: {
    fontSize: 12,
    color: colors.neutral.text.secondary,
  },
  transactionActions: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  fab: {
    position: 'absolute',
    margin: spacing.md,
    right: 0,
    bottom: 0,
    backgroundColor: colors.primary.main,
    elevation: 8, // Android shadow
    zIndex: 999, // Ensure it stays on top
  },
  input: {
    marginBottom: spacing.md,
  },
  formField: {
    marginBottom: spacing.md,
  },
  segmentedButtons: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.primary.main,
    overflow: 'hidden',
  },
  segmentButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  segmentButtonActive: {
    backgroundColor: colors.primary.main,
  },
  segmentButtonTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  dialogActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.md,
  },
  selectionList: {
    maxHeight: 300,
  },
  selectionItem: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  accountItemBalance: {
    fontWeight: 'bold',
    color: colors.primary.main,
  },
  dialogContainer: {
    borderRadius: 8,
  },
});

export default Transactions; 