import { useState, useEffect, useCallback } from "react";
import {
  Todo,
  TodoFilters,
  CreateTodoInput,
  UpdateTodoInput,
  NLAction,
} from "./types";
import {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
  filterTodos,
  sortTodos,
} from "./todo-store";

export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filters, setFilters] = useState<TodoFilters>({
    status: "all",
    priority: "all",
  });
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(() => {
    setTodos(getTodos());
  }, []);

  useEffect(() => {
    refresh();
    setLoaded(true);
  }, [refresh]);

  const filteredTodos = sortTodos(filterTodos(todos, filters));

  const handleCreate = useCallback(
    (input: CreateTodoInput) => {
      createTodo(input);
      refresh();
    },
    [refresh]
  );

  const handleUpdate = useCallback(
    (id: string, updates: UpdateTodoInput) => {
      updateTodo(id, updates);
      refresh();
    },
    [refresh]
  );

  const handleDelete = useCallback(
    (id: string) => {
      deleteTodo(id);
      refresh();
    },
    [refresh]
  );

  return {
    todos,
    filteredTodos,
    filters,
    setFilters,
    loaded,
    create: handleCreate,
    update: handleUpdate,
    delete: handleDelete,
    refresh,
  };
}

export function useNLInterface(
  todos: Todo[],
  actions: {
    create: (input: CreateTodoInput) => void;
    update: (id: string, updates: UpdateTodoInput) => void;
    delete: (id: string) => void;
    setFilters: (filters: TodoFilters) => void;
  }
) {
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<
    Array<{ role: "user" | "assistant"; text: string }>
  >([]);

  const processActions = useCallback(
    (nlActions: NLAction[]) => {
      const results: string[] = [];

      for (const action of nlActions) {
        switch (action.type) {
          case "create":
            actions.create(action.todo);
            results.push(action.message);
            break;
          case "update":
            try {
              actions.update(action.todoId, action.updates);
              results.push(action.message);
            } catch {
              results.push(
                `Could not update todo: it may have been deleted.`
              );
            }
            break;
          case "delete":
            try {
              actions.delete(action.todoId);
              results.push(action.message);
            } catch {
              results.push(
                `Could not delete todo: it may have already been removed.`
              );
            }
            break;
          case "list":
            if (action.filters) {
              actions.setFilters({
                status: action.filters.status ?? "all",
                priority: action.filters.priority ?? "all",
              });
            }
            results.push(action.message);
            break;
          case "error":
            results.push(action.message);
            break;
        }
      }

      return results.join("\n");
    },
    [actions]
  );

  const sendMessage = useCallback(
    async (message: string) => {
      setLoading(true);
      setMessages((prev) => [...prev, { role: "user", text: message }]);

      try {
        const response = await fetch("/api/nl", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message, todos }),
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || "Request failed");
        }

        const data = await response.json();
        const resultMessage = processActions(data.actions);
        setMessages((prev) => [
          ...prev,
          { role: "assistant", text: resultMessage },
        ]);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Something went wrong";
        setMessages((prev) => [
          ...prev,
          { role: "assistant", text: `Error: ${errorMessage}` },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [todos, processActions]
  );

  return { messages, loading, sendMessage };
}
