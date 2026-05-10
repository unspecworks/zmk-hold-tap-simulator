import { describe, expect, it } from "vitest";
import { CaptureQueue } from "@/core/eventQueue";
import type { CapturedEvent } from "@/core/types";

const ev = (position: number, kind: "key_down" | "key_up" = "key_down"): CapturedEvent => ({
  tag: "pos",
  ev: { kind, position, t: 0 },
});

describe("CaptureQueue", () => {
  it("starts empty", () => {
    const q = new CaptureQueue();
    expect(q.size()).toBe(0);
    expect(q.isFull()).toBe(false);
  });

  it("push adds events and size grows", () => {
    const q = new CaptureQueue();
    expect(q.push(ev(1))).toBe(true);
    expect(q.push(ev(2))).toBe(true);
    expect(q.size()).toBe(2);
  });

  it("drain emits events in FIFO order and empties the queue", () => {
    const q = new CaptureQueue();
    q.push(ev(1, "key_down"));
    q.push(ev(2, "key_up"));
    q.push(ev(3, "key_down"));
    const out: number[] = [];
    q.drain((e) => {
      if (e.tag === "pos") out.push(e.ev.position);
    });
    expect(out).toEqual([1, 2, 3]);
    expect(q.size()).toBe(0);
  });

  it("returns false on overflow at capacity 40", () => {
    const q = new CaptureQueue();
    for (let i = 0; i < 40; i++) {
      expect(q.push(ev(i))).toBe(true);
    }
    expect(q.isFull()).toBe(true);
    expect(q.push(ev(99))).toBe(false);
    expect(q.size()).toBe(40);
  });

  it("can push again after drain", () => {
    const q = new CaptureQueue();
    for (let i = 0; i < 40; i++) q.push(ev(i));
    q.drain(() => {});
    expect(q.size()).toBe(0);
    expect(q.push(ev(0))).toBe(true);
  });
});
