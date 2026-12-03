import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
let server = null;
let isShuttingDown = false;
async function startServer() {
    await connectDatabase();
    const app = createApp();
    await new Promise((resolve, reject) => {
        const httpServer = app.listen(env.PORT, () => {
            server = httpServer;
            logger.info({ type: "startup", tag: "SERVER", port: env.PORT, environment: env.NODE_ENV }, `Server started on http://localhost:${env.PORT}`);
            resolve();
        });
        httpServer.once("error", reject);
    });
}
async function shutdown(_signal) {
    if (isShuttingDown)
        return;
    isShuttingDown = true;
    const forceExitTimer = setTimeout(() => {
        logger.error("Graceful shutdown timed out; forcing exit");
        process.exit(1);
    }, env.SHUTDOWN_TIMEOUT_MS);
    forceExitTimer.unref();
    try {
        if (server) {
            await new Promise((resolve, reject) => {
                server.close((err) => {
                    if (err)
                        reject(err);
                    else
                        resolve();
                });
            });
        }
        await disconnectDatabase();
        clearTimeout(forceExitTimer);
        process.exit(0);
    }
    catch (err) {
        logger.error({ err }, "Error during graceful shutdown");
        process.exit(1);
    }
}
process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
});
process.on("SIGINT", () => {
    void shutdown("SIGINT");
});
startServer().catch((err) => {
    logger.fatal({ err }, "Database check or server startup failed");
    process.exit(1);
});
//# sourceMappingURL=server.js.map