import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import request from "supertest";
import { createApp } from "../src/app.js";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { InMemoryTodoRepository } from "../src/repositories/todo.repository.js";

describe("Todo API v1 Integration", () => {
  const app = createApp({ todoRepository: new InMemoryTodoRepository() });

  before(async () => {
    await connectDatabase();
  });

  after(async () => {
    await disconnectDatabase();
  });

  it("returns health check and request correlation header", async () => {
    const res = await request(app).get("/api/v1/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, "ok");
    assert.equal(res.body.data.checks.database.status, "up");
    assert.ok(res.headers["x-request-id"]);
  });

  it("supports full todo CRUD lifecycle, filtering, and validation errors", async () => {
    const invalidCreate = await request(app)
      .post("/api/v1/todos")
      .send({ text: "   " });
    assert.equal(invalidCreate.status, 400);
    assert.equal(invalidCreate.body.success, false);
    assert.equal(invalidCreate.body.error.code, "VALIDATION_ERROR");

    const createFirst = await request(app)
      .post("/api/v1/todos")
      .send({ text: "Review backend layout" });
    assert.equal(createFirst.status, 201);
    assert.equal(createFirst.body.data.text, "Review backend layout");
    assert.equal(createFirst.body.data.completed, false);
    assert.equal("internalSeq" in createFirst.body.data, false);

    const firstId = createFirst.body.data.id as string;

    const createSecond = await request(app)
      .post("/api/v1/todos")
      .send({ text: "Deploy service" });
    assert.equal(createSecond.status, 201);
    const secondId = createSecond.body.data.id as string;

    const patchFirst = await request(app)
      .patch(`/api/v1/todos/${firstId}`)
      .send({ completed: true });
    assert.equal(patchFirst.status, 200);
    assert.equal(patchFirst.body.data.completed, true);

    const listActive = await request(app).get("/api/v1/todos?status=active");
    assert.equal(listActive.status, 200);
    assert.equal(listActive.body.data.length, 1);
    assert.equal(listActive.body.data[0].id, secondId);
    assert.deepEqual(listActive.body.meta.summary, {
      total: 2,
      active: 1,
      completed: 1,
    });

    const clearRes = await request(app).delete("/api/v1/todos/completed");
    assert.equal(clearRes.status, 200);
    assert.equal(clearRes.body.data.removedCount, 1);

    const badIdRes = await request(app).get("/api/v1/todos/not-a-uuid");
    assert.equal(badIdRes.status, 400);
    assert.equal(badIdRes.body.error.code, "VALIDATION_ERROR");

    const missingRes = await request(app).get(
      `/api/v1/todos/${firstId}`
    );
    assert.equal(missingRes.status, 404);
    assert.equal(missingRes.body.error.code, "NOT_FOUND");

    const deleteRes = await request(app).delete(`/api/v1/todos/${secondId}`);
    assert.equal(deleteRes.status, 204);
  });

  it("returns structured 404 for unknown routes", async () => {
    const res = await request(app).get("/api/v1/nonexistent");
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, "ROUTE_NOT_FOUND");
  });
});
