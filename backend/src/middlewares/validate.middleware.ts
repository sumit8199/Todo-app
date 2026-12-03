import type { NextFunction, Request, Response } from "express";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ERROR_CODES, MESSAGES } from "../constants/messages.js";
import type { ApiErrorDetail } from "../types/api.types.js";
import { AppError } from "../utils/AppError.js";
import type { RequestValidationSchemas } from "../validations/todo.validation.js";

const SOURCES = ["params", "query", "body"] as const;

export function validate(schemas: RequestValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const details: ApiErrorDetail[] = [];
    req.validated ??= {};

    for (const source of SOURCES) {
      const schema = schemas[source];
      if (!schema) continue;

      const parsed = schema.safeParse(source === "body" ? req.body ?? {} : req[source]);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const path = issue.path.join(".");
          details.push({
            field: path ? `${source}.${path}` : source,
            message: issue.message,
          });
        }
        continue;
      }

      req.validated[source] = parsed.data;
      if (source === "body") {
        req.body = parsed.data;
      }
    }

    if (details.length > 0) {
      return next(
        new AppError(
          MESSAGES.VALIDATION_FAILED,
          HTTP_STATUS.BAD_REQUEST,
          ERROR_CODES.VALIDATION_ERROR,
          details
        )
      );
    }

    next();
  };
}
