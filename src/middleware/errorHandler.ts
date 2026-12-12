import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";

// Unchanged from the original src/middleware/errorHandler.ts: wraps an async
// route handler so a rejected promise is forwarded to Express's error
// pipeline instead of crashing the process. Kept the same export name
// (`handleError`) so existing route files don't need to change their imports.


export type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<any>;

const handleError = (fn: AsyncHandler) => {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
};

// New: a true Express error-handling middleware (4-arg signature), matching
// what the SRS folder structure calls "Global error handler" and describing
// (Section 16.4). Register this LAST in app.ts, after all routes.
//
// Response shape intentionally kept as the original controllers already used
// (`{ message }`), rather than switching to the SRS's `{ success, error }`
// envelope, so nothing that already calls this API breaks. Errors thrown from
// service functions can set `err.statusCode` to control the HTTP status.
interface HttpError extends Error {
  statusCode?: number;
}

const globalErrorHandler = (err: HttpError, req: Request, res: Response, next: NextFunction) => {
  const statusCode = err.statusCode ?? 500;
  const isExpectedError =
    err instanceof AppError || (err.statusCode !== undefined && err.statusCode < 500);

  // Log server-side failures (including 5xx AppErrors) so operators can see
  // the original stack/error while clients receive a safe response.
  if (statusCode >= 500) {
    console.error(err);
  }

  // Do not leak internal error details (database, filesystem, provider errors)
  // to clients in production. Expected 4xx errors and operational AppErrors
  // keep their actionable messages.
  const isProduction = process.env.NODE_ENV === "production";
  const message =
    isProduction && !isExpectedError
      ? "Internal server error"
      : err.message || "Error occured";

  return res.status(statusCode).json({ message });
};

export { handleError, globalErrorHandler };
