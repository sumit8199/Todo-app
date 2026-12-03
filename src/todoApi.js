const API_BASE = (import.meta.env?.VITE_API_BASE_URL || "/api/v1").replace(/\/+$/, "");

async function requestJson(path, options = {}, fetchImpl = fetch) {
  const response = await fetchImpl(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    const message =
      payload?.error?.details?.[0]?.message ||
      payload?.error?.message ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

export async function fetchTodos(status = "all", fetchImpl = fetch) {
  const query = new URLSearchParams({ status }).toString();
  const payload = await requestJson(`/todos?${query}`, { method: "GET" }, fetchImpl);
  return {
    items: payload.data ?? [],
    summary: payload.meta?.summary ?? { total: 0, active: 0, completed: 0 },
  };
}

export async function createTodo(text, fetchImpl = fetch) {
  const payload = await requestJson(
    "/todos",
    { method: "POST", body: JSON.stringify({ text }) },
    fetchImpl
  );
  return payload.data;
}

export async function updateTodo(id, updates, fetchImpl = fetch) {
  const payload = await requestJson(
    `/todos/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(updates) },
    fetchImpl
  );
  return payload.data;
}

export async function deleteTodo(id, fetchImpl = fetch) {
  await requestJson(`/todos/${encodeURIComponent(id)}`, { method: "DELETE" }, fetchImpl);
}

export async function clearCompletedTodos(fetchImpl = fetch) {
  const payload = await requestJson("/todos/completed", { method: "DELETE" }, fetchImpl);
  return payload.data;
}
