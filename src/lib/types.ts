export type Priority = "low" | "medium" | "high";
export type Status = "pending" | "completed";

export interface Todo {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  dueDate: string | null; // ISO date string or null
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
}

export interface TodoFilters {
  status: Status | "all";
  priority: Priority | "all";
}

export interface CreateTodoInput {
  title: string;
  description?: string;
  priority?: Priority;
  dueDate?: string | null;
}

export interface UpdateTodoInput {
  title?: string;
  description?: string;
  priority?: Priority;
  status?: Status;
  dueDate?: string | null;
}

// NL interface types
export type NLActionType =
  | "create"
  | "update"
  | "delete"
  | "list"
  | "error";

export interface NLCreateAction {
  type: "create";
  todo: CreateTodoInput;
  message: string;
}

export interface NLUpdateAction {
  type: "update";
  todoId: string;
  updates: UpdateTodoInput;
  message: string;
}

export interface NLDeleteAction {
  type: "delete";
  todoId: string;
  message: string;
}

export interface NLListAction {
  type: "list";
  filters?: {
    status?: Status | "all";
    priority?: Priority | "all";
    dueBefore?: string;
    dueAfter?: string;
    searchText?: string;
  };
  message: string;
}

export interface NLErrorAction {
  type: "error";
  message: string;
}

export type NLAction =
  | NLCreateAction
  | NLUpdateAction
  | NLDeleteAction
  | NLListAction
  | NLErrorAction;
