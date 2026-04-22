// app/api/agent/route.ts
import { NextResponse } from 'next/server';
import { generateText } from 'ai';
import { openai } from '@ai-sdk/openai';

// --- CONFIG & AUTH ---
const PREVENT_TICKET_CREATION = process.env.PREVENT_TICKET_CREATION === 'true';

function requiredEnv(key: string) {
  const v = process.env[key];
  if (!v) throw new Error(`${key} is required`);
  return v;
}

function zendeskAuthHeader() {
  const email = requiredEnv('ZENDESK_EMAIL');
  const token = requiredEnv('ZENDESK_API_TOKEN');
  return `Basic ${Buffer.from(`${email}/token:${token}`).toString('base64')}`;
}

// --- ZENDESK HELPERS ---
async function zendeskListArticles() {
  const subdomain = requiredEnv('ZENDESK_SUBDOMAIN');
  const locale = process.env.ZENDESK_LOCALE || 'en-us';
  const url = `https://${subdomain}.zendesk.com/api/v2/help_center/${locale}/articles.json`;
  const res = await fetch(url, { headers: { Authorization: zendeskAuthHeader() }, cache: 'no-store' });
  if (!res.ok) throw new Error(`List articles failed: ${res.status}`);
  return res.json();
}

async function zendeskCreateTicket(ticket: any) {
  const subdomain = requiredEnv('ZENDESK_SUBDOMAIN');
  const url = `https://${subdomain}.zendesk.com/api/v2/tickets.json`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: zendeskAuthHeader() },
    body: JSON.stringify({ ticket }),
  });
  if (!res.ok) throw new Error(`Create ticket failed: ${res.status}`);
  return res.json();
}

// --- SCORING & UTILS ---
function tokenize(s = '') { 
  return String(s || '').toLowerCase().replace(/<[^>]*>/g, ' ').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2); 
}

function keywordOverlap(a: string, b: string) {
  const A = new Set(tokenize(a)), B = new Set(tokenize(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

// --- SOLUTION ENGINE ---
async function synthesizeAnswerSafe(question: string, title: string, bodyHtml: string, url: string) {
  const prompt = `You are a Support Engineer. SOLVE the user's problem.
  
  FORMATTING RULES:
  1. Use double line breaks between EVERY step.
  2. Use "Step 1:", "Step 2:", etc. in bold.
  3. Use bullet points for sub-details.
  4. Keep sentences short.

  DOCS: Title: ${title} | Content: ${bodyHtml}
  USER QUESTION: ${question}`;

  try {
    const { text } = await generateText({ 
      model: openai(process.env.OPENAI_MODEL || 'gpt-4o-mini'), 
      prompt 
    });
    return `${String(text).trim()}\n\n**Source:** [${title}](${url})`; 
  } catch (e) {
    return `To solve this, please follow the steps in our guide: [${title}](${url})`;
  }
}

// --- MAIN HANDLER ---
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    
    // 1. EXTRACT DATA
    const messages = Array.isArray(body.messages) ? body.messages : [];
    
    // FIX: Added 'any' type to 'm' to resolve build error
    const firstQuestion = messages.find((m: any) => m.role === 'user')?.content || "Support Request";
    
    let currentInput = "";
    if (body.message?.parts) {
        currentInput = body.message.parts.map((p: any) => p.text || "").join(" ").trim();
    } else {
        currentInput = (messages[messages.length - 1]?.content || "").trim();
    }

    if (!currentInput) return NextResponse.json({ reply: "Please enter a question." });

    // 2. TICKET LOGIC
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
    const providedEmail = currentInput.match(emailRegex)?.[0];
    const isTicketReq = /create a ticket|yes|support|talk to human/i.test(currentInput);
    
    // FIX: Added 'any' type to 'm' here as well
    const conversationLog = messages.map((m: any) => `${m.role.toUpperCase()}: ${m.content}`).join('\n');

    if (isTicketReq && !providedEmail) {
      return NextResponse.json({ reply: "I'd be happy to open a ticket for you! What is your email address so our team can follow up?" });
    }

    if (providedEmail) {
      const ticketPayload = {
        subject: `AI Support: ${firstQuestion.slice(0, 60)}`, 
        requester: { email: providedEmail },
        comment: { body: `FULL TRANSCRIPT:\n${conversationLog}\n\nLATEST INPUT: ${currentInput}`, public: false }
      };

      if (PREVENT_TICKET_CREATION) return NextResponse.json({ reply: "[Dev Mode] Ticket creation skipped." });
      const created = await zendeskCreateTicket(ticketPayload);
      return NextResponse.json({ reply: `Ticket #${created.ticket.id} created! We have shared our conversation history with the team. They will email you at ${providedEmail}.` });
    }

    // 3. KB SEARCH
    const list = await zendeskListArticles();
    let best = { art: null as any, score: 0 };
    for (const art of (list.articles || [])) {
      const score = (keywordOverlap(currentInput, art.title) * 0.6) + (keywordOverlap(currentInput, art.body || art.html_body) * 0.4);
      if (score > best.score) { best.art = art; best.score = score; }
    }

    if (best.art && best.score >= Number(process.env.KB_CONFIDENCE_THRESHOLD || '0.01')) {
      const reply = await synthesizeAnswerSafe(currentInput, best.art.title, best.art.body || best.art.html_body, best.art.html_url);
      return NextResponse.json({ reply: `${reply}\n\nWas this helpful? If not, just say "create a ticket" and I'll help you out!` });
    }

    return NextResponse.json({ reply: "I couldn't find a direct solution. Would you like me to open a support ticket for you?" });

  } catch (err: any) {
    console.error("AGENT ERROR:", err);
    return NextResponse.json({ reply: "I encountered an error connecting to Zendesk." });
  }
}
