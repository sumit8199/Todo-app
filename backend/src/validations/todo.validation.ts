import { z } from "zod";
import { TODO_FILTER } from "../constants/messages.js";

export interface RequestValidationSchemas {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
}

export const todoIdParamSchema = z.object({
  id: z.string().uuid("Todo id must be a valid UUID"),
});

export const listTodosQuerySchema = z.object({
  status: z
    .enum([TODO_FILTER.ALL, TODO_FILTER.ACTIVE, TODO_FILTER.COMPLETED])
    .default(TODO_FILTER.ALL),
});

export const createTodoBodySchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Task text is required")
    .max(200, "Task text must be at most 200 characters"),
});

export const updateTodoBodySchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(1, "Task text cannot be empty")
      .max(200, "Task text must be at most 200 characters")
      .optional(),
    completed: z.boolean().optional(),
  })
  .refine((data) => data.text !== undefined || data.completed !== undefined, {
    message: "At least one of 'text' or 'completed' must be provided",
  });

export const listTodosValidation: RequestValidationSchemas = {
  query: listTodosQuerySchema,
};

export const getTodoValidation: RequestValidationSchemas = {
  params: todoIdParamSchema,
};

export const createTodoValidation: RequestValidationSchemas = {
  body: createTodoBodySchema,
};

export const updateTodoValidation: RequestValidationSchemas = {
  params: todoIdParamSchema,
  body: updateTodoBodySchema,
};

export const deleteTodoValidation: RequestValidationSchemas = {
  params: todoIdParamSchema,
};
