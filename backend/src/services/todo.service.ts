import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ERROR_CODES, MESSAGES, type TodoFilter } from "../constants/messages.js";
import type {
  ClearCompletedResponseDto,
  CreateTodoRequestDto,
  TodoListSummaryDto,
  UpdateTodoRequestDto,
} from "../dtos/todo.dto.js";
import type { TodoRecord } from "../models/todo.model.js";
import type { ITodoRepository } from "../repositories/todo.repository.js";
import { AppError } from "../utils/AppError.js";

function todoNotFound(): AppError {
  return new AppError(
    MESSAGES.TODO_NOT_FOUND,
    HTTP_STATUS.NOT_FOUND,
    ERROR_CODES.NOT_FOUND
  );
}

export class TodoService {
  constructor(private readonly todoRepository: ITodoRepository) {}

  async listTodos(
    status: TodoFilter
  ): Promise<{ items: TodoRecord[]; summary: TodoListSummaryDto }> {
    const [items, summary] = await Promise.all([
      this.todoRepository.findAll(status),
      this.todoRepository.countSummary(),
    ]);
    return { items, summary };
  }

  async getTodoById(id: string): Promise<TodoRecord> {
    const record = await this.todoRepository.findById(id);
    if (!record) throw todoNotFound();
    return record;
  }

  async createTodo(payload: CreateTodoRequestDto): Promise<TodoRecord> {
    return this.todoRepository.create({ text: payload.text.trim() });
  }

  async updateTodo(id: string, payload: UpdateTodoRequestDto): Promise<TodoRecord> {
    const updated = await this.todoRepository.update(id, {
      text: payload.text?.trim(),
      completed: payload.completed,
    });
    if (!updated) throw todoNotFound();
    return updated;
  }

  async deleteTodo(id: string): Promise<void> {
    const deleted = await this.todoRepository.deleteById(id);
    if (!deleted) throw todoNotFound();
  }

  async clearCompleted(): Promise<ClearCompletedResponseDto> {
    const removedCount = await this.todoRepository.deleteCompleted();
    return { removedCount };
  }
}
