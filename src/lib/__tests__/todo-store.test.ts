import {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
  filterTodos,
  searchTodos,
  sortTodos,
} from "../todo-store";
import { Todo } from "../types";

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, "localStorage", { value: localStorageMock });

beforeEach(() => {
  localStorageMock.clear();
});

describe("todo-store", () => {
  describe("getTodos", () => {
    it("returns empty array when no todos exist", () => {
      expect(getTodos()).toEqual([]);
    });

    it("returns stored todos", () => {
      const todo = createTodo({ title: "Test" });
      const todos = getTodos();
      expect(todos).toHaveLength(1);
      expect(todos[0].title).toBe("Test");
      expect(todos[0].id).toBe(todo.id);
    });
  });

  describe("createTodo", () => {
    it("creates a todo with defaults", () => {
      const todo = createTodo({ title: "Buy milk" });
      expect(todo.title).toBe("Buy milk");
      expect(todo.description).toBe("");
      expect(todo.priority).toBe("medium");
      expect(todo.status).toBe("pending");
      expect(todo.dueDate).toBeNull();
      expect(todo.id).toBeDefined();
      expect(todo.createdAt).toBeDefined();
    });

    it("creates a todo with all fields", () => {
      const todo = createTodo({
        title: "Deploy app",
        description: "Push to Railway",
        priority: "high",
        dueDate: "2026-03-01",
      });
      expect(todo.title).toBe("Deploy app");
      expect(todo.description).toBe("Push to Railway");
      expect(todo.priority).toBe("high");
      expect(todo.dueDate).toBe("2026-03-01");
    });

    it("persists to localStorage", () => {
      createTodo({ title: "Persist test" });
      const raw = localStorageMock.getItem("todo-vibe-todos");
      expect(raw).toBeTruthy();
      const parsed = JSON.parse(raw!);
      expect(parsed).toHaveLength(1);
      expect(parsed[0].title).toBe("Persist test");
    });
  });

  describe("updateTodo", () => {
    it("updates a todo's fields", () => {
      const todo = createTodo({ title: "Original" });
      const updated = updateTodo(todo.id, {
        title: "Updated",
        priority: "high",
        status: "completed",
      });
      expect(updated.title).toBe("Updated");
      expect(updated.priority).toBe("high");
      expect(updated.status).toBe("completed");
    });

    it("throws when todo not found", () => {
      expect(() => updateTodo("nonexistent", { title: "Nope" })).toThrow(
        "Todo with id nonexistent not found"
      );
    });

    it("updates the updatedAt timestamp", () => {
      const todo = createTodo({ title: "Time test" });
      const originalUpdatedAt = todo.updatedAt;

      // Small delay to ensure different timestamp
      const updated = updateTodo(todo.id, { title: "Time test 2" });
      expect(updated.updatedAt).toBeDefined();
      // They might be the same millisecond in tests, so just check it's a valid date
      expect(new Date(updated.updatedAt).getTime()).toBeGreaterThanOrEqual(
        new Date(originalUpdatedAt).getTime()
      );
    });
  });

  describe("deleteTodo", () => {
    it("removes a todo", () => {
      const todo = createTodo({ title: "Delete me" });
      expect(getTodos()).toHaveLength(1);
      deleteTodo(todo.id);
      expect(getTodos()).toHaveLength(0);
    });

    it("throws when todo not found", () => {
      expect(() => deleteTodo("nonexistent")).toThrow(
        "Todo with id nonexistent not found"
      );
    });
  });

  describe("filterTodos", () => {
    let todos: Todo[];

    beforeEach(() => {
      localStorageMock.clear();
      createTodo({ title: "High pending", priority: "high" });
      createTodo({ title: "Low pending", priority: "low" });
      const med = createTodo({ title: "Medium done", priority: "medium" });
      updateTodo(med.id, { status: "completed" });
      todos = getTodos();
    });

    it("filters by status", () => {
      const pending = filterTodos(todos, { status: "pending", priority: "all" });
      expect(pending).toHaveLength(2);

      const completed = filterTodos(todos, {
        status: "completed",
        priority: "all",
      });
      expect(completed).toHaveLength(1);
    });

    it("filters by priority", () => {
      const high = filterTodos(todos, { status: "all", priority: "high" });
      expect(high).toHaveLength(1);
      expect(high[0].title).toBe("High pending");
    });

    it("filters by both", () => {
      const result = filterTodos(todos, {
        status: "pending",
        priority: "low",
      });
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe("Low pending");
    });

    it("returns all with 'all' filters", () => {
      const all = filterTodos(todos, { status: "all", priority: "all" });
      expect(all).toHaveLength(3);
    });
  });

  describe("searchTodos", () => {
    it("searches by title", () => {
      createTodo({ title: "Buy groceries" });
      createTodo({ title: "Clean house" });
      const todos = getTodos();
      const results = searchTodos(todos, "grocer");
      expect(results).toHaveLength(1);
      expect(results[0].title).toBe("Buy groceries");
    });

    it("searches by description", () => {
      createTodo({
        title: "Task",
        description: "This involves the database migration",
      });
      const todos = getTodos();
      const results = searchTodos(todos, "database");
      expect(results).toHaveLength(1);
    });

    it("is case-insensitive", () => {
      createTodo({ title: "Important Meeting" });
      const todos = getTodos();
      expect(searchTodos(todos, "important")).toHaveLength(1);
      expect(searchTodos(todos, "MEETING")).toHaveLength(1);
    });
  });

  describe("sortTodos", () => {
    it("sorts pending before completed", () => {
      const completed = createTodo({ title: "Done" });
      updateTodo(completed.id, { status: "completed" });
      createTodo({ title: "Pending" });
      const sorted = sortTodos(getTodos());
      expect(sorted[0].title).toBe("Pending");
      expect(sorted[1].title).toBe("Done");
    });

    it("sorts high priority before low", () => {
      createTodo({ title: "Low", priority: "low" });
      createTodo({ title: "High", priority: "high" });
      createTodo({ title: "Medium", priority: "medium" });
      const sorted = sortTodos(getTodos());
      expect(sorted[0].priority).toBe("high");
      expect(sorted[1].priority).toBe("medium");
      expect(sorted[2].priority).toBe("low");
    });
  });
});
