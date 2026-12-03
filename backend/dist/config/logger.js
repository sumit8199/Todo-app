import { Writable } from "node:stream";
import { logs, SeverityNumber } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor } from "@opentelemetry/sdk-logs";
import { NodeSDK } from "@opentelemetry/sdk-node";
import pino from "pino";
import { env } from "./env.js";
const ANSI = {
    reset: "\x1b[0m",
    bold: "\x1b[1m",
    dim: "\x1b[2m",
    red: "\x1b[31m",
    green: "\x1b[32m",
    yellow: "\x1b[33m",
    cyan: "\x1b[36m",
    magenta: "\x1b[35m",
};
const METHOD_COLOR = {
    GET: ANSI.cyan,
    POST: ANSI.green,
    PATCH: ANSI.yellow,
    PUT: ANSI.yellow,
    DELETE: ANSI.red,
};
const SEVERITY_LEVELS = [
    [60, SeverityNumber.FATAL, "FATAL"],
    [50, SeverityNumber.ERROR, "ERROR"],
    [40, SeverityNumber.WARN, "WARN"],
    [30, SeverityNumber.INFO, "INFO"],
    [20, SeverityNumber.DEBUG, "DEBUG"],
];
function paint(text, color, useColor) {
    return useColor ? `${color}${text}${ANSI.reset}` : text;
}
function statusColor(code) {
    if (code >= 500)
        return `${ANSI.bold}${ANSI.red}`;
    if (code >= 400)
        return `${ANSI.bold}${ANSI.yellow}`;
    if (code >= 300)
        return `${ANSI.bold}${ANSI.cyan}`;
    return `${ANSI.bold}${ANSI.green}`;
}
function formatClock(isoTime) {
    const date = isoTime ? new Date(isoTime) : new Date();
    return Number.isNaN(date.getTime())
        ? new Date().toTimeString().slice(0, 8)
        : date.toTimeString().slice(0, 8);
}
export function formatApiLogLine(record, useColor = Boolean(process.stdout.isTTY)) {
    const time = paint(formatClock(record.time), ANSI.dim, useColor);
    if (record.type === "startup") {
        const tag = paint(`[${record.tag ?? "SYSTEM"}]`.padEnd(8, " "), ANSI.cyan, useColor);
        const ok = paint("OK  ", `${ANSI.bold}${ANSI.green}`, useColor);
        return `${time}  ${tag}  ${ok}  ${record.msg ?? ""}`;
    }
    if (record.type === "api") {
        const verb = record.method ?? "HTTP";
        const method = paint(`[${verb}]`.padEnd(8, " "), METHOD_COLOR[verb] ?? ANSI.magenta, useColor);
        const code = record.statusCode ?? 0;
        const status = paint(String(code).padEnd(4, " "), statusColor(code), useColor);
        const path = (record.path ?? "/").padEnd(32, " ");
        const parts = [
            typeof record.durationMs === "number" ? `${record.durationMs.toFixed(1)} ms` : "",
            record.requestId ? `req=${record.requestId.slice(0, 8)}` : "",
        ].filter(Boolean);
        const meta = paint(parts.join("  "), ANSI.dim, useColor);
        return `${time}  ${method}  ${status}  ${path}  ${meta}`.trimEnd();
    }
    if ((record.level ?? 0) >= 50) {
        const label = paint("[ERROR] ", `${ANSI.bold}${ANSI.red}`, useColor);
        const detail = record.err?.message ? `: ${record.err.message}` : "";
        const reqTag = record.requestId ? ` (req=${record.requestId.slice(0, 8)})` : "";
        return `${time}  ${label}  ${record.msg ?? "Error"}${detail}${reqTag}`;
    }
    return null;
}
export function buildOtelLogRecord(record) {
    const level = record.level ?? 30;
    const [, severityNumber, severityText] = SEVERITY_LEVELS.find(([min]) => level >= min) ?? [10, SeverityNumber.TRACE, "TRACE"];
    const attributes = {};
    if (record.type === "api") {
        attributes.event = "http.request";
    }
    else if (record.type === "startup") {
        attributes.event = record.tag === "DB" ? "db.connected" : "server.started";
    }
    else if (level >= 50) {
        attributes.event = "system.error";
    }
    if (record.tag)
        attributes.tag = record.tag;
    if (record.requestId)
        attributes.request_id = record.requestId;
    if (record.method)
        attributes["http.method"] = record.method;
    if (record.path)
        attributes["http.route"] = record.path;
    if (typeof record.statusCode === "number")
        attributes["http.status_code"] = record.statusCode;
    if (typeof record.durationMs === "number")
        attributes.duration_ms = record.durationMs;
    if (record.err?.message)
        attributes.error_message = record.err.message;
    return {
        severityNumber,
        severityText,
        body: record.msg ?? (typeof attributes.event === "string" ? attributes.event : "log"),
        attributes,
    };
}
function initOtelLogger() {
    if (env.NODE_ENV === "test" || !env.POSTHOG_PROJECT_TOKEN) {
        return null;
    }
    const sdk = new NodeSDK({
        resource: resourceFromAttributes({
            "service.name": "todo-backend-service",
            "deployment.environment": env.NODE_ENV,
        }),
        logRecordProcessors: [
            new BatchLogRecordProcessor({
                exporter: new OTLPLogExporter({
                    url: env.POSTHOG_LOGS_URL,
                    headers: { Authorization: `Bearer ${env.POSTHOG_PROJECT_TOKEN}` },
                }),
            }),
        ],
    });
    sdk.start();
    process.once("beforeExit", () => {
        void sdk.shutdown();
    });
    return logs.getLogger("todo-backend-service");
}
const otelLogger = initOtelLogger();
const isTest = env.NODE_ENV === "test";
const isProd = env.NODE_ENV === "production";
const logStream = new Writable({
    write(chunk, _encoding, callback) {
        for (const line of chunk.toString().split(/\r?\n/)) {
            if (!line)
                continue;
            if (isProd)
                process.stdout.write(`${line}\n`);
            try {
                const parsed = JSON.parse(line);
                if (otelLogger && (parsed.type === "api" || parsed.type === "startup" || (parsed.level ?? 0) >= 40)) {
                    otelLogger.emit(buildOtelLogRecord(parsed));
                }
                if (!isProd) {
                    const formatted = formatApiLogLine(parsed);
                    if (formatted)
                        process.stdout.write(`${formatted}\n`);
                }
            }
            catch {
                // Ignore non-JSON chunks
            }
        }
        callback();
    },
});
export const logger = pino({
    level: isTest && env.LOG_LEVEL === "info" ? "silent" : env.LOG_LEVEL,
    base: { service: "todo-backend-service", environment: env.NODE_ENV },
    timestamp: pino.stdTimeFunctions.isoTime,
}, logStream);
//# sourceMappingURL=logger.js.map