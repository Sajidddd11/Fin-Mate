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

// Initialize express app
const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());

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

// Root route
app.get('/', (req, res) => {
  res.send('Finmate API is running');
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app; 