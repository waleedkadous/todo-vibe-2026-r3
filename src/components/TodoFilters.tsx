"use client";

import { TodoFilters as TodoFiltersType, Priority, Status } from "@/lib/types";

interface TodoFiltersProps {
  filters: TodoFiltersType;
  onChange: (filters: TodoFiltersType) => void;
  totalCount: number;
  filteredCount: number;
}

export default function TodoFilters({
  filters,
  onChange,
  totalCount,
  filteredCount,
}: TodoFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2">
        <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
          Status
        </label>
        <select
          value={filters.status}
          onChange={(e) =>
            onChange({ ...filters, status: e.target.value as Status | "all" })
          }
          className="px-2.5 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="all">All</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
          Priority
        </label>
        <select
          value={filters.priority}
          onChange={(e) =>
            onChange({
              ...filters,
              priority: e.target.value as Priority | "all",
            })
          }
          className="px-2.5 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="all">All</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      <span className="text-xs text-gray-400 ml-auto">
        {filteredCount === totalCount
          ? `${totalCount} todo${totalCount !== 1 ? "s" : ""}`
          : `${filteredCount} of ${totalCount}`}
      </span>
    </div>
  );
}
