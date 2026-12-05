import { STUDENT_NAME } from "../config.ts";
import type { Mastery } from "./model.ts";

export interface MissedQuestion {
  prompt: string;
  studentAnswer: string;
  correctAnswer: string;
  misconception: string;
  skill: string;
}

export interface ResultRecord {
  timestamp: string;
  student: string;
  activityType: string;
  skills: string[];
  score: number;
  total: number;
  missed: MissedQuestion[];
  timeSpentSec: number;
  mastery: Record<string, Mastery>;
}

export function withStudent(record: ResultRecord): ResultRecord {
  return {
    ...record,
    student: STUDENT_NAME,
    missed: record.missed.map((miss) => ({
      ...miss,
      prompt: miss.prompt.slice(0, 1000),
      studentAnswer: miss.studentAnswer.slice(0, 500),
      correctAnswer: miss.correctAnswer.slice(0, 500),
    })),
  };
}

export function enqueueResult(queue: ResultRecord[], record: ResultRecord, endpoint: string): ResultRecord[] {
  if (!endpoint.trim()) return queue;
  return [...queue, withStudent(record)];
}

/**
 * POST each queued record as text/plain JSON with mode no-cors so a GitHub Pages
 * origin can reach a Google Apps Script web app. A thrown fetch means offline;
 * an opaque response still counts as sent.
 */
export async function flushQueue(queue: ResultRecord[], endpoint: string, fetchImpl: typeof fetch = fetch): Promise<ResultRecord[]> {
  const url = endpoint.trim();
  if (!url || queue.length === 0) return queue;
  const remaining: ResultRecord[] = [];
  for (let index = 0; index < queue.length; index += 1) {
    const record = queue[index];
    if (!record) continue;
    try {
      await fetchImpl(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify(record),
      });
    } catch {
      remaining.push(...queue.slice(index));
      break;
    }
  }
  return remaining;
}
