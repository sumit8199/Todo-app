import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseEnv } from "../src/config/env.js";
import { buildOtelLogRecord, formatApiLogLine } from "../src/config/logger.js";
import { HTTP_STATUS } from "../src/constants/httpStatus.js";
import { ERROR_CODES, TODO_FILTER } from "../src/constants/messages.js";
import { TodoMapper } from "../src/mappers/todo.mapper.js";
import { InMemoryTodoRepository } from "../src/repositories/todo.repository.js";
import { TodoService } from "../src/services/todo.service.js";
import { AppError } from "../src/utils/AppError.js";

describe("TodoService & Domain Layers", () => {
  it("creates, lists, updates, clears, and deletes todos", async () => {
    const repository = new InMemoryTodoRepository();
    const service = new TodoService(repository);

    const created = await service.createTodo({ text: "  Write architecture tests  " });
    assert.equal(created.text, "Write architecture tests");
    assert.equal(created.completed, false);

    const updated = await service.updateTodo(created.id, { completed: true });
    assert.equal(updated.completed, true);

    const activeList = await service.listTodos(TODO_FILTER.ACTIVE);
    assert.equal(activeList.items.length, 0);
    assert.deepEqual(activeList.summary, { total: 1, active: 0, completed: 1 });

    const cleared = await service.clearCompleted();
    assert.equal(cleared.removedCount, 1);

    const second = await service.createTodo({ text: "Ship service" });
    await service.deleteTodo(second.id);

    await assert.rejects(
      () => service.getTodoById(second.id),
      (err: unknown) =>
        err instanceof AppError &&
        err.statusCode === HTTP_STATUS.NOT_FOUND &&
        err.code === ERROR_CODES.NOT_FOUND
    );
  });

  it("maps TodoRecord to sanitized TodoResponseDto without internalSeq", () => {
    const now = new Date("2026-12-01T10:00:00.000Z");
    const dto = TodoMapper.toResponseDto({
      id: "123e4567-e89b-12d3-a456-426614174000",
      text: "Verify mapper",
      completed: false,
      createdAt: now,
      updatedAt: now,
      internalSeq: 42,
    });

    assert.deepEqual(dto, {
      id: "123e4567-e89b-12d3-a456-426614174000",
      text: "Verify mapper",
      completed: false,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    });
    assert.equal("internalSeq" in dto, false);
  });

  it("fails fast on invalid environment configuration", () => {
    assert.throws(
      () => parseEnv({ PORT: "not-a-number" }),
      /Invalid environment configuration/
    );
  });

  it("formats startup and API call logs and suppresses generic info logs", () => {
    const dbLine = formatApiLogLine(
      {
        level: 30,
        time: "2026-12-01T12:15:00.000Z",
        type: "startup",
        tag: "DB",
        msg: "Connected to MySQL (127.0.0.1:3306/todos)",
      },
      false
    );
    assert.ok(dbLine);
    assert.match(dbLine, /\[DB\]\s+OK\s+Connected to MySQL \(127\.0\.0\.1:3306\/todos\)/);

    const apiLine = formatApiLogLine(
      {
        level: 30,
        time: "2026-12-01T12:15:00.000Z",
        type: "api",
        requestId: "abcdef12-3456-7890-abcd-ef1234567890",
        method: "POST",
        path: "/api/v1/todos",
        statusCode: 201,
        durationMs: 4.5,
      },
      false
    );
    assert.ok(apiLine);
    assert.match(apiLine, /\[POST\]\s+201\s+\/api\/v1\/todos\s+4\.5 ms\s+req=abcdef12/);

    const otelRecord = buildOtelLogRecord({
      level: 30,
      type: "api",
      requestId: "abcdef12-3456-7890-abcd-ef1234567890",
      method: "POST",
      path: "/api/v1/todos",
      statusCode: 201,
      durationMs: 4.5,
      msg: "HTTP request completed",
    });
    assert.equal(otelRecord.severityText, "INFO");
    assert.deepEqual(otelRecord.attributes, {
      event: "http.request",
      request_id: "abcdef12-3456-7890-abcd-ef1234567890",
      "http.method": "POST",
      "http.route": "/api/v1/todos",
      "http.status_code": 201,
      duration_ms: 4.5,
    });

    const infoLine = formatApiLogLine(
      {
        level: 30,
        time: "2026-12-01T12:15:00.000Z",
        msg: "MySQL connection pool closed",
      },
      false
    );
    assert.equal(infoLine, null);
  });
});
