import { Formik } from 'formik';
import React, { useEffect, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import {
    ActivityIndicator,
    Button,
    Card,
    Chip,
    DataTable,
    Dialog,
    IconButton,
    Portal,
    Switch,
    Text,
    TextInput,
    Title
} from 'react-native-paper';
import * as Yup from 'yup';
import ModernLayout from '../components/ModernLayout';
import { accountService } from '../services/api';
import { colors, shadows, spacing } from '../theme';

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

const accountColors = [
  '#1976d2', // Blue
  '#673ab7', // Deep Purple
  '#2196f3', // Light Blue
  '#3f51b5', // Indigo
  '#03a9f4', // Cyan
  '#009688', // Teal
];

const Accounts = () => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [dialogMode, setDialogMode] = useState('create');
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [isBankAccount, setIsBankAccount] = useState(false);
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState(null);
  const [typeDialogVisible, setTypeDialogVisible] = useState(false);
  const [bankDialogVisible, setBankDialogVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [selectedAccountForMenu, setSelectedAccountForMenu] = useState(null);
  const formikRef = useRef(null);

  const validationSchema = Yup.object().shape({
    name: Yup.string().required('Name is required'),
    type: Yup.string().required('Type is required'),
    initial_balance: Yup.number().required('Initial balance is required'),
    balance: Yup.number().required('Balance is required'),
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
  });

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const data = await accountService.getAccounts();
      setAccounts(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching accounts:', err);
      setError('Failed to fetch accounts');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAccounts();
  };

  const handleCreateAccount = async (values) => {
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
        setAccounts(accounts.map((acc) => (acc.id === updatedAccount.id ? updatedAccount : acc)));
      }
      setDialogVisible(false);
    } catch (err) {
      setError('Failed to save account');
    }
  };

  const handleOpenCreateDialog = () => {
    setDialogMode('create');
    setSelectedAccount(null);
    setIsBankAccount(false);
    setDialogVisible(true);
  };

  const handleOpenEditDialog = (account) => {
    setDialogMode('edit');
    setSelectedAccount(account);
    setIsBankAccount(account.is_bank_account || false);
    setDialogVisible(true);
  };

  const handleDeleteAccount = (account) => {
    setAccountToDelete(account);
    setDeleteConfirmVisible(true);
  };

  const confirmDeleteAccount = async () => {
    if (accountToDelete) {
      try {
        await accountService.deleteAccount(accountToDelete.id);
        setAccounts(accounts.filter((acc) => acc.id !== accountToDelete.id));
        setDeleteConfirmVisible(false);
        setAccountToDelete(null);
      } catch (err) {
        setError('Failed to delete account');
      }
    }
  };

  const handleOpenMenu = (account) => {
    setSelectedAccountForMenu(account);
    setMenuVisible(true);
  };

  const formatCurrency = (amount) => {
    return parseFloat(amount).toFixed(2);
  };

  if (loading && !refreshing) {
    return (
      <ModernLayout>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary.main} />
          <Text style={styles.loadingText}>Loading accounts...</Text>
        </View>
      </ModernLayout>
    );
  }

  return (
    <ModernLayout title="Accounts">
      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Summary Card */}
        <Card style={styles.card}>
          <Card.Content>
            <Title>Accounts Summary</Title>
            <Text style={styles.summaryText}>
              Total Balance: ${accounts.reduce((sum, acc) => sum + parseFloat(acc.balance), 0).toFixed(2)}
            </Text>
            <Text>Total Accounts: {accounts.length}</Text>
          </Card.Content>
        </Card>

        {/* Add Account Button */}
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginVertical: 16 }}>
          <Button
            mode="contained"
            icon="plus"
            onPress={handleOpenCreateDialog}
            style={{ borderRadius: 24, paddingHorizontal: 16 }}
            labelStyle={{ fontWeight: 'bold', fontSize: 16 }}
          >
            Add Account
          </Button>
        </View>

        {error ? (
          <Card style={[styles.card, styles.errorCard]}>
            <Card.Content>
              <Text style={styles.errorText}>{error}</Text>
              <Button mode="contained" onPress={fetchAccounts} style={styles.retryButton}>
                Retry
              </Button>
            </Card.Content>
          </Card>
        ) : null}

        {/* Accounts List */}
        <Card style={styles.card}>
          <Card.Content>
            <Title>Your Accounts</Title>
            {accounts.length > 0 ? (
              <DataTable>
                <DataTable.Header>
                  <DataTable.Title>Name</DataTable.Title>
                  <DataTable.Title numeric>Balance</DataTable.Title>
                  <DataTable.Title style={styles.actionsColumn}>Actions</DataTable.Title>
                </DataTable.Header>

                {accounts.map((account, index) => (
                  <DataTable.Row key={account.id}>
                    <DataTable.Cell>
                      <View>
                        <Text>{account.name}</Text>
                        <Chip 
                          style={[styles.typeChip, { backgroundColor: accountColors[index % accountColors.length] + '20' }]}
                          textStyle={{ color: accountColors[index % accountColors.length] }}
                        >
                          {account.type}
                        </Chip>
                      </View>
                    </DataTable.Cell>
                    <DataTable.Cell numeric>
                      <Text style={styles.balanceText}>${formatCurrency(account.balance)}</Text>
                    </DataTable.Cell>
                    <DataTable.Cell style={styles.actionsColumn}>
                      <View style={styles.actionsContainer}>
                        <IconButton
                          icon="pencil"
                          size={20}
                          onPress={() => handleOpenEditDialog(account)}
                        />
                        <IconButton
                          icon="delete"
                          size={20}
                          onPress={() => handleDeleteAccount(account)}
                        />
                      </View>
                    </DataTable.Cell>
                  </DataTable.Row>
                ))}
              </DataTable>
            ) : (
              <Text style={styles.emptyText}>No accounts found. Add your first account!</Text>
            )}
          </Card.Content>
        </Card>
      </ScrollView>

      {/* Account Form Dialog */}
      <Portal>
        <Dialog 
          visible={dialogVisible} 
          onDismiss={() => setDialogVisible(false)}
          style={styles.dialogContainer}
        >
          <Dialog.Title>{dialogMode === 'create' ? 'Create Account' : 'Edit Account'}</Dialog.Title>
          <Dialog.Content>
            <Formik
              initialValues={{
                name: selectedAccount?.name || '',
                type: selectedAccount?.type || '',
                initial_balance: selectedAccount?.initial_balance?.toString() || '0',
                balance: selectedAccount?.balance?.toString() || '0',
                is_bank_account: selectedAccount?.is_bank_account || false,
                bank_name: selectedAccount?.bank_name || '',
                account_number: selectedAccount?.account_number || '',
                card_number: selectedAccount?.card_number || '',
              }}
              validationSchema={validationSchema}
              onSubmit={handleCreateAccount}
              innerRef={formikRef}
            >
              {({ handleChange, handleBlur, handleSubmit, setFieldValue, values, errors, touched }) => (
                <View>
                  {/* Account Name */}
                  <TextInput
                    label="Account Name"
                    value={values.name}
                    onChangeText={handleChange('name')}
                    onBlur={handleBlur('name')}
                    style={styles.input}
                    error={touched.name && errors.name}
                  />
                  {touched.name && errors.name && (
                    <Text style={styles.errorText}>{errors.name}</Text>
                  )}

                  {/* Account Type */}
                  <TouchableOpacity
                    style={styles.input}
                    onPress={() => setTypeDialogVisible(true)}
                  >
                    <TextInput
                      label="Account Type"
                      value={values.type ? accountTypes.find(t => t.value === values.type)?.label : ''}
                      editable={false}
                      right={<TextInput.Icon icon="chevron-down" />}
                      error={touched.type && errors.type}
                    />
                  </TouchableOpacity>
                  {touched.type && errors.type && (
                    <Text style={styles.errorText}>{errors.type}</Text>
                  )}

                  {/* Initial Balance */}
                  {dialogMode === 'create' && (
                    <>
                      <TextInput
                        label="Initial Balance"
                        value={values.initial_balance}
                        onChangeText={(text) => {
                          setFieldValue('initial_balance', text);
                          setFieldValue('balance', text);
                        }}
                        onBlur={handleBlur('initial_balance')}
                        keyboardType="numeric"
                        style={styles.input}
                        error={touched.initial_balance && errors.initial_balance}
                      />
                      {touched.initial_balance && errors.initial_balance && (
                        <Text style={styles.errorText}>{errors.initial_balance}</Text>
                      )}
                    </>
                  )}

                  {/* Current Balance (only for edit) */}
                  {dialogMode === 'edit' && (
                    <>
                      <TextInput
                        label="Current Balance"
                        value={values.balance}
                        onChangeText={handleChange('balance')}
                        onBlur={handleBlur('balance')}
                        keyboardType="numeric"
                        style={styles.input}
                        error={touched.balance && errors.balance}
                      />
                      {touched.balance && errors.balance && (
                        <Text style={styles.errorText}>{errors.balance}</Text>
                      )}
                    </>
                  )}

                  {/* Bank Account Toggle */}
                  <View style={styles.switchContainer}>
                    <Text>Is Bank Account?</Text>
                    <Switch
                      value={values.is_bank_account}
                      onValueChange={(value) => {
                        setIsBankAccount(value);
                        setFieldValue('is_bank_account', value);
                      }}
                    />
                  </View>

                  {/* Bank Account Details */}
                  {values.is_bank_account && (
                    <>
                      <TouchableOpacity
                        style={styles.input}
                        onPress={() => setBankDialogVisible(true)}
                      >
                        <TextInput
                          label="Bank Name"
                          value={values.bank_name ? bankOptions.find(b => b.value === values.bank_name)?.label : values.bank_name}
                          editable={false}
                          right={<TextInput.Icon icon="chevron-down" />}
                          error={touched.bank_name && errors.bank_name}
                        />
                      </TouchableOpacity>
                      {touched.bank_name && errors.bank_name && (
                        <Text style={styles.errorText}>{errors.bank_name}</Text>
                      )}

                      <TextInput
                        label="Account Number"
                        value={values.account_number}
                        onChangeText={handleChange('account_number')}
                        onBlur={handleBlur('account_number')}
                        style={styles.input}
                        error={touched.account_number && errors.account_number}
                      />
                      {touched.account_number && errors.account_number && (
                        <Text style={styles.errorText}>{errors.account_number}</Text>
                      )}

                      <TextInput
                        label="Card Number (Optional)"
                        value={values.card_number}
                        onChangeText={handleChange('card_number')}
                        onBlur={handleBlur('card_number')}
                        style={styles.input}
                      />
                    </>
                  )}

                  <View style={styles.dialogActions}>
                    <Button onPress={() => setDialogVisible(false)}>Cancel</Button>
                    <Button mode="contained" onPress={handleSubmit}>
                      {dialogMode === 'create' ? 'Create' : 'Update'}
                    </Button>
                  </View>
                </View>
              )}
            </Formik>
          </Dialog.Content>
        </Dialog>
      </Portal>

      {/* Account Type Selection Dialog */}
      <Portal>
        <Dialog 
          visible={typeDialogVisible} 
          onDismiss={() => setTypeDialogVisible(false)}
          style={styles.dialogContainer}
        >
          <Dialog.Title>Select Account Type</Dialog.Title>
          <Dialog.Content>
            <ScrollView style={styles.selectionList}>
              {accountTypes.map((type) => (
                <TouchableOpacity
                  key={type.value}
                  style={styles.selectionItem}
                  onPress={() => {
                    if (formikRef.current) {
                      formikRef.current.setFieldValue('type', type.value);
                    }
                    setTypeDialogVisible(false);
                  }}
                >
                  <Text>{type.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setTypeDialogVisible(false)}>Cancel</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Bank Selection Dialog */}
      <Portal>
        <Dialog 
          visible={bankDialogVisible} 
          onDismiss={() => setBankDialogVisible(false)}
          style={styles.dialogContainer}
        >
          <Dialog.Title>Select Bank</Dialog.Title>
          <Dialog.Content>
            <ScrollView style={styles.selectionList}>
              {bankOptions.map((bank) => (
                <TouchableOpacity
                  key={bank.value}
                  style={styles.selectionItem}
                  onPress={() => {
                    if (formikRef.current) {
                      formikRef.current.setFieldValue('bank_name', bank.value);
                    }
                    setBankDialogVisible(false);
                  }}
                >
                  <Text>{bank.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setBankDialogVisible(false)}>Cancel</Button>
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
          <Dialog.Title>Delete Account</Dialog.Title>
          <Dialog.Content>
            <Text>
              Are you sure you want to delete the account "{accountToDelete?.name}"? This action cannot be undone.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteConfirmVisible(false)}>Cancel</Button>
            <Button mode="contained" color="#f44336" onPress={confirmDeleteAccount}>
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
  summaryText: {
    fontSize: 24,
    fontWeight: 'bold',
    marginVertical: spacing.sm,
    color: colors.primary.main,
  },
  emptyText: {
    textAlign: 'center',
    marginVertical: spacing.md,
    color: colors.neutral.text.secondary,
  },
  typeChip: {
    marginTop: spacing.xs,
    height: 24,
    alignSelf: 'flex-start',
  },
  balanceText: {
    fontWeight: 'bold',
  },
  actionsColumn: {
    justifyContent: 'center',
    maxWidth: 100,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  fab: {
    position: 'absolute',
    margin: spacing.md,
    right: 0,
    bottom: 0,
    backgroundColor: colors.primary.main,
  },
  input: {
    marginBottom: spacing.md,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: spacing.md,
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
  },
  dialogContainer: {
    borderRadius: 8,
  },
});

export default Accounts; 