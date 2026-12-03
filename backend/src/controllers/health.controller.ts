import type { Request, Response } from "express";
import { checkDatabaseHealth } from "../config/database.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { catchAsync } from "../utils/catchAsync.js";

export class HealthController {
  check = catchAsync(async (_req: Request, res: Response): Promise<void> => {
    const database = await checkDatabaseHealth();
    const isHealthy = database.status === "up";
    const statusCode = isHealthy
      ? HTTP_STATUS.OK
      : HTTP_STATUS.SERVICE_UNAVAILABLE;

    sendSuccess(
      res,
      {
        status: isHealthy ? "ok" : "degraded",
        message: isHealthy ? MESSAGES.HEALTH_OK : MESSAGES.HEALTH_DEGRADED,
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        checks: {
          database,
        },
      },
      statusCode
    );
  });
}
