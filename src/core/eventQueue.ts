import type { CapturedEvent } from "./types";

const CAPACITY = 40; // ZMK_BHV_HOLD_TAP_MAX_CAPTURED_EVENTS

export class CaptureQueue {
  private items: CapturedEvent[] = [];

  push(ev: CapturedEvent): boolean {
    if (this.items.length >= CAPACITY) return false;
    this.items.push(ev);
    return true;
  }

  drain(handler: (ev: CapturedEvent) => void): void {
    const drained = this.items;
    this.items = [];
    for (const ev of drained) handler(ev);
  }

  size(): number {
    return this.items.length;
  }

  isFull(): boolean {
    return this.items.length >= CAPACITY;
  }

  // For UI preview only: returns a shallow copy.
  snapshot(): CapturedEvent[] {
    return this.items.slice();
  }
}
