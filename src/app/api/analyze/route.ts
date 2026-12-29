import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || typeof (payload as { rawRequest?: unknown }).rawRequest !== "string" || !(payload as { rawRequest: string }).rawRequest.trim()) {
    return NextResponse.json({ error: "rawRequest must be a non-empty string." }, { status: 400 });
  }

  return NextResponse.json({ error: "Analysis is not implemented yet." }, { status: 501 });
}
