const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");

dotenv.config({ path: path.join(__dirname, ".env") });

const connectDB = require("./config/db");

const bookRoutes = require("./routes/bookRoutes");
const volumeRoutes = require("./routes/volumeRoutes");
const authRoutes = require("./routes/authRoutes");
const readingRoutes = require("./routes/readingRoutes");
const purchaseRoutes = require("./routes/purchaseRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const savedRoutes = require("./routes/savedRoutes");
const adminRoutes = require("./routes/adminRoutes");
const annotationRoutes = require("./routes/annotationRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const storageRoutes = require("./routes/storageRoutes");

const app = express();

// MIDDLEWARE
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
  }),
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Express 5: body-гүй POST/PUT хүсэлтэд req.body undefined байдаг.
// Контроллерууд req.body.couponCode гэж шууд уншдаг тул хоосон объект болгож
// тогтворжуулна — эс бөгөөс "Cannot read properties of undefined" алдаа гарна.
app.use((req, res, next) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    req.body = {};
  }
  next();
});

// IMAGE STATIC FILES (PDF files are NOT public; they are served by
// GET /api/reading/file/:volumeId with an access token and purchase check)
const uploadsDir = path.join(__dirname, "uploads");

["covers", "avatars"].forEach((folder) => {
  app.use(
    `/uploads/${folder}`,
    express.static(path.join(uploadsDir, folder), {
      dotfiles: "deny",
      index: false,
      setHeaders: (res) => {
        res.setHeader("X-Content-Type-Options", "nosniff");
      },
    }),
  );
});

// API ROUTES
app.use("/api/books", bookRoutes);
app.use("/api/volumes", volumeRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/reading", readingRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/saved", savedRoutes);
app.use("/api/notes", annotationRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/storage", storageRoutes);
// HOME
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Online Book Reading API is running",
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// ERROR HANDLER
app.use((error, req, res, next) => {
  console.error(error);

  res.status(error instanceof require("multer").MulterError ? 400 : 500).json({
    success: false,
    message: error.message || "Server error",
  });
});

// START SERVER
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
