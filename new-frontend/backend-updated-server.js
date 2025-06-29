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
    origin: "http://localhost:5173", // Vite dev server
    credentials: true,
  }),
);
app.use(express.json());

// Add request logging middleware (optional)
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/bank-sync", bankSyncRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/budgets", budgetRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/notifications", notificationRoutes);

// Root route
app.get("/", (req, res) => {
  res.json({
    message: "Finmate API is running",
    version: "1.0.0",
    endpoints: {
      auth: "/api/auth",
      accounts: "/api/accounts",
      transactions: "/api/transactions",
      bankSync: "/api/bank-sync",
      dashboard: "/api/dashboard",
      budgets: "/api/budgets",
      goals: "/api/goals",
      notifications: "/api/notifications",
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
});

module.exports = app;
