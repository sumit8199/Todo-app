export const TodoMapper = {
    toResponseDto(record) {
        return {
            id: record.id,
            text: record.text,
            completed: record.completed,
            createdAt: record.createdAt.toISOString(),
            updatedAt: record.updatedAt.toISOString(),
        };
    },
    toResponseDtoList(records) {
        return records.map(TodoMapper.toResponseDto);
    },
};
//# sourceMappingURL=todo.mapper.js.map