import TodoApp from "@/components/TodoApp";

export default function Home() {
  return (
    <main className="min-h-screen pb-24">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <header className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Todo Vibe</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your todos with AI-powered natural language
          </p>
        </header>
        <TodoApp />
      </div>
    </main>
  );
}
