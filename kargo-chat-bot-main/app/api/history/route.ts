import { NextResponse } from "next/server";

export async function GET() {
  // Temporary: return empty history for unauthenticated users so the UI can load.
  // Replace with real DB lookup once auth & persistence are ready.
  const history = {
    id: `history-${Date.now()}`,
    messages: [],
  };

  return NextResponse.json(history, { status: 200 });
}
