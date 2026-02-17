import {
  Todo,
  CreateTodoInput,
  UpdateTodoInput,
  TodoFilters,
  Priority,
  Status,
} from "./types";

const STORAGE_KEY = "todo-vibe-todos";

function loadTodos(): Todo[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Todo[];
  } catch {
    return [];
  }
}

function saveTodos(todos: Todo[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

export function getTodos(): Todo[] {
  return loadTodos();
}

export function getTodoById(id: string): Todo | undefined {
  return loadTodos().find((t) => t.id === id);
}

export function createTodo(input: CreateTodoInput): Todo {
  const now = new Date().toISOString();
  const todo: Todo = {
    id: crypto.randomUUID(),
    title: input.title,
    description: input.description ?? "",
    priority: input.priority ?? "medium",
    status: "pending",
    dueDate: input.dueDate ?? null,
    createdAt: now,
    updatedAt: now,
  };
  const todos = loadTodos();
  todos.push(todo);
  saveTodos(todos);
  return todo;
}

export function updateTodo(id: string, updates: UpdateTodoInput): Todo {
  const todos = loadTodos();
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) {
    throw new Error(`Todo with id ${id} not found`);
  }
  const updated: Todo = {
    ...todos[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  todos[index] = updated;
  saveTodos(todos);
  return updated;
}

export function deleteTodo(id: string): void {
  const todos = loadTodos();
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) {
    throw new Error(`Todo with id ${id} not found`);
  }
  todos.splice(index, 1);
  saveTodos(todos);
}

export function filterTodos(
  todos: Todo[],
  filters: TodoFilters
): Todo[] {
  return todos.filter((todo) => {
    if (filters.status !== "all" && todo.status !== filters.status) {
      return false;
    }
    if (filters.priority !== "all" && todo.priority !== filters.priority) {
      return false;
    }
    return true;
  });
}

export function searchTodos(
  todos: Todo[],
  query: string
): Todo[] {
  const lower = query.toLowerCase();
  return todos.filter(
    (t) =>
      t.title.toLowerCase().includes(lower) ||
      t.description.toLowerCase().includes(lower)
  );
}

export function sortTodos(todos: Todo[]): Todo[] {
  const priorityOrder: Record<Priority, number> = {
    high: 0,
    medium: 1,
    low: 2,
  };
  const statusOrder: Record<Status, number> = {
    pending: 0,
    completed: 1,
  };
  return [...todos].sort((a, b) => {
    // Pending before completed
    const statusDiff = statusOrder[a.status] - statusOrder[b.status];
    if (statusDiff !== 0) return statusDiff;
    // High priority first
    const priorityDiff =
      priorityOrder[a.priority] - priorityOrder[b.priority];
    if (priorityDiff !== 0) return priorityDiff;
    // Earlier due date first (nulls last)
    if (a.dueDate && b.dueDate) {
      return a.dueDate.localeCompare(b.dueDate);
    }
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    // Newest first
    return b.createdAt.localeCompare(a.createdAt);
  });
}
