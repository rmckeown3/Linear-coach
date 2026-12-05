import { createServer } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { enqueueResult, flushQueue, type ResultRecord } from "./sync.ts";

const record: ResultRecord = {
  timestamp: "2026-05-02T18:00:00.000Z",
  student: "",
  activityType: "diagnostic",
  skills: ["slope-points"],
  score: 1,
  total: 2,
  missed: [
    {
      prompt: "What is the slope through (1, 2) and (4, 8)?",
      studentAnswer: "1/2",
      correctAnswer: "2",
      misconception: "rise-run-flipped",
      skill: "slope-points",
    },
  ],
  timeSpentSec: 40,
  mastery: { "slope-points": "not-yet" },
};

describe("results sync", () => {
  const closers: Array<() => void> = [];
  afterEach(() => {
    for (const close of closers) close();
    closers.length = 0;
  });

  it("skips silently when the endpoint is empty", async () => {
    const calls: unknown[] = [];
    const fetchImpl: typeof fetch = async (...args) => {
      calls.push(args);
      return new Response();
    };
    expect(enqueueResult([], record, "")).toEqual([]);
    expect(await flushQueue([record], "  ", fetchImpl)).toEqual([record]);
    expect(calls).toHaveLength(0);
  });

  it("posts text/plain JSON to a mock endpoint and keeps the queue when offline", async () => {
    const received: { type: string | undefined; body: string; modeHint: string }[] = [];
    const server = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        received.push({
          type: req.headers["content-type"],
          body: Buffer.concat(chunks).toString("utf8"),
          modeHint: req.method ?? "",
        });
        res.writeHead(200, { "Content-Type": "text/plain" });
        res.end("ok");
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
    closers.push(() => server.close());
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("no port");
    const endpoint = `http://127.0.0.1:${address.port}/linear-results`;

    const queued = enqueueResult([], record, endpoint);
    expect(queued[0]?.student).toBe("Brayden");
    const remaining = await flushQueue(queued, endpoint);
    expect(remaining).toEqual([]);
    expect(received).toHaveLength(1);
    expect(received[0]?.type).toContain("text/plain");
    const body = JSON.parse(received[0]?.body ?? "{}") as ResultRecord;
    expect(body.student).toBe("Brayden");
    expect(body.activityType).toBe("diagnostic");
    expect(body.score).toBe(1);
    expect(body.total).toBe(2);
    expect(body.missed[0]?.misconception).toBe("rise-run-flipped");
    expect(body.missed[0]?.studentAnswer).toBe("1/2");
    expect(body.mastery["slope-points"]).toBe("not-yet");
    expect(body.timeSpentSec).toBe(40);

    const offline: typeof fetch = async () => {
      throw new Error("offline");
    };
    const kept = await flushQueue(queued, endpoint, offline);
    expect(kept).toEqual(queued);
    const recovered = await flushQueue(kept, endpoint);
    expect(recovered).toEqual([]);
    expect(received).toHaveLength(2);
  });
});
