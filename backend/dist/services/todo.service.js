import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ERROR_CODES, MESSAGES } from "../constants/messages.js";
import { AppError } from "../utils/AppError.js";
function todoNotFound() {
    return new AppError(MESSAGES.TODO_NOT_FOUND, HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND);
}
export class TodoService {
    todoRepository;
    constructor(todoRepository) {
        this.todoRepository = todoRepository;
    }
    async listTodos(status) {
        const [items, summary] = await Promise.all([
            this.todoRepository.findAll(status),
            this.todoRepository.countSummary(),
        ]);
        return { items, summary };
    }
    async getTodoById(id) {
        const record = await this.todoRepository.findById(id);
        if (!record)
            throw todoNotFound();
        return record;
    }
    async createTodo(payload) {
        return this.todoRepository.create({ text: payload.text.trim() });
    }
    async updateTodo(id, payload) {
        const updated = await this.todoRepository.update(id, {
            text: payload.text?.trim(),
            completed: payload.completed,
        });
        if (!updated)
            throw todoNotFound();
        return updated;
    }
    async deleteTodo(id) {
        const deleted = await this.todoRepository.deleteById(id);
        if (!deleted)
            throw todoNotFound();
    }
    async clearCompleted() {
        const removedCount = await this.todoRepository.deleteCompleted();
        return { removedCount };
    }
}
//# sourceMappingURL=todo.service.js.map