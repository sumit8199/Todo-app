import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ERROR_CODES, MESSAGES } from "../constants/messages.js";
export function createRateLimiter() {
    return rateLimit({
        windowMs: env.RATE_LIMIT_WINDOW_MS,
        limit: env.RATE_LIMIT_MAX_REQUESTS,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        handler: (req, res) => {
            const payload = {
                success: false,
                error: {
                    code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
                    message: MESSAGES.RATE_LIMIT_EXCEEDED,
                    requestId: req.requestId,
                },
            };
            res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json(payload);
        },
    });
}
//# sourceMappingURL=rateLimit.middleware.js.map