const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require("./routes/auth");
const accountRoutes = require("./routes/accounts");
const transactionRoutes = require("./routes/transactions");
const bankSyncRoutes = require("./routes/bankSync");

// Import new routes
const dashboardRoutes = require("./routes/dashboard");
const budgetRoutes = require("./routes/budgets");
const goalRoutes = require("./routes/goals");
const notificationRoutes = require("./routes/notifications");

// Initialize express app
const app = express();
const PORT = process.env.PORT || 4444;

// Middlewares
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:3000"], // Allow both Vite and potential other ports
    credentials: true,
  }),
);
app.use(express.json());

// Add request logging middleware (optional - helpful for debugging)
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/bank-sync", bankSyncRoutes);

// New routes for frontend integration
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/budgets", budgetRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/notifications", notificationRoutes);

// Root route with API documentation
app.get("/", (req, res) => {
  res.json({
    message: "Finmate API is running",
    version: "1.0.0",
    documentation: {
      auth: {
        login: "POST /api/auth/login",
        register: "POST /api/auth/register",
      },
      accounts: {
        list: "GET /api/accounts",
        create: "POST /api/accounts",
        update: "PUT /api/accounts/:id",
        delete: "DELETE /api/accounts/:id",
      },
      transactions: {
        list: "GET /api/transactions",
        create: "POST /api/transactions",
        update: "PUT /api/transactions/:id",
        delete: "DELETE /api/transactions/:id",
      },
      dashboard: {
        overview: "GET /api/dashboard/overview",
        recentTransactions: "GET /api/dashboard/recent-transactions",
        accountsSummary: "GET /api/dashboard/accounts-summary",
      },
      budgets: {
        list: "GET /api/budgets",
        create: "POST /api/budgets",
        update: "PUT /api/budgets/:id",
        delete: "DELETE /api/budgets/:id",
      },
      goals: {
        list: "GET /api/goals",
        create: "POST /api/goals",
        update: "PUT /api/goals/:id",
        delete: "DELETE /api/goals/:id",
        addContribution: "POST /api/goals/:id/contribution",
      },
      notifications: {
        list: "GET /api/notifications",
        markRead: "POST /api/notifications/:id/read",
        test: "POST /api/notifications/test",
      },
      bankSync: {
        formats: "GET /api/bank-sync/formats",
        senders: "GET /api/bank-sync/senders",
        processMobile: "POST /api/bank-sync/process-mobile",
        processWeb: "POST /api/bank-sync/process/:apiKey",
      },
    },
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error("Error:", error);
  res.status(500).json({
    message: error.message || "Internal server error",
    ...(process.env.NODE_ENV === "development" && { stack: error.stack }),
  });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({
    message: "Route not found",
    path: req.originalUrl,
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Finmate API server running on port ${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}/`);
  console.log(`🔗 API Base: http://localhost:${PORT}/api`);
  console.log(`📱 Frontend URL: http://localhost:5173`);
});

module.exports = app;
