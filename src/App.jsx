import { useCallback, useEffect, useState } from "react";
import {
  clearCompletedTodos,
  createTodo,
  deleteTodo,
  fetchTodos,
  updateTodo,
} from "./todoApi.js";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
];

export default function App() {
  const [todos, setTodos] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, completed: 0 });
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const loadList = useCallback(async (activeFilter) => {
    setIsLoading(true);
    setError("");
    try {
      const result = await fetchTodos(activeFilter);
      setTodos(result.items);
      setSummary(result.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError("");

    fetchTodos(filter)
      .then((result) => {
        if (cancelled) return;
        setTodos(result.items);
        setSummary(result.summary);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load tasks");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filter]);

  async function runMutation(action, fallbackMessage, rowId = null) {
    setError("");
    if (rowId) setBusyId(rowId);
    else setIsSubmitting(true);

    try {
      await action();
      await loadList(filter);
    } catch (err) {
      setError(err instanceof Error ? err.message : fallbackMessage);
    } finally {
      if (rowId) setBusyId(null);
      else setIsSubmitting(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || isSubmitting) return;

    void runMutation(async () => {
      await createTodo(trimmed);
      setText("");
    }, "Failed to add task");
  }

  function handleToggle(todo) {
    if (busyId === todo.id) return;
    void runMutation(
      () => updateTodo(todo.id, { completed: !todo.completed }),
      "Failed to update task",
      todo.id
    );
  }

  function handleDelete(todo) {
    if (busyId === todo.id) return;
    void runMutation(() => deleteTodo(todo.id), "Failed to delete task", todo.id);
  }

  function handleClearCompleted() {
    if (summary.completed === 0 || isSubmitting) return;
    void runMutation(clearCompletedTodos, "Failed to clear completed tasks");
  }

  const emptyMessage = isLoading
    ? "Loading tasks..."
    : summary.total === 0
      ? "No tasks yet."
      : "No tasks match this filter.";

  return (
    <main className="container">
      <h1>Todo List</h1>

      <form className="todo-form" onSubmit={handleSubmit}>
        <label htmlFor="todo-input" className="sr-only">
          New task
        </label>
        <input
          id="todo-input"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter a task..."
          maxLength={200}
          autoComplete="off"
          disabled={isSubmitting}
          required
        />
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Adding..." : "Add"}
        </button>
      </form>

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => void loadList(filter)}>
            Retry
          </button>
        </div>
      )}

      <div className="toolbar">
        <div className="filters" role="group" aria-label="Filter tasks">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="summary">
          <span id="task-count">
            {summary.active} {summary.active === 1 ? "task" : "tasks"} left
          </span>
          <button
            type="button"
            disabled={summary.completed === 0 || isSubmitting}
            onClick={handleClearCompleted}
          >
            Clear completed
          </button>
        </div>
      </div>

      <table className="todo-table">
        <thead>
          <tr>
            <th className="col-done">Done</th>
            <th className="col-task">Task</th>
            <th className="col-status">Status</th>
            <th className="col-action">Action</th>
          </tr>
        </thead>
        <tbody>
          {todos.length === 0 ? (
            <tr>
              <td colSpan={4} className="empty-cell">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            todos.map((todo) => {
              const isRowBusy = busyId === todo.id;
              return (
                <tr key={todo.id}>
                  <td className="col-done">
                    <input
                      type="checkbox"
                      checked={todo.completed}
                      disabled={isRowBusy}
                      aria-label={`Mark "${todo.text}" as ${todo.completed ? "active" : "completed"}`}
                      onChange={() => handleToggle(todo)}
                    />
                  </td>
                  <td className={todo.completed ? "col-task task-completed" : "col-task"}>
                    {todo.text}
                  </td>
                  <td className="col-status status-text">
                    {todo.completed ? "Completed" : "Pending"}
                  </td>
                  <td className="col-action">
                    <button
                      type="button"
                      className="btn-delete"
                      disabled={isRowBusy}
                      aria-label={`Delete "${todo.text}"`}
                      onClick={() => handleDelete(todo)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </main>
  );
}
