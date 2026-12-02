import type { NextRequest } from "next/server";
import { createRoom } from "@/lib/server/roomStore";

export async function POST(request: NextRequest) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  const result = createRoom({ name: body.name, rounds: body.rounds, mode: body.mode });
  return Response.json(result);
}
