import { randomUUID } from "node:crypto";
import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { TODO_FILTER, type TodoFilter } from "../constants/messages.js";
import type { TodoRecord } from "../models/todo.model.js";

export interface CreateTodoData {
  text: string;
}

export interface UpdateTodoData {
  text?: string;
  completed?: boolean;
}

export interface ITodoRepository {
  findAll(status: TodoFilter): Promise<TodoRecord[]>;
  findById(id: string): Promise<TodoRecord | null>;
  countSummary(): Promise<{ total: number; active: number; completed: number }>;
  create(data: CreateTodoData): Promise<TodoRecord>;
  update(id: string, data: UpdateTodoData): Promise<TodoRecord | null>;
  deleteById(id: string): Promise<boolean>;
  deleteCompleted(): Promise<number>;
}

interface TodoRow extends RowDataPacket {
  id: string;
  text: string;
  completed: number | boolean;
  created_at: Date | string;
  updated_at: Date | string;
  internal_seq: number | string;
}

interface SummaryRow extends RowDataPacket {
  total: number | string;
  active: number | string;
  completed: number | string;
}

const SELECT_COLUMNS = "id, text, completed, created_at, updated_at, internal_seq";

function mapTodoRow(row: TodoRow): TodoRecord {
  return {
    id: row.id,
    text: row.text,
    completed: Boolean(row.completed),
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    internalSeq: Number(row.internal_seq),
  };
}

export class MySqlTodoRepository implements ITodoRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(status: TodoFilter): Promise<TodoRecord[]> {
    const completedFlag =
      status === TODO_FILTER.ACTIVE ? 0 : status === TODO_FILTER.COMPLETED ? 1 : null;
    const whereClause = completedFlag !== null ? " WHERE completed = ?" : "";
    const params = completedFlag !== null ? [completedFlag] : [];

    const [rows] = await this.pool.query<TodoRow[]>(
      `SELECT ${SELECT_COLUMNS} FROM todos${whereClause} ORDER BY internal_seq ASC`,
      params
    );
    return rows.map(mapTodoRow);
  }

  async findById(id: string): Promise<TodoRecord | null> {
    const [rows] = await this.pool.query<TodoRow[]>(
      `SELECT ${SELECT_COLUMNS} FROM todos WHERE id = ? LIMIT 1`,
      [id]
    );
    return rows[0] ? mapTodoRow(rows[0]) : null;
  }

  async countSummary(): Promise<{ total: number; active: number; completed: number }> {
    const [rows] = await this.pool.query<SummaryRow[]>(
      `SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN completed = 0 THEN 1 ELSE 0 END), 0) AS active,
        COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed
      FROM todos`
    );
    const row = rows[0];
    return {
      total: Number(row?.total ?? 0),
      active: Number(row?.active ?? 0),
      completed: Number(row?.completed ?? 0),
    };
  }

  async create(data: CreateTodoData): Promise<TodoRecord> {
    const id = randomUUID();
    await this.pool.execute<ResultSetHeader>(
      "INSERT INTO todos (id, text, completed) VALUES (?, ?, 0)",
      [id, data.text]
    );
    const created = await this.findById(id);
    if (!created) {
      throw new Error(`Failed to load newly inserted todo ${id}`);
    }
    return created;
  }

  async update(id: string, data: UpdateTodoData): Promise<TodoRecord | null> {
    const sets: string[] = [];
    const params: (string | number)[] = [];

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
    const [result] = await this.pool.execute<ResultSetHeader>(
      `UPDATE todos SET ${sets.join(", ")} WHERE id = ?`,
      params
    );
    return result.affectedRows > 0 ? this.findById(id) : null;
  }

  async deleteById(id: string): Promise<boolean> {
    const [result] = await this.pool.execute<ResultSetHeader>(
      "DELETE FROM todos WHERE id = ?",
      [id]
    );
    return result.affectedRows > 0;
  }

  async deleteCompleted(): Promise<number> {
    const [result] = await this.pool.execute<ResultSetHeader>(
      "DELETE FROM todos WHERE completed = 1"
    );
    return result.affectedRows;
  }
}

export class InMemoryTodoRepository implements ITodoRepository {
  private readonly records = new Map<string, TodoRecord>();
  private sequence = 0;

  async findAll(status: TodoFilter): Promise<TodoRecord[]> {
    const ordered = Array.from(this.records.values()).sort(
      (a, b) => a.internalSeq - b.internalSeq
    );

    if (status === TODO_FILTER.ACTIVE) return ordered.filter((item) => !item.completed);
    if (status === TODO_FILTER.COMPLETED) return ordered.filter((item) => item.completed);
    return ordered;
  }

  async findById(id: string): Promise<TodoRecord | null> {
    return this.records.get(id) ?? null;
  }

  async countSummary(): Promise<{ total: number; active: number; completed: number }> {
    let active = 0;
    let completed = 0;

    for (const item of this.records.values()) {
      if (item.completed) completed += 1;
      else active += 1;
    }

    return { total: active + completed, active, completed };
  }

  async create(data: CreateTodoData): Promise<TodoRecord> {
    const now = new Date();
    const record: TodoRecord = {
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

  async update(id: string, data: UpdateTodoData): Promise<TodoRecord | null> {
    const existing = this.records.get(id);
    if (!existing) return null;

    const updated: TodoRecord = {
      ...existing,
      text: data.text ?? existing.text,
      completed: data.completed ?? existing.completed,
      updatedAt: new Date(),
    };
    this.records.set(id, updated);
    return updated;
  }

  async deleteById(id: string): Promise<boolean> {
    return this.records.delete(id);
  }

  async deleteCompleted(): Promise<number> {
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
