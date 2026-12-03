import type { Request, Response } from "express";
import type {
  CreateTodoRequestDto,
  ListTodosQueryDto,
  UpdateTodoRequestDto,
} from "../dtos/todo.dto.js";
import { TodoMapper } from "../mappers/todo.mapper.js";
import type { TodoService } from "../services/todo.service.js";
import { sendCreated, sendNoContent, sendSuccess } from "../utils/apiResponse.js";
import { catchAsync } from "../utils/catchAsync.js";

export class TodoController {
  constructor(private readonly todoService: TodoService) {}

  list = catchAsync(async (req: Request, res: Response): Promise<void> => {
    const query = req.validated.query as ListTodosQueryDto;
    const { items, summary } = await this.todoService.listTodos(query.status);
    sendSuccess(res, TodoMapper.toResponseDtoList(items), undefined, { summary });
  });

  getById = catchAsync(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.validated.params as { id: string };
    const item = await this.todoService.getTodoById(id);
    sendSuccess(res, TodoMapper.toResponseDto(item));
  });

  create = catchAsync(async (req: Request, res: Response): Promise<void> => {
    const body = req.validated.body as CreateTodoRequestDto;
    const created = await this.todoService.createTodo(body);
    sendCreated(res, TodoMapper.toResponseDto(created));
  });

  update = catchAsync(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.validated.params as { id: string };
    const body = req.validated.body as UpdateTodoRequestDto;
    const updated = await this.todoService.updateTodo(id, body);
    sendSuccess(res, TodoMapper.toResponseDto(updated));
  });

  remove = catchAsync(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.validated.params as { id: string };
    await this.todoService.deleteTodo(id);
    sendNoContent(res);
  });

  clearCompleted = catchAsync(async (_req: Request, res: Response): Promise<void> => {
    const result = await this.todoService.clearCompleted();
    sendSuccess(res, result);
  });
}
