import "dotenv/config";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { pathToFileURL } from "node:url";
import swaggerUi from "swagger-ui-express";
import connectDB from "./config/db.js";
import openApiSpec from "./docs/openapi.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";
import activityRoutes from "./routes/activityRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import interviewRoutes from "./routes/interviewRoutes.js";
import userRoutes from "./routes/userRoutes.js";

const buildAllowedOrigins = () => {
  const raw = process.env.CLIENT_ORIGIN || "http://localhost:5173";
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const createApp = () => {
  const app = express();
  const isTestEnv = process.env.NODE_ENV === "test";
  const allowedOrigins = buildAllowedOrigins();

  if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        // Allow server-to-server requests (no Origin) and configured frontend origins
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error("Origin not allowed by CORS"));
      }
    })
  );
  app.use(express.json({ limit: "100kb" }));

  if (!isTestEnv) {
    const apiLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
      message: { message: "Too many requests, please try again later." }
    });

    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 30,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        message: "Too many authentication attempts, please try again later."
      }
    });

    app.use("/api", apiLimiter);
    app.use("/api/auth", authLimiter);
  }

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.get("/api/docs.json", (_req, res) => {
    res.status(200).json(openApiSpec);
  });
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use("/api/auth", authRoutes);
  app.use("/api/applications", applicationRoutes);
  app.use("/api/interviews", interviewRoutes);
  app.use("/api/activities", activityRoutes);
  app.use("/api/users", userRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not defined in server/.env");
  }

  await connectDB();

  const port = process.env.PORT || 5000;
  const app = createApp();

  app.listen(port, () => {
    console.log(`SkillTrack server running on http://localhost:${port}`);
  });
};

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  startServer().catch((error) => {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  });
}
