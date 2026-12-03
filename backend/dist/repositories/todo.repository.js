import { randomUUID } from "node:crypto";
import { TODO_FILTER } from "../constants/messages.js";
const SELECT_COLUMNS = "id, text, completed, created_at, updated_at, internal_seq";
function mapTodoRow(row) {
    return {
        id: row.id,
        text: row.text,
        completed: Boolean(row.completed),
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        internalSeq: Number(row.internal_seq),
    };
}
export class MySqlTodoRepository {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async findAll(status) {
        const completedFlag = status === TODO_FILTER.ACTIVE ? 0 : status === TODO_FILTER.COMPLETED ? 1 : null;
        const whereClause = completedFlag !== null ? " WHERE completed = ?" : "";
        const params = completedFlag !== null ? [completedFlag] : [];
        const [rows] = await this.pool.query(`SELECT ${SELECT_COLUMNS} FROM todos${whereClause} ORDER BY internal_seq ASC`, params);
        return rows.map(mapTodoRow);
    }
    async findById(id) {
        const [rows] = await this.pool.query(`SELECT ${SELECT_COLUMNS} FROM todos WHERE id = ? LIMIT 1`, [id]);
        return rows[0] ? mapTodoRow(rows[0]) : null;
    }
    async countSummary() {
        const [rows] = await this.pool.query(`SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN completed = 0 THEN 1 ELSE 0 END), 0) AS active,
        COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed
      FROM todos`);
        const row = rows[0];
        return {
            total: Number(row?.total ?? 0),
            active: Number(row?.active ?? 0),
            completed: Number(row?.completed ?? 0),
        };
    }
    async create(data) {
        const id = randomUUID();
        await this.pool.execute("INSERT INTO todos (id, text, completed) VALUES (?, ?, 0)", [id, data.text]);
        const created = await this.findById(id);
        if (!created) {
            throw new Error(`Failed to load newly inserted todo ${id}`);
        }
        return created;
    }
    async update(id, data) {
        const sets = [];
        const params = [];
        if (data.text !== undefined) {
            sets.push("text = ?");
            params.push(data.text);
        }
        if (data.completed !== undefined) {
            sets.push("completed = ?");
            params.push(data.completed ? 1 : 0);
        }
        if (sets.length === 0) {
            return this.findById(id);
        }
        params.push(id);
        const [result] = await this.pool.execute(`UPDATE todos SET ${sets.join(", ")} WHERE id = ?`, params);
        return result.affectedRows > 0 ? this.findById(id) : null;
    }
    async deleteById(id) {
        const [result] = await this.pool.execute("DELETE FROM todos WHERE id = ?", [id]);
        return result.affectedRows > 0;
    }
    async deleteCompleted() {
        const [result] = await this.pool.execute("DELETE FROM todos WHERE completed = 1");
        return result.affectedRows;
    }
}
export class InMemoryTodoRepository {
    records = new Map();
    sequence = 0;
    async findAll(status) {
        const ordered = Array.from(this.records.values()).sort((a, b) => a.internalSeq - b.internalSeq);
        if (status === TODO_FILTER.ACTIVE)
            return ordered.filter((item) => !item.completed);
        if (status === TODO_FILTER.COMPLETED)
            return ordered.filter((item) => item.completed);
        return ordered;
    }
    async findById(id) {
        return this.records.get(id) ?? null;
    }
    async countSummary() {
        let active = 0;
        let completed = 0;
        for (const item of this.records.values()) {
            if (item.completed)
                completed += 1;
            else
                active += 1;
        }
        return { total: active + completed, active, completed };
    }
    async create(data) {
        const now = new Date();
        const record = {
            id: randomUUID(),
            text: data.text,
            completed: false,
            createdAt: now,
            updatedAt: now,
            internalSeq: ++this.sequence,
        };
        this.records.set(record.id, record);
        return record;
    }
    async update(id, data) {
        const existing = this.records.get(id);
        if (!existing)
            return null;
        const updated = {
            ...existing,
            text: data.text ?? existing.text,
            completed: data.completed ?? existing.completed,
            updatedAt: new Date(),
        };
        this.records.set(id, updated);
        return updated;
    }
    async deleteById(id) {
        return this.records.delete(id);
    }
    async deleteCompleted() {
        let removed = 0;
        for (const [id, record] of this.records) {
            if (record.completed) {
                this.records.delete(id);
                removed += 1;
            }
        }
        return removed;
    }
}
//# sourceMappingURL=todo.repository.js.map