export const ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  INTERNAL_ERROR: "INTERNAL_ERROR",
  RATE_LIMIT_EXCEEDED: "RATE_LIMIT_EXCEEDED",
  ROUTE_NOT_FOUND: "ROUTE_NOT_FOUND",
} as const;

export const MESSAGES = {
  TODO_NOT_FOUND: "Todo item not found",
  VALIDATION_FAILED: "Request validation failed",
  INTERNAL_SERVER_ERROR: "An unexpected internal error occurred",
  RATE_LIMIT_EXCEEDED: "Too many requests, please try again later",
  ROUTE_NOT_FOUND: "Requested route does not exist",
  HEALTH_OK: "Service is healthy",
  HEALTH_DEGRADED: "Service is degraded",
} as const;

export const TODO_FILTER = {
  ALL: "all",
  ACTIVE: "active",
  COMPLETED: "completed",
} as const;

export type TodoFilter = (typeof TODO_FILTER)[keyof typeof TODO_FILTER];
