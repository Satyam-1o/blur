import type { NextRequest } from "next/server";
import {
  type ActionResult,
  type LeaveResult,
  getSnapshot,
  joinRoom,
  leaveRoom,
  rematch,
  setReady,
  startGame,
  submitGuess,
  submitPick,
  submitSkip,
} from "@/lib/server/roomStore";

interface RouteContextShape {
  params: Promise<{ id: string }>;
}

function respond(result: ActionResult | LeaveResult) {
  return Response.json(result, { status: result.ok ? 200 : 400 });
}

export async function GET(request: NextRequest, { params }: RouteContextShape) {
  const { id } = await params;
  const token = request.nextUrl.searchParams.get("t") ?? "";
  const state = getSnapshot(id, token);
  if (!state) {
    return Response.json({ ok: false, error: "This match no longer exists." }, { status: 404 });
  }
  return Response.json({ ok: true, state });
}

export async function POST(request: NextRequest, { params }: RouteContextShape) {
  const { id } = await params;

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  const token = typeof body.token === "string" ? body.token : "";
  const action = typeof body.action === "string" ? body.action : "";
  const roundIndex = typeof body.roundIndex === "number" ? body.roundIndex : -1;

  switch (action) {
    case "join": {
      const result = joinRoom(id, body.name, token || undefined);
      return Response.json(result, { status: result.ok ? 200 : 400 });
    }
    case "ready":
      return respond(setReady(id, token, body.ready === true));
    case "start":
      return respond(startGame(id, token));
    case "guess":
      return respond(submitGuess(id, token, roundIndex, typeof body.guess === "string" ? body.guess : ""));
    case "pick":
      return respond(
        submitPick(id, token, roundIndex, typeof body.selectedId === "number" ? body.selectedId : -1),
      );
    case "skip":
      return respond(submitSkip(id, token, roundIndex));
    case "rematch":
      return respond(rematch(id, token));
    case "leave": {
      const result = leaveRoom(id, token);
      return respond(result);
    }
    default:
      return Response.json({ ok: false, error: "Unknown action." }, { status: 400 });
  }
}
