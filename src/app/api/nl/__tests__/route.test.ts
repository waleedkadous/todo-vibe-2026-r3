/**
 * Tests for the NL API route logic.
 * These test the route handler's input validation.
 */

// Must set env before importing the route
process.env.GEMINI_API_KEY = "test-key";

// Mock the Google Generative AI module
jest.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      generateContent: jest.fn().mockResolvedValue({
        response: {
          text: () =>
            JSON.stringify({
              actions: [
                {
                  type: "create",
                  todo: { title: "Buy groceries", priority: "high" },
                  message: "Created todo: Buy groceries",
                },
              ],
            }),
        },
      }),
    }),
  })),
}));

// We need to mock next/server since NextRequest requires Node.js Request
// which isn't available in jsdom
jest.mock("next/server", () => {
  class MockNextRequest {
    private _body: string;
    method: string;
    url: string;

    constructor(url: string, init?: { method?: string; body?: string }) {
      this.url = url;
      this.method = init?.method ?? "GET";
      this._body = init?.body ?? "";
    }

    async json() {
      return JSON.parse(this._body);
    }
  }

  class MockNextResponse {
    static json(body: unknown, init?: { status?: number }) {
      return {
        status: init?.status ?? 200,
        json: async () => body,
      };
    }
  }

  return {
    NextRequest: MockNextRequest,
    NextResponse: MockNextResponse,
  };
});

import { POST } from "../route";
import { NextRequest } from "next/server";

describe("NL API Route", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, GEMINI_API_KEY: "test-key" };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns 500 when GEMINI_API_KEY is not set", async () => {
    delete process.env.GEMINI_API_KEY;
    const req = new NextRequest("http://localhost/api/nl", {
      method: "POST",
      body: JSON.stringify({ message: "hello", todos: [] }),
    });
    const res = await POST(req);
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("GEMINI_API_KEY not configured");
  });

  it("returns 400 when message is missing", async () => {
    const req = new NextRequest("http://localhost/api/nl", {
      method: "POST",
      body: JSON.stringify({ todos: [] }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Message is required");
  });

  it("returns actions from Gemini on valid request", async () => {
    const req = new NextRequest("http://localhost/api/nl", {
      method: "POST",
      body: JSON.stringify({
        message: "Add a todo to buy groceries with high priority",
        todos: [],
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.actions).toHaveLength(1);
    expect(body.actions[0].type).toBe("create");
    expect(body.actions[0].todo.title).toBe("Buy groceries");
  });
});
