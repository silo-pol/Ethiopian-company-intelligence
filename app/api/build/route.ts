import { buildProfile } from "@/lib/pipeline";
import type { ValidationAudit } from "@/lib/trust";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * Live profile builder over Server-Sent Events.
 * GET /api/build?name=Some%20Company
 * Events: {type:"step",step,detail} ... {type:"audit",audit} ... {type:"done",profile,audit} | {type:"error",message}
 */
export async function GET(req: Request) {
  const name = new URL(req.url).searchParams.get("name")?.trim() ?? "";
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      let latestAudit: ValidationAudit | null = null;
      try {
        if (!name) throw new Error("Missing ?name= company name.");
        const profile = await buildProfile(
          { name },
          (step, detail) => send({ type: "step", step, detail }),
          (audit) => {
            latestAudit = audit;
            send({ type: "audit", audit });
          },
        );
        send({ type: "done", profile, audit: latestAudit });
      } catch (e) {
        send({ type: "error", message: e instanceof Error ? e.message : "Build failed." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
