import { TodoMapper } from "../mappers/todo.mapper.js";
import { sendCreated, sendNoContent, sendSuccess } from "../utils/apiResponse.js";
import { catchAsync } from "../utils/catchAsync.js";
export class TodoController {
    todoService;
    constructor(todoService) {
        this.todoService = todoService;
    }
    list = catchAsync(async (req, res) => {
        const query = req.validated.query;
        const { items, summary } = await this.todoService.listTodos(query.status);
        sendSuccess(res, TodoMapper.toResponseDtoList(items), undefined, { summary });
    });
    getById = catchAsync(async (req, res) => {
        const { id } = req.validated.params;
        const item = await this.todoService.getTodoById(id);
        sendSuccess(res, TodoMapper.toResponseDto(item));
    });
    create = catchAsync(async (req, res) => {
        const body = req.validated.body;
        const created = await this.todoService.createTodo(body);
        sendCreated(res, TodoMapper.toResponseDto(created));
    });
    update = catchAsync(async (req, res) => {
        const { id } = req.validated.params;
        const body = req.validated.body;
        const updated = await this.todoService.updateTodo(id, body);
        sendSuccess(res, TodoMapper.toResponseDto(updated));
    });
    remove = catchAsync(async (req, res) => {
        const { id } = req.validated.params;
        await this.todoService.deleteTodo(id);
        sendNoContent(res);
    });
    clearCompleted = catchAsync(async (_req, res) => {
        const result = await this.todoService.clearCompleted();
        sendSuccess(res, result);
    });
}
//# sourceMappingURL=todo.controller.js.map