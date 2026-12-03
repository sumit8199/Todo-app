import { z } from "zod";
import { TODO_FILTER } from "../constants/messages.js";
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
export const listTodosValidation = {
    query: listTodosQuerySchema,
};
export const getTodoValidation = {
    params: todoIdParamSchema,
};
export const createTodoValidation = {
    body: createTodoBodySchema,
};
export const updateTodoValidation = {
    params: todoIdParamSchema,
    body: updateTodoBodySchema,
};
export const deleteTodoValidation = {
    params: todoIdParamSchema,
};
//# sourceMappingURL=todo.validation.js.map