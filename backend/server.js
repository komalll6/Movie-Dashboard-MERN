// import express from "express";
// import cors from "cors";
// import dotenv from "dotenv";
// import connectDB from "./config/db.js";

// import authRoutes from "./api/router/authRoutes.js";
// import watchlistRoutes from "./api/router/watchlistRoutes.js";

// // Load environment variables
// dotenv.config();

// const app = express();

// // ✅ FIX: Allow origins (5173, 5174, etc.) & Authorization headers for JWT
// app.use(
//   cors({
//     origin: [
//       "http://localhost:5173",
//       "http://localhost:5174",
//       "http://127.0.0.1:5173",
//       "http://127.0.0.1:5174",
//     ],
//     credentials: true,
//     methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
//     allowedHeaders: ["Content-Type", "Authorization"],
//   })
// );

// app.use(express.json());

// // Database Connection
// connectDB();

// // Test Route
// app.get("/", (req, res) => {
//   res.send("Backend API is running successfully!");
// });

// // API Routes
// app.use("/api/auth", authRoutes);
// app.use("/api/watchlist", watchlistRoutes);

// // Server Listening
// const PORT = process.env.PORT || 5000;

// app.listen(PORT, () => {
//   console.log(`Server running on port ${PORT} 🚀`);
// });


//new code
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";

import authRoutes from "./api/router/authRoutes.js";
import watchlistRoutes from "./api/router/watchlistRoutes.js";
import searchRoutes from "./api/router/searchRoutes.js";

dotenv.config();

const app = express();

// Connect to MongoDB Atlas
connectDB();

// CORS configuration to allow cross-origin requests & credentials
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
      "http://127.0.0.1:5173",
      "http://127.0.0.1:5174",
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body parser middleware
app.use(express.json());

// Health Check Route
app.get("/", (req, res) => {
  res.send("Backend API is running successfully!");
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/watchlist", watchlistRoutes);
app.use("/api/search", searchRoutes);

// Global Error Handler Middleware
app.use((err, req, res, next) => {
  console.error("Internal Server Error:", err.stack);
  res.status(500).json({
    success: false,
    message: "Something went wrong on the server!",
    error: err.message,
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} 🚀`);
});