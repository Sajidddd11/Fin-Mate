import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Formik } from 'formik';
import React, { useEffect, useRef, useState } from 'react';
import { Dimensions, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ActivityIndicator, Dialog, Divider, Portal, Text, TextInput } from 'react-native-paper';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withTiming
} from 'react-native-reanimated';
import * as Yup from 'yup';
import ModernLayout from '../components/ModernLayout';
import { Button, Card, FloatingButton } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { accountService, transactionService } from '../services/api';
import { colors, shadows, spacing } from '../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Account card colors
const accountColors = [
  colors.primary.main,
  colors.secondary.main,
  colors.accent.main,
  '#673ab7', // Deep Purple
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

const Dashboard = () => {
  const { user } = useAuth();
  const navigation = useNavigation();
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [transactionType, setTransactionType] = useState('expense');
  const [categoryDialogVisible, setCategoryDialogVisible] = useState(false);
  const [accountDialogVisible, setAccountDialogVisible] = useState(false);
  const [selectedAccountField, setSelectedAccountField] = useState('');
  const formikRef = useRef(null);
  
  // Animation values
  const fadeAnim = useSharedValue(0);
  const slideAnim = useSharedValue(50);
  const scaleAnim = useSharedValue(0.9);
  
  // Start animations when component mounts
  useEffect(() => {
    fadeAnim.value = withTiming(1, { duration: 500 });
    slideAnim.value = withTiming(0, { duration: 500 });
    scaleAnim.value = withTiming(1, { duration: 500, easing: Easing.out(Easing.back()) });
  }, []);
  
  // Animated styles
  const fadeAnimStyle = useAnimatedStyle(() => {
    return {
      opacity: fadeAnim.value,
    };
  });
  
  const slideAnimStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateY: slideAnim.value },
      ],
    };
  });
  
  const scaleAnimStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { scale: scaleAnim.value },
      ],
    };
  });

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

  const getTotalBalance = () => {
    return accounts.reduce((total, account) => total + parseFloat(account.balance), 0).toFixed(2);
  };

  const getRecentTransactions = () => {
    return [...transactions]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);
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
    return account ? account.name : '';
  };

  if (loading && !refreshing) {
    return (
      <ModernLayout>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary.main} />
          <Text style={styles.loadingText}>Loading dashboard...</Text>
        </View>
      </ModernLayout>
    );
  }

  return (
    <ModernLayout title="Dashboard">
      <View style={styles.rootContainer}>
        {refreshing ? (
          <ActivityIndicator size="large" color={colors.primary.main} style={styles.loadingIndicator} />
        ) : (
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollViewContent}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          >
            {error ? (
              <Card style={styles.errorCard}>
                <View style={styles.errorContent}>
                  <MaterialCommunityIcons name="alert-circle" size={24} color={colors.status.error} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
                <Button mode="contained" onPress={fetchData} style={styles.retryButton}>
                  Retry
                </Button>
              </Card>
            ) : null}

            {/* Welcome Section */}
            <Animated.View style={[styles.section, fadeAnimStyle]}>
              <LinearGradient
                colors={[colors.primary.main, colors.primary.dark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.welcomeCard}
              >
                <View style={styles.welcomeContent}>
                  <View>
                    <Text style={styles.welcomeText}>Welcome back,</Text>
                    <Text style={styles.userName}>{user?.name || 'User'}</Text>
                  </View>
                  <View style={styles.balanceContainer}>
                    <Text style={styles.balanceLabel}>Total Balance</Text>
                    <Text style={styles.balanceAmount}>${getTotalBalance()}</Text>
                  </View>
                </View>
              </LinearGradient>
            </Animated.View>

            {/* Quick Actions */}
            <Animated.View style={[styles.section, slideAnimStyle]}>
              <Text style={styles.sectionTitle}>Quick Actions</Text>
              <View style={styles.quickActions}>
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => {
                    setTransactionType('expense');
                    setDialogVisible(true);
                  }}
                >
                  <View style={[styles.actionIcon, { backgroundColor: `${colors.status.error}20` }]}>
                    <MaterialCommunityIcons name="arrow-up" size={24} color={colors.status.error} />
                  </View>
                  <Text style={styles.actionText}>Expense</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => {
                    setTransactionType('income');
                    setDialogVisible(true);
                  }}
                >
                  <View style={[styles.actionIcon, { backgroundColor: `${colors.status.success}20` }]}>
                    <MaterialCommunityIcons name="arrow-down" size={24} color={colors.status.success} />
                  </View>
                  <Text style={styles.actionText}>Income</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => {
                    setTransactionType('transfer');
                    setDialogVisible(true);
                  }}
                >
                  <View style={[styles.actionIcon, { backgroundColor: `${colors.primary.main}20` }]}>
                    <MaterialCommunityIcons name="swap-horizontal" size={24} color={colors.primary.main} />
                  </View>
                  <Text style={styles.actionText}>Transfer</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => navigation.navigate('Accounts')}
                >
                  <View style={[styles.actionIcon, { backgroundColor: `${colors.secondary.main}20` }]}>
                    <MaterialCommunityIcons name="bank" size={24} color={colors.secondary.main} />
                  </View>
                  <Text style={styles.actionText}>Accounts</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>

            {/* Accounts Grid */}
            <Animated.View style={[styles.section, scaleAnimStyle]}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Your Accounts</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Accounts')}>
                  <Text style={styles.viewAllText}>View All</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.accountsGrid}>
                {accounts.length === 0 ? (
                  <Card style={styles.emptyAccountCard}>
                    <MaterialCommunityIcons name="bank-plus" size={32} color={colors.neutral.placeholder} />
                    <Text style={styles.emptyText}>No accounts yet</Text>
                    <Button 
                      mode="contained" 
                      onPress={() => navigation.navigate('Accounts')}
                      style={styles.addAccountButton}
                    >
                      Add Account
                    </Button>
                  </Card>
                ) : (
                  accounts.map((account, index) => (
                    <TouchableOpacity 
                      key={account.id} 
                      onPress={() => navigation.navigate('Accounts')}
                      style={styles.accountCardWrapper}
                    >
                      <LinearGradient
                        colors={[accountColors[index % accountColors.length], accountColors[(index + 1) % accountColors.length]]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.accountCard}
                      >
                        <View style={styles.accountCardHeader}>
                          <Text style={styles.accountName}>{account.name}</Text>
                          <View style={styles.accountTypeContainer}>
                            <Text style={styles.accountType}>{account.type}</Text>
                          </View>
                        </View>
                        
                        <View style={styles.accountCardFooter}>
                          <Text style={styles.accountBalance}>${formatCurrency(account.balance)}</Text>
                        </View>
                      </LinearGradient>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            </Animated.View>

            {/* Recent Transactions */}
            <Animated.View style={[styles.section, fadeAnimStyle]}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recent Transactions</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Transactions')}>
                  <Text style={styles.viewAllText}>View All</Text>
                </TouchableOpacity>
              </View>
              
              <Card style={styles.transactionsCard}>
                {getRecentTransactions().length === 0 ? (
                  <View style={styles.emptyTransactions}>
                    <MaterialCommunityIcons name="receipt" size={32} color={colors.neutral.placeholder} />
                    <Text style={styles.emptyText}>No transactions yet</Text>
                  </View>
                ) : (
                  getRecentTransactions().map((transaction, index) => (
                    <React.Fragment key={transaction.id}>
                      <View style={styles.transactionItem}>
                        <View style={[
                          styles.transactionIconContainer, 
                          { backgroundColor: `${getTransactionColor(transaction.type)}20` }
                        ]}>
                          <MaterialCommunityIcons 
                            name={getTransactionIcon(transaction.type)} 
                            size={24} 
                            color={getTransactionColor(transaction.type)} 
                          />
                        </View>
                        
                        <View style={styles.transactionDetails}>
                          <Text style={styles.transactionDescription}>
                            {transaction.description || 
                              getCategoryLabel(transaction.category) || 
                              transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)
                            }
                          </Text>
                          <Text style={styles.transactionDate}>{formatDate(transaction.date)}</Text>
                        </View>
                        
                        <Text style={[
                          styles.transactionAmount,
                          { color: getTransactionColor(transaction.type) }
                        ]}>
                          {transaction.type === 'expense' ? '-' : ''}
                          ${formatCurrency(transaction.amount)}
                        </Text>
                      </View>
                      
                      {index < getRecentTransactions().length - 1 && (
                        <Divider style={styles.transactionDivider} />
                      )}
                    </React.Fragment>
                  ))
                )}
              </Card>
            </Animated.View>
          </ScrollView>
        )}
        <Portal>
          <FloatingButton
            icon="plus"
            onPress={() => setDialogVisible(true)}
          />
        </Portal>
      </View>
      
      {/* Transaction Form Dialog */}
      <Portal>
        <Dialog 
          visible={dialogVisible} 
          onDismiss={() => setDialogVisible(false)}
          style={styles.dialogContainer}
        >
          <Dialog.Title style={styles.dialogTitle}>Add Transaction</Dialog.Title>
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
                    <Text style={styles.fieldLabel}>Transaction Type</Text>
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
                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>Amount</Text>
                    <TextInput
                      value={values.amount}
                      onChangeText={handleChange('amount')}
                      onBlur={handleBlur('amount')}
                      keyboardType="numeric"
                      style={styles.dialogInput}
                      mode="flat"
                      underlineColor="transparent"
                      error={touched.amount && errors.amount}
                    />
                  </View>
                  {touched.amount && errors.amount && (
                    <Text style={styles.errorText}>{errors.amount}</Text>
                  )}

                  {/* Description */}
                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>Description</Text>
                    <TextInput
                      value={values.description}
                      onChangeText={handleChange('description')}
                      onBlur={handleBlur('description')}
                      style={styles.dialogInput}
                      mode="flat"
                      underlineColor="transparent"
                    />
                  </View>

                  {/* Category */}
                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>Category</Text>
                    <TouchableOpacity
                      onPress={() => {
                        setCategoryDialogVisible(true);
                      }}
                    >
                      <TextInput
                        value={values.category ? getCategoryLabel(values.category) : ''}
                        editable={false}
                        style={styles.dialogInput}
                        mode="flat"
                        underlineColor="transparent"
                        right={<TextInput.Icon icon="chevron-down" />}
                        error={touched.category && errors.category}
                      />
                    </TouchableOpacity>
                  </View>
                  {touched.category && errors.category && (
                    <Text style={styles.errorText}>{errors.category}</Text>
                  )}

                  {/* From Account (for expense and transfer) */}
                  {(values.type === 'expense' || values.type === 'transfer') && (
                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>From Account</Text>
                      <TouchableOpacity
                        onPress={() => {
                          setSelectedAccountField('from_account_id');
                          setAccountDialogVisible(true);
                        }}
                      >
                        <TextInput
                          value={values.from_account_id ? getAccountName(values.from_account_id) : ''}
                          editable={false}
                          style={styles.dialogInput}
                          mode="flat"
                          underlineColor="transparent"
                          right={<TextInput.Icon icon="chevron-down" />}
                          error={touched.from_account_id && errors.from_account_id}
                        />
                      </TouchableOpacity>
                    </View>
                  )}
                  {touched.from_account_id && errors.from_account_id && (
                    <Text style={styles.errorText}>{errors.from_account_id}</Text>
                  )}

                  {/* To Account (for income and transfer) */}
                  {(values.type === 'income' || values.type === 'transfer') && (
                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>To Account</Text>
                      <TouchableOpacity
                        onPress={() => {
                          setSelectedAccountField('to_account_id');
                          setAccountDialogVisible(true);
                        }}
                      >
                        <TextInput
                          value={values.to_account_id ? getAccountName(values.to_account_id) : ''}
                          editable={false}
                          style={styles.dialogInput}
                          mode="flat"
                          underlineColor="transparent"
                          right={<TextInput.Icon icon="chevron-down" />}
                          error={touched.to_account_id && errors.to_account_id}
                        />
                      </TouchableOpacity>
                    </View>
                  )}
                  {touched.to_account_id && errors.to_account_id && (
                    <Text style={styles.errorText}>{errors.to_account_id}</Text>
                  )}

                  <View style={styles.dialogButtonContainer}>
                    <TouchableOpacity 
                      style={styles.dialogButton} 
                      onPress={() => setDialogVisible(false)}
                    >
                      <Text style={styles.dialogButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.dialogButton, styles.dialogButtonPrimary]} 
                      onPress={handleSubmit}
                    >
                      <Text style={styles.dialogButtonTextPrimary}>Continue</Text>
                    </TouchableOpacity>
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
    </ModernLayout>
  );
};

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    position: 'relative',
  },
  contentContainer: {
    flex: 1,
  },
  errorText: {
    color: colors.status.error,
    fontSize: 12,
    marginBottom: spacing.sm,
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
  section: {
    marginBottom: spacing.md,
  },
  errorCard: {
    marginBottom: spacing.lg,
    padding: spacing.md,
    backgroundColor: `${colors.status.error}10`,
  },
  errorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  retryButton: {
    alignSelf: 'flex-end',
  },
  welcomeCard: {
    borderRadius: 16,
    padding: spacing.md,
    ...shadows.medium,
  },
  welcomeContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  balanceContainer: {
    alignItems: 'flex-end',
  },
  balanceLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  balanceAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: spacing.md,
    color: colors.neutral.text.primary,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  viewAllText: {
    color: colors.primary.main,
    fontWeight: '500',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  actionButton: {
    alignItems: 'center',
    width: '22%',
  },
  actionIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  actionText: {
    fontSize: 12,
    color: colors.neutral.text.primary,
  },
  accountsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  accountCardWrapper: {
    width: '48.5%',
    marginBottom: spacing.md,
  },
  accountCard: {
    height: 70,
    borderRadius: 10,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    justifyContent: 'space-between',
  },
  emptyAccountCard: {
    width: '100%',
    height: 120,
    borderRadius: 16,
    padding: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: colors.neutral.text.secondary,
    marginVertical: spacing.sm,
  },
  addAccountButton: {
    marginTop: spacing.sm,
  },
  accountCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  accountName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: 'white',
    flex: 1,
  },
  accountTypeContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: 8,
  },
  accountType: {
    fontSize: 10,
    color: 'white',
  },
  accountCardFooter: {
    marginTop: 2,
  },
  accountBalance: {
    fontSize: 15,
    fontWeight: 'bold',
    color: 'white',
  },
  transactionsCard: {
    padding: spacing.md,
  },
  emptyTransactions: {
    alignItems: 'center',
    padding: spacing.lg,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  transactionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 16,
    color: colors.neutral.text.primary,
  },
  transactionDate: {
    fontSize: 12,
    color: colors.neutral.text.secondary,
    marginTop: 2,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  transactionDivider: {
    marginVertical: spacing.xs,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: colors.primary.main,
    zIndex: 999, // Ensure it stays on top
    elevation: 8, // Android shadow
  },
  dialogContainer: {
    borderRadius: 8,
    backgroundColor: 'white',
    width: '90%',
    alignSelf: 'center',
  },
  dialogTitle: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: 'bold',
  },
  fieldLabel: {
    marginBottom: spacing.xs,
    fontSize: 16,
  },
  inputContainer: {
    marginBottom: spacing.md,
    backgroundColor: '#f5f5fa',
    borderRadius: 8,
    padding: spacing.sm,
  },
  inputLabel: {
    fontSize: 16,
    marginBottom: 4,
    color: colors.neutral.text.primary,
  },
  dialogInput: {
    backgroundColor: 'transparent',
    height: 40,
    paddingHorizontal: 0,
  },
  formField: {
    marginBottom: spacing.md,
  },
  segmentedButtons: {
    flexDirection: 'row',
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#f0f0f5',
  },
  segmentButton: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  segmentButtonActive: {
    backgroundColor: colors.primary.main,
  },
  segmentButtonTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  dialogButtonContainer: {
    flexDirection: 'row',
    marginTop: spacing.md,
  },
  dialogButton: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderRadius: 25,
  },
  dialogButtonPrimary: {
    backgroundColor: colors.primary.main,
    marginLeft: spacing.sm,
  },
  dialogButtonText: {
    fontSize: 16,
    color: colors.neutral.text.primary,
  },
  dialogButtonTextPrimary: {
    fontSize: 16,
    color: 'white',
    fontWeight: 'bold',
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
  loadingIndicator: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingBottom: spacing.xl,
  },
});

export default Dashboard; 