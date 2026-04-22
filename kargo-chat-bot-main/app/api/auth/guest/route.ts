import { NextResponse } from "next/server";

export async function POST() {
  // Minimal guest auth for beta: mark guest as allowed
  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.json({ ok: true });
}
