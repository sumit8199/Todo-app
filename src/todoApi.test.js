import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  clearCompletedTodos,
  createTodo,
  deleteTodo,
  fetchTodos,
  updateTodo,
} from "./todoApi.js";

function createMockFetch(status, body) {
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    };
  };
  return { mockFetch, calls };
}

describe("todoApi", () => {
  it("fetches todos and summary with filter query", async () => {
    const { mockFetch, calls } = createMockFetch(200, {
      success: true,
      data: [{ id: "1", text: "Test", completed: false }],
      meta: { summary: { total: 1, active: 1, completed: 0 } },
    });

    const result = await fetchTodos("active", mockFetch);
    assert.equal(calls[0].url, "/api/v1/todos?status=active");
    assert.equal(result.items.length, 1);
    assert.deepEqual(result.summary, { total: 1, active: 1, completed: 0 });
  });

  it("creates, updates, clears, and deletes todos", async () => {
    const createMock = createMockFetch(201, {
      success: true,
      data: { id: "abc", text: "New task", completed: false },
    });
    const created = await createTodo("New task", createMock.mockFetch);
    assert.equal(created.id, "abc");
    assert.equal(createMock.calls[0].init.method, "POST");

    const patchMock = createMockFetch(200, {
      success: true,
      data: { id: "abc", text: "New task", completed: true },
    });
    const updated = await updateTodo("abc", { completed: true }, patchMock.mockFetch);
    assert.equal(updated.completed, true);
    assert.equal(patchMock.calls[0].url, "/api/v1/todos/abc");

    const clearMock = createMockFetch(200, {
      success: true,
      data: { removedCount: 1 },
    });
    const cleared = await clearCompletedTodos(clearMock.mockFetch);
    assert.equal(cleared.removedCount, 1);

    const deleteMock = createMockFetch(204, null);
    await deleteTodo("abc", deleteMock.mockFetch);
    assert.equal(deleteMock.calls[0].init.method, "DELETE");
  });

  it("surfaces backend validation error messages", async () => {
    const { mockFetch } = createMockFetch(400, {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: [{ field: "body.text", message: "Task text is required" }],
      },
    });

    await assert.rejects(
      () => createTodo("   ", mockFetch),
      /Task text is required/
    );
  });
});
