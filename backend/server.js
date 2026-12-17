const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const swaggerUi = require('swagger-ui-express');
const swaggerSpecs = require('./config/swagger');
const passport = require('./config/passport');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const accountRoutes = require('./routes/accounts');
const transactionRoutes = require('./routes/transactions');
const bankSyncRoutes = require('./routes/bankSync');
const budgetRoutes = require('./routes/budgets');
const goalRoutes = require('./routes/goals');
const analyticsRoutes = require('./routes/analytics');
const smsRoutes = require('./routes/sms');
const subscriptionRoutes = require('./routes/subscription');
const applinkConfig = require('./config/applink');
const subscriptionService = require('./services/subscriptionService');

// Import bachelor house management routes
const housesRoutes = require('./routes/houses');
const houseExpensesRoutes = require('./routes/houseExpenses');
const mealAttendanceRoutes = require('./routes/mealAttendance');
const { router: balanceTransactionsRoutes } = require('./routes/balanceTransactions');
const expenseTransactionsRoutes = require('./routes/expenseTransactions');
const balanceAdjustmentsRoutes = require('./routes/balanceAdjustments');

// Initialize express app
const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Initialize Passport
app.use(passport.initialize());

// Debug middleware for logging requests
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/bank-sync', bankSyncRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/sms', smsRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.post('/api/notify', subscriptionRoutes.handleNotifyWebhook);

// Bachelor house management routes
app.use('/api/houses', housesRoutes);
app.use('/api/house-expenses', houseExpensesRoutes);
app.use('/api/meal-attendance', mealAttendanceRoutes);
app.use('/api/balance-transactions', balanceTransactionsRoutes);
app.use('/api/expense-transactions', expenseTransactionsRoutes);
app.use('/api/balance-adjustments', balanceAdjustmentsRoutes);

// Root route
app.get('/', (req, res) => {
  res.send('Finmate API is running');
});

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpecs, { explorer: true }));

// Error handling middleware
app.use((err, req, res, next) => {
  // Applink callbacks must always acknowledge HTTP 200 S1000 even on malformed JSON
  if (req.path === '/api/notify' || req.path === '/api/subscription/notify') {
    console.warn('[Applink][Notify] Malformed payload acknowledged and discarded:', err.message);
    return res.status(200).json({ statusCode: 'S1000', statusDetail: 'Success' });
  }

  console.error('Global error handler:', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  
  // Log SMS processing method
  const smsMethod = (process.env.SMS_PROCESSING_METHOD || 'regex').toLowerCase();
  console.log(`SMS Processing Method: ${smsMethod.toUpperCase()}`);
  
  if (smsMethod === 'llm') {
    const openaiModel = process.env.OPENAI_MODEL || 'gpt-4-turbo';
    console.log(`Using OpenAI model: ${openaiModel}`);
    
    if (!process.env.OPENAI_API_KEY) {
      console.warn('WARNING: OpenAI API key is not set. LLM-based SMS processing will fail.');
    }
  }

  // Log redacted Applink configuration summary
  console.log('Applink Config:', applinkConfig.describeConfig());

  // Periodic background reconciliation for stale/pending subscriptions (every 6 hours)
  if (applinkConfig.isApplinkConfigured()) {
    const RECONCILE_INTERVAL_MS = 6 * 60 * 60 * 1000;
    const timer = setInterval(() => {
      subscriptionService.reconcileStaleSubscriptions().catch((err) => {
        console.error('[Applink][Reconcile] Sweep error:', err.message);
      });
    }, RECONCILE_INTERVAL_MS);
    if (typeof timer.unref === 'function') {
      timer.unref();
    }
  }
});

module.exports = app; 