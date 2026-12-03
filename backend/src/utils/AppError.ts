import { HTTP_STATUS, type HttpStatusCode } from "../constants/httpStatus.js";
import type { ApiErrorDetail } from "../types/api.types.js";

export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: HttpStatusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    public readonly code = "INTERNAL_ERROR",
    public readonly details?: ApiErrorDetail[]
  ) {
    super(message);
    this.name = "AppError";
  }
}
