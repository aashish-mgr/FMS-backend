import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import authRoute from "./modules/auth/auth.routes";
import incomeRoute from "./modules/income/income.routes";
import expenseRoute from "./modules/expense/expense.routes"
import noteRoute from "./modules/note/note.routes"
import remainderRoute from "./modules/remainder/reminder.routes"
import categoryRoute from "./modules/category/category.routes"
import dashboardRoute from "./modules/dashboard/dashboard.routes"
import reportRoute from "./modules/report/report.routes"
import auditRoute from "./modules/audit/audit.routes"
import workspaceRoute from "./modules/workspace/workspace.routes"
import { globalErrorHandler } from "./middleware/errorHandler";
import { apiLimiter } from "./middleware/rateLimit";
import { envConfig } from "./config/env";
import { prisma } from "./config/database";
import cors from 'cors'
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./config/swagger";
const app = express();
dotenv.config();

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(
  helmet({
    // Report downloads and attachment URLs are served from this API origin but
    // consumed by the separate frontend origin.
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(cors({
    origin: envConfig.frontendUrl,
    credentials: true,
}))

// Keep documentation available even when the API rate limit is exhausted.
// The docs are read-only and do not touch tenant data.
app.get("/api-docs.json", (_req, res) => {
  res.json(swaggerSpec);
});
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "FMS API Docs",
    swaggerOptions: {
      persistAuthorization: true,
    },
  }),
);

// Liveness/readiness probe for deployment platforms. Registered before the
// rate limiter so health checks never consume API quota.
app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: "ok",
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Health check failed:", error);
    res.status(503).json({
      status: "unavailable",
      timestamp: new Date().toISOString(),
    });
  }
});

app.use(apiLimiter);

app.use("/api/auth", authRoute);
app.use("/api/income", incomeRoute);
app.use("/api/expense",expenseRoute);
app.use("/api/note",noteRoute);
app.use("/api/reminder",remainderRoute);
app.use("/api/category",categoryRoute);
app.use("/api/dashboard",dashboardRoute);
app.use("/api/report",reportRoute);
app.use("/api/audit-logs",auditRoute);
app.use("/api/workspace", workspaceRoute);

// Registered last so it catches errors forwarded from every route above
// (see src/middleware/errorHandler.ts). The original app.ts had no
// equivalent global handler — errors from `handleError` just hung or
// crashed the request; this fixes that.
app.use(globalErrorHandler);

export default app;
