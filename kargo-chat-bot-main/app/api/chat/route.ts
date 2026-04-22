import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = await req.json();
  const origin = new URL(req.url).origin;

  // Pass everything to the agent
  const agentRes = await fetch(`${origin}/api/agent`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), 
  });

  const parsed = await agentRes.json();
  const replyText = parsed?.reply || "I encountered an error. How else can I help?";

  return NextResponse.json({
    id: `chat-${Date.now()}`,
    messages: [{ role: "assistant", parts: [{ type: "text", text: replyText }] }],
  });
}
