import dotenv from "dotenv";
import cors from "cors";
import express from "express";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import hearingRoutes from "./routes/hearings.js";
import rojnamaRoutes from "./routes/rojnamas.js";
import caseRoutes from "./routes/cases.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRoutes);
app.use("/api/hearings", hearingRoutes);
app.use("/api/rojnamas", rojnamaRoutes);
app.use("/api/cases", caseRoutes);
app.use("/api", notFound);
app.use(errorHandler);

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
