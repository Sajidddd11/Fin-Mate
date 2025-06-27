const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const accountRoutes = require('./routes/accounts');
const transactionRoutes = require('./routes/transactions');
const bankSyncRoutes = require('./routes/bankSync');

// Import bachelor house management routes
const housesRoutes = require('./routes/houses');
const houseExpensesRoutes = require('./routes/houseExpenses');
const mealAttendanceRoutes = require('./routes/mealAttendance');
const { router: balanceTransactionsRoutes } = require('./routes/balanceTransactions');
const expenseTransactionsRoutes = require('./routes/expenseTransactions');

// Initialize express app
const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());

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

// Bachelor house management routes
app.use('/api/houses', housesRoutes);
app.use('/api/house-expenses', houseExpensesRoutes);
app.use('/api/meal-attendance', mealAttendanceRoutes);
app.use('/api/balance-transactions', balanceTransactionsRoutes);
app.use('/api/expense-transactions', expenseTransactionsRoutes);

// Root route
app.get('/', (req, res) => {
  res.send('Finmate API is running');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app; 