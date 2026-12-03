import { Router } from "express";
import { getPool } from "../../config/database.js";
import { HealthController } from "../../controllers/health.controller.js";
import { TodoController } from "../../controllers/todo.controller.js";
import { MySqlTodoRepository, } from "../../repositories/todo.repository.js";
import { TodoService } from "../../services/todo.service.js";
import { createHealthRouter } from "./health.routes.js";
import { createTodoRouter } from "./todo.routes.js";
export function createV1Router(deps = {}) {
    const router = Router();
    const todoRepository = deps.todoRepository ?? new MySqlTodoRepository(getPool());
    const todoService = new TodoService(todoRepository);
    const todoController = new TodoController(todoService);
    const healthController = new HealthController();
    router.use("/health", createHealthRouter(healthController));
    router.use("/todos", createTodoRouter(todoController));
    return router;
}
//# sourceMappingURL=index.js.map