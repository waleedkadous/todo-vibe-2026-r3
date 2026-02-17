import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Todo, NLAction } from "@/lib/types";

const SYSTEM_PROMPT = `You are a todo manager assistant. You interpret natural language commands about todos and return structured JSON actions.

Current date/time: {{CURRENT_DATE}}

The user's existing todos are provided below as JSON. Use this data to resolve references like "the grocery shopping todo" or "my high priority tasks".

EXISTING TODOS:
{{TODOS}}

You must respond with valid JSON only. No markdown, no explanation, just JSON.

Response format - always return a JSON object with an "actions" array containing one or more actions:

{
  "actions": [
    { action object }
  ]
}

Action types:

1. CREATE a new todo:
{
  "type": "create",
  "todo": {
    "title": "string (required)",
    "description": "string (optional, default empty)",
    "priority": "low" | "medium" | "high" (optional, default "medium"),
    "dueDate": "YYYY-MM-DD" or null (optional)
  },
  "message": "Human-readable confirmation message"
}

2. UPDATE an existing todo (use the todo's actual id from the existing todos list):
{
  "type": "update",
  "todoId": "the actual uuid of the todo",
  "updates": {
    "title": "string (optional)",
    "description": "string (optional)",
    "priority": "low" | "medium" | "high" (optional),
    "status": "pending" | "completed" (optional),
    "dueDate": "YYYY-MM-DD" or null (optional)
  },
  "message": "Human-readable confirmation message"
}

3. DELETE a todo:
{
  "type": "delete",
  "todoId": "the actual uuid of the todo",
  "message": "Human-readable confirmation message"
}

4. LIST/QUERY todos (for queries, searches, or showing filtered results):
{
  "type": "list",
  "filters": {
    "status": "pending" | "completed" | "all" (optional),
    "priority": "low" | "medium" | "high" | "all" (optional),
    "dueBefore": "YYYY-MM-DD" (optional),
    "dueAfter": "YYYY-MM-DD" (optional),
    "searchText": "string" (optional)
  },
  "message": "Human-readable description of what's being shown"
}

5. ERROR (when you can't understand the request or it's ambiguous):
{
  "type": "error",
  "message": "Human-readable explanation of what went wrong or what you need clarified"
}

Important rules:
- When the user says "mark as done", "complete", "finish", etc., use an update action with status: "completed"
- When the user says "mark as pending", "reopen", "undo", etc., use an update action with status: "pending"
- Resolve todo references by matching against titles in the existing todos list
- If the user's request is ambiguous (e.g., multiple todos could match), return an error action asking for clarification
- For date-relative queries like "due this week", "due tomorrow", calculate actual dates based on the current date provided
- Support multiple actions in one request (e.g., "mark X and Y as done" = two update actions)
- Always include a friendly, concise message field`;

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY not configured" },
      { status: 500 }
    );
  }

  let body: { message: string; todos: Todo[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  const { message, todos } = body;
  if (!message || typeof message !== "string") {
    return NextResponse.json(
      { error: "Message is required" },
      { status: 400 }
    );
  }

  const currentDate = new Date().toISOString().split("T")[0];
  const todosJson =
    todos.length > 0
      ? JSON.stringify(
          todos.map((t) => ({
            id: t.id,
            title: t.title,
            description: t.description,
            priority: t.priority,
            status: t.status,
            dueDate: t.dueDate,
          })),
          null,
          2
        )
      : "No todos yet.";

  const systemPrompt = SYSTEM_PROMPT.replace(
    "{{CURRENT_DATE}}",
    currentDate
  ).replace("{{TODOS}}", todosJson);

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });

    const result = await model.generateContent([
      { text: systemPrompt },
      { text: `User request: ${message}` },
    ]);

    const responseText = result.response.text();
    let parsed: { actions: NLAction[] };

    try {
      parsed = JSON.parse(responseText);
    } catch {
      return NextResponse.json(
        {
          actions: [
            {
              type: "error" as const,
              message:
                "I had trouble understanding that. Could you rephrase your request?",
            },
          ],
        },
        { status: 200 }
      );
    }

    if (!parsed.actions || !Array.isArray(parsed.actions)) {
      return NextResponse.json(
        {
          actions: [
            {
              type: "error" as const,
              message:
                "I had trouble processing that. Could you try again?",
            },
          ],
        },
        { status: 200 }
      );
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Gemini API error:", error);
    return NextResponse.json(
      { error: "Failed to process natural language request" },
      { status: 500 }
    );
  }
}
