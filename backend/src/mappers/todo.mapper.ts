import type { TodoResponseDto } from "../dtos/todo.dto.js";
import type { TodoRecord } from "../models/todo.model.js";

export const TodoMapper = {
  toResponseDto(record: TodoRecord): TodoResponseDto {
    return {
      id: record.id,
      text: record.text,
      completed: record.completed,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    };
  },

  toResponseDtoList(records: TodoRecord[]): TodoResponseDto[] {
    return records.map(TodoMapper.toResponseDto);
  },
};
