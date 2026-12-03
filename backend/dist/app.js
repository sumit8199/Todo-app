import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandlerMiddleware, notFoundMiddleware, } from "./middlewares/error.middleware.js";
import { createRateLimiter } from "./middlewares/rateLimit.middleware.js";
import { requestIdMiddleware } from "./middlewares/requestId.middleware.js";
import { createV1Router } from "./routes/v1/index.js";
export function createApp(deps = {}) {
    const app = express();
    app.disable("x-powered-by");
    app.use(requestIdMiddleware);
    app.use(helmet());
    app.use(cors({
        origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
        credentials: true,
    }));
    app.use(createRateLimiter());
    app.use(express.json({ limit: "16kb" }));
    app.use("/api/v1", createV1Router(deps));
    app.use(notFoundMiddleware);
    app.use(errorHandlerMiddleware);
    return app;
}
//# sourceMappingURL=app.js.map