import type { TodoFilter } from "../constants/messages.js";

export interface CreateTodoRequestDto {
  text: string;
}

export interface UpdateTodoRequestDto {
  text?: string;
  completed?: boolean;
}

export interface ListTodosQueryDto {
  status: TodoFilter;
}

export interface TodoResponseDto {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TodoListSummaryDto {
  total: number;
  active: number;
  completed: number;
}

export interface ClearCompletedResponseDto {
  removedCount: number;
}
