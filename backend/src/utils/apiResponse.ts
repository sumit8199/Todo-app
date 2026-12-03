import type { Response } from "express";
import { HTTP_STATUS, type HttpStatusCode } from "../constants/httpStatus.js";
import type { ApiSuccessResponse } from "../types/api.types.js";

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode: HttpStatusCode = HTTP_STATUS.OK,
  meta?: Record<string, unknown>
): void {
  const payload: ApiSuccessResponse<T> = meta
    ? { success: true, data, meta }
    : { success: true, data };
  res.status(statusCode).json(payload);
}

export function sendCreated<T>(res: Response, data: T): void {
  sendSuccess(res, data, HTTP_STATUS.CREATED);
}

export function sendNoContent(res: Response): void {
  res.status(HTTP_STATUS.NO_CONTENT).send();
}
