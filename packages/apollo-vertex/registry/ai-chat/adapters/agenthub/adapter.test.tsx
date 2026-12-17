import { toolDefinition } from "@tanstack/ai";
import { ChatClient, clientTools } from "@tanstack/ai-client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { presentChoicesClient } from "../../tools/choices/choices-tool";
import {
  type AgentHubAdapterConfig,
  createAgentHubConnection,
} from "./adapter";

const lookupInput = z.object({ city: z.string() });

const lookupWeatherClient = toolDefinition({
  name: "lookupWeather",
  description: "Look up the weather for a city",
  inputSchema: lookupInput,
  outputSchema: z.object({ forecast: z.string() }),
}).client(() => ({ forecast: "sunny" }));

// One OpenAI-compatible SSE response, as AgentHub sends it.
function sseResponse(chunks: ReadonlyArray<unknown>): Response {
  let body = "";
  for (const chunk of chunks) {
    body += `data: ${JSON.stringify(chunk)}\n\n`;
  }
  body += "data: [DONE]\n\n";
  return new Response(body, {
    headers: { "Content-Type": "text/event-stream" },
  });
}

function textChunk(content: string) {
  return { choices: [{ delta: { content } }] };
}

function toolCallChunk(name: string, args: string) {
  return {
    choices: [
      {
        delta: {
          tool_calls: [
            { index: 0, id: "call_1", function: { name, arguments: args } },
          ],
        },
      },
    ],
  };
}

function finishChunk(reason: string) {
  return { choices: [{ finish_reason: reason, delta: {} }] };
}

function stubFetch(responses: ReadonlyArray<Response>) {
  const fetchMock = vi.fn<typeof fetch>();
  for (const response of responses) {
    fetchMock.mockResolvedValueOnce(response);
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const requestBodySchema = z.object({ messages: z.array(z.unknown()) });

function requestMessages(
  fetchMock: ReturnType<typeof stubFetch>,
  call: number,
) {
  const body = fetchMock.mock.calls[call]?.[1]?.body;
  if (typeof body !== "string") {
    throw new TypeError("Expected a JSON string request body");
  }
  return requestBodySchema.parse(JSON.parse(body)).messages;
}

function createClient(
  options: Partial<Pick<AgentHubAdapterConfig, "baseUrl" | "headers">> = {},
) {
  const tools = clientTools(presentChoicesClient, lookupWeatherClient);
  const connection = createAgentHubConnection({
    baseUrl: "https://example.test/llm/api",
    model: { vendor: "openai", name: "gpt-test" },
    accessToken: "token",
    tools,
    ...options,
  });
  return new ChatClient({ threadId: "thread-1", connection, tools });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AgentHub connection", () => {
  it("streams a text reply into an assistant message", async () => {
    stubFetch([
      sseResponse([textChunk("Hel"), textChunk("lo"), finishChunk("stop")]),
    ]);
    const client = createClient();

    await client.sendMessage("Hi");

    const assistant = client.getMessages().at(-1);
    expect(assistant?.role).toBe("assistant");
    expect(assistant?.parts).toEqual([
      expect.objectContaining({ type: "text", content: "Hello" }),
    ]);
  });

  it("sends the caller's headers without letting them replace its own", async () => {
    const fetchMock = stubFetch([
      sseResponse([textChunk("Hi"), finishChunk("stop")]),
    ]);
    const client = createClient({
      headers: { "X-Proxy-Route": "chat", authorization: "Bearer other" },
    });

    await client.sendMessage("Hi");

    const sent = new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
    expect(Object.fromEntries(sent)).toEqual({
      "x-proxy-route": "chat",
      "content-type": "application/json",
      authorization: "Bearer token",
      "x-uipath-llmgateway-normalizedapi-modelname": "gpt-test",
    });
  });

  it("adds one path separator to a base URL that ends in a slash", async () => {
    const fetchMock = stubFetch([
      sseResponse([textChunk("Hi"), finishChunk("stop")]),
    ]);
    const client = createClient({ baseUrl: "https://example.test/llm/api/" });

    await client.sendMessage("Hi");

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://example.test/llm/api/chat/completions",
    );
  });

  it("runs a client tool and sends its result in a follow-up request", async () => {
    const fetchMock = stubFetch([
      sseResponse([
        toolCallChunk("lookupWeather", '{"city":"Cluj"}'),
        finishChunk("tool_calls"),
      ]),
      sseResponse([textChunk("It is sunny."), finishChunk("stop")]),
    ]);
    const client = createClient();

    await client.sendMessage("Weather in Cluj?");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(requestMessages(fetchMock, 1)).toEqual([
      { role: "user", content: "Weather in Cluj?" },
      {
        role: "assistant",
        content: null,
        tool_calls: [
          { id: "call_1", name: "lookupWeather", arguments: { city: "Cluj" } },
        ],
      },
      {
        role: "tool",
        content: { result: '{"forecast":"sunny"}', call_id: "call_1" },
      },
    ]);
    const lastText = client
      .getMessages()
      .at(-1)
      ?.parts.find((part) => part.type === "text");
    expect(lastText).toEqual(
      expect.objectContaining({ content: "It is sunny." }),
    );
  });

  it("runs a skipFollowUp tool without a second request", async () => {
    const choices = {
      prompt: "Pick one",
      options: [{ id: "a", label: "Option A" }],
    };
    const fetchMock = stubFetch([
      sseResponse([
        toolCallChunk("presentChoices", JSON.stringify(choices)),
        finishChunk("tool_calls"),
      ]),
    ]);
    const client = createClient();

    await client.sendMessage("Give me options");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const toolCalls = [];
    for (const message of client.getMessages()) {
      for (const part of message.parts) {
        if (part.type === "tool-call") {
          toolCalls.push(part);
        }
      }
    }
    expect(toolCalls).toEqual([
      expect.objectContaining({ name: "presentChoices", output: choices }),
    ]);
  });
});
