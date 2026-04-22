import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ ok: true, message: "chat route reachable" });
}

export async function POST(req: Request) {
  const body = await req.json();

  // If your agent backend is called via AGENT_BACKEND_URL, keep this.
  // If you don't have it set yet, it will fall back to a stub reply.
  const agentUrl = process.env.AGENT_BACKEND_URL;

  let replyText = "✅ Agent backend is live. Next step is wiring Zendesk + GPT.";
  let rawAgentResponse: any = null;

  if (agentUrl) {
    const agentRes = await fetch(agentUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const raw = await agentRes.text();

    try {
      rawAgentResponse = JSON.parse(raw);
      replyText =
        rawAgentResponse?.reply ??
        rawAgentResponse?.message ??
        rawAgentResponse?.text ??
        rawAgentResponse?.output ??
        raw;
    } catch {
      rawAgentResponse = raw;
      replyText = raw;
    }
  }

  // ✅ CRITICAL: respond using `parts`, not `content`
  const responsePayload = {
    id: `chat-${Date.now()}`,
    messages: [
      {
        id: `msg-${Date.now()}`,
        role: "assistant",
        parts: [{ type: "text", text: replyText }],
      },
    ],
    raw_agent_response: rawAgentResponse ?? { reply: replyText, received: body },
  };

  return NextResponse.json(responsePayload, {
    headers: { "Cache-Control": "no-store" },
  });
}
