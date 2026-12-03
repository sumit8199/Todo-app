import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ERROR_CODES, MESSAGES } from "../constants/messages.js";
import type { ApiErrorResponse } from "../types/api.types.js";
import { AppError } from "../utils/AppError.js";

export function notFoundMiddleware(req: Request, _res: Response, next: NextFunction): void {
  next(
    new AppError(
      `${MESSAGES.ROUTE_NOT_FOUND}: ${req.method} ${req.originalUrl}`,
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.ROUTE_NOT_FOUND
    )
  );
}

export function errorHandlerMiddleware(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    if (err.statusCode >= HTTP_STATUS.INTERNAL_SERVER_ERROR) {
      logger.error({ err, requestId: req.requestId }, err.message);
    }

    const payload: ApiErrorResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        requestId: req.requestId,
        ...(err.details ? { details: err.details } : {}),
      },
    };
    res.status(err.statusCode).json(payload);
    return;
  }

  logger.error({ err, requestId: req.requestId }, "Unhandled application error");

  const message =
    env.NODE_ENV === "production" || !(err instanceof Error)
      ? MESSAGES.INTERNAL_SERVER_ERROR
      : err.message;

  const payload: ApiErrorResponse = {
    success: false,
    error: {
      code: ERROR_CODES.INTERNAL_ERROR,
      message,
      requestId: req.requestId,
    },
  };
  res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(payload);
}
