import type { NextRequest } from "next/server";
import {
  closeConnection,
  openConnection,
  subscribe,
  touchConnection,
} from "@/lib/server/roomStore";

interface RouteContextShape {
  params: Promise<{ id: string }>;
}

const encoder = new TextEncoder();

function frame(data: string) {
  return `event: state\ndata: ${data}\n\n`;
}

/**
 * Server-Sent Events feed for one match. The first frame is the room's current
 * state; after that every mutation (join, ready, an answer, a phase change, a
 * disconnect) is pushed as it happens. A keepalive comment every 12s doubles as
 * a presence ping so idle tabs are not mistaken for gone ones.
 */
export async function GET(request: NextRequest, { params }: RouteContextShape) {
  const { id } = await params;
  const token = request.nextUrl.searchParams.get("t") ?? "";

  const initial = openConnection(id, token);
  if (initial === null) {
    return Response.json({ ok: false, error: "This match is no longer open." }, { status: 404 });
  }

  let teardown = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          /* the stream is already closed */
        }
      };

      write(frame(initial));

      const unsubscribe = subscribe(id, (payload) => write(frame(payload)));
      const ping = setInterval(() => {
        touchConnection(id, token);
        write(": ping\n\n");
      }, 12_000);

      teardown = () => {
        clearInterval(ping);
        unsubscribe();
        closeConnection(id, token);
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };

      request.signal.addEventListener("abort", teardown, { once: true });
    },
    cancel() {
      teardown();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
