"use client";

import { useMemo } from "react";
import { useTodos, useNLInterface } from "@/lib/hooks";
import TodoForm from "./TodoForm";
import TodoItem from "./TodoItem";
import TodoFilters from "./TodoFilters";
import NLChat from "./NLChat";

export default function TodoApp() {
  const {
    todos,
    filteredTodos,
    filters,
    setFilters,
    loaded,
    create,
    update,
    delete: deleteTodo,
    refresh,
  } = useTodos();

  const nlActions = useMemo(
    () => ({
      create: (...args: Parameters<typeof create>) => {
        create(...args);
        refresh();
      },
      update: (...args: Parameters<typeof update>) => {
        update(...args);
        refresh();
      },
      delete: (...args: Parameters<typeof deleteTodo>) => {
        deleteTodo(...args);
        refresh();
      },
      setFilters,
    }),
    [create, update, deleteTodo, setFilters, refresh]
  );

  const { messages, loading, sendMessage } = useNLInterface(todos, nlActions);

  if (!loaded) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <TodoForm onSubmit={create} />

      {todos.length > 0 && (
        <TodoFilters
          filters={filters}
          onChange={setFilters}
          totalCount={todos.length}
          filteredCount={filteredTodos.length}
        />
      )}

      <div className="space-y-2">
        {filteredTodos.length === 0 && todos.length > 0 && (
          <p className="text-center text-gray-400 text-sm py-8">
            No todos match the current filters.
          </p>
        )}
        {todos.length === 0 && (
          <p className="text-center text-gray-400 text-sm py-8">
            No todos yet. Add one above or use the AI assistant!
          </p>
        )}
        {filteredTodos.map((todo) => (
          <TodoItem
            key={todo.id}
            todo={todo}
            onUpdate={update}
            onDelete={deleteTodo}
          />
        ))}
      </div>

      <NLChat messages={messages} loading={loading} onSend={sendMessage} />
    </div>
  );
}
