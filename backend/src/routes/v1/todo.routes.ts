import { Router } from "express";
import { TodoController } from "../../controllers/todo.controller.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  createTodoValidation,
  deleteTodoValidation,
  getTodoValidation,
  listTodosValidation,
  updateTodoValidation,
} from "../../validations/todo.validation.js";

export function createTodoRouter(todoController: TodoController): Router {
  const router = Router();

  router.get("/", validate(listTodosValidation), todoController.list);
  router.post("/", validate(createTodoValidation), todoController.create);
  router.delete("/completed", todoController.clearCompleted);
  router.get("/:id", validate(getTodoValidation), todoController.getById);
  router.patch("/:id", validate(updateTodoValidation), todoController.update);
  router.delete("/:id", validate(deleteTodoValidation), todoController.remove);

  return router;
}
