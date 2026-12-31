import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { json } from "node:stream/consumers";
import { AGENTS, type AgentId } from "@/agents/agents";

// Stands in for OpenAI and Tavily over real HTTP, so tests cost nothing and the
// real client code still runs. It exists only in tests, never in the app.

type AiRequest = { stream?: boolean; reasoning?: { effort: string }; model: string; instructions: string; input: string; text: { format: { name: string } } };
/** "cut" ends a stream before the answer is complete. */
type Reply = { cut?: boolean; status?: number; text?: string; refusal?: string; body?: unknown };

const task = (title: string, dependsOn: number[] = []) => ({ title, description: "A small first step.", priority: "high", milestone: "Test the idea", dependsOn });

/** The laundry example from the project plan. "S999" is a source that was never found. */
const ANSWERS: Record<string, unknown> = {
  intake_questions: { questions: ["How many hours a day can you work?"] },
  search_plan: { queries: ["laundry service Mogadishu"] },
  boardroom_chair: { advisers: ["operations_planner", "financial_analyst"], reason: "This is about equipment and money." },
  boardroom_position: {
    options: [{ option: "Buy machines", strength: "Full control.", weakness: "Needs water and power." }],
    recommendation: "Work with existing laundries first.",
    reasoning: "Machines cost more than the founder has.",
    evidence: [{ text: "A laundry already works in the city.", basis: "source", sourceRefs: ["S1"] }],
    tradeOff: "You control less of the quality.",
    wouldChangePosition: ["A cheap room with reliable water."],
    risks: ["Partners may be late."],
    missingInformation: ["Partner prices"],
  },
  boardroom_review: {
    responses: [{ to: "Financial Analyst", weakestPoint: "Nobody asked for a price.", stance: "disagree", comment: "Quality matters more than the lowest cost." }],
    changedMind: false,
    finalRecommendation: "Start with two partners.",
  },
  boardroom_critique: { unsupportedClaims: ["Demand was not measured."], contradictions: [], unaddressedRisks: ["Lost clothes"], evidenceGaps: ["Partner prices"] },
  boardroom_conclusion: {
    recommendation: "Work with two existing laundries for three months.",
    summary: "This tests demand without buying machines.",
    justification: "Buying first would use money before demand is known.",
    alternatives: [{ option: "Buy machines", advantages: ["More control"], disadvantages: ["Needs more money"] }],
    financialImplications: ["No machines to pay for now."],
    operationalImplications: ["You depend on partners."],
    disagreements: ["The advisers disagree about quality control."],
    evidenceNeeded: ["Written partner prices"],
    nextSteps: [task("Visit five laundries"), task("Sign two partners", [0])],
  },
  conversation_reply: {
    answer: "A lower price needs more customers to earn the same.",
    basedOn: [{ text: "A laundry already works in the city.", basis: "source", sourceRefs: ["S1"] }],
    summary: "The founder asked about the price.",
    memory: null,
  },
  document_extraction: {
    kind: "quotation",
    title: "Washing machine quotation",
    details: "Two machines, delivery included.",
    currency: "USD",
    costs: [{ label: "Washing machines", type: "startup", amount: 750.5 }],
  },
};

function reportAnswer(agent: AgentId, input: string) {
  const updated = input.includes('"newInformation":{');
  return {
    summary: `${AGENTS[agent].report} for the laundry${updated ? ", updated" : ""}.`,
    sections: Object.fromEntries(
      Object.keys(AGENTS[agent].sections).map((key, i) => [
        key,
        i === 0
          ? [
              { text: "A laundry already works in the city.", basis: "source", sourceRefs: ["S1"] },
              { text: "Half of all families want delivery.", basis: "source", sourceRefs: ["S999"] },
            ]
          : [],
      ]),
    ),
    missingInformation: ["Local prices"],
    changes: updated ? ["The new price is included."] : [],
    // Sent only when asked for, because the answer must match the schema of the request.
    finance: {
      unitName: "bag of laundry",
      price: 5,
      monthlyUnits: { conservative: 50, base: 100, optimistic: 200 },
      costs: [
        { label: "Washing machines", type: "startup", amount: 600, basis: "assumption", sourceRefs: [] },
        { label: "Phone and transport", type: "fixed", amount: 90, basis: "assumption", sourceRefs: [] },
        { label: "Partner laundry", type: "variable", amount: 2, basis: "assumption", sourceRefs: [] },
      ],
    },
    risks: [{ title: "Clothes get lost", description: "Customers stop trusting you.", severity: "high", mitigation: "Label every bag." }],
    tasks: updated ? [] : [task("Interview ten families"), task("Run a one-week trial", [0])],
  };
}

/** Proposes a new price or a memory only when the question asks for it. */
function replyAnswer(input: string) {
  const { question } = JSON.parse(input) as { question?: string };
  return {
    ...(ANSWERS.conversation_reply as object),
    ...(question?.startsWith("Remember") && { memory: { text: "Works alone on weekdays.", scope: "personal" } }),
    financeChange: question?.startsWith("What if") ? { price: 4, monthlyUnits: null, costs: [{ label: "Delivery bike", type: "startup", amount: 300 }] } : null,
  };
}

export async function startFakeAi(port = 0) {
  const requests: AiRequest[] = [];
  /** The key of every AI request, in the same order. */
  const keys: (string | undefined)[] = [];
  const searches: string[] = [];
  /** Replies used once, before the normal answers. The key is a schema name or "search". */
  const queued = new Map<string, Reply[]>();

  const server = createServer(async (request, response) => {
    if (request.url === "/models") {
      const data = ["gpt-6.1-terra", "gpt-6.2-sol"].map((id) => ({ id, object: "model" }));
      return response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ object: "list", data }));
    }
    const body = (await json(request)) as AiRequest & { query: string };
    const send = (status: number, value: unknown) =>
      response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(value));

    if (request.url === "/search") {
      searches.push(body.query);
      const reply = queued.get("search")?.shift();
      const results = [{ title: "City laundry prices", url: "https://example.com/laundry", content: "A laundry works in the city." }];
      return send(reply?.status ?? 200, reply?.body ?? { results });
    }
    requests.push(body);
    keys.push(request.headers.authorization?.replace("Bearer ", ""));
    const name = body.text.format.name;
    const reply = queued.get(name)?.shift() ?? {};
    if (reply.status) return send(reply.status, reply.body ?? { error: { message: "failed" } });
    const answer = name.endsWith("_report") ? reportAnswer(name.replace("_report", "") as AgentId, body.input) : name === "conversation_reply" ? replyAnswer(body.input) : ANSWERS[name];
    const content = reply.refusal
      ? { type: "refusal", refusal: reply.refusal }
      : { type: "output_text", annotations: [], text: reply.text ?? JSON.stringify(answer) };
    const result = {
      id: "resp_test",
      object: "response",
      status: "completed",
      output: [{ type: "message", id: "msg_test", role: "assistant", status: "completed", content: [content] }],
      usage: { input_tokens: 1_000, output_tokens: 500, total_tokens: 1_500 },
    };
    if (!body.stream) return send(200, result);
    // The same answer in small pieces, like the real service. A question with "slowly" takes three seconds.
    const text = ("text" in content && content.text) || "";
    const pieces = text.match(/[\s\S]{1,12}/g) ?? [];
    const pause = body.input.includes("slowly") ? 3_000 / pieces.length : 0;
    response.writeHead(200, { "Content-Type": "text/event-stream" });
    const event = (value: { type: string }) => response.write(`event: ${value.type}\ndata: ${JSON.stringify(value)}\n\n`);
    for (const delta of pieces) {
      event({ type: "response.output_text.delta", delta } as { type: string });
      if (pause) await new Promise((done) => setTimeout(done, pause));
    }
    if (!reply.cut) event({ type: "response.completed", response: result } as { type: string });
    response.end();
  });
  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    requests,
    keys,
    searches,
    env: { OPENAI_API_KEY: "sk-test", OPENAI_BASE_URL: url, TAVILY_API_KEY: "tvly-test", TAVILY_BASE_URL: url },
    replyOnce(name: string, ...replies: Reply[]) {
      queued.set(name, [...(queued.get(name) ?? []), ...replies]);
    },
    reset() {
      requests.length = keys.length = searches.length = 0;
      queued.clear();
    },
    close: () => server.close(),
  };
}
