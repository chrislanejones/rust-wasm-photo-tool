// A fake recognizer for the voice suites added in Phase II, and the Voice Lab
// (dev/playground): it behaves like Chrome's in continuous mode and records
// what it was asked to do, so a test can prove what was NEVER constructed.
import { act } from "@testing-library/react";
import type { RecognitionLike, RecognitionResultEvent } from "./speech";

type Result = { transcript: string }[] & { isFinal: boolean };

export interface FakeLog {
  created: FakeRecognition[];
  /** Answers for the on-device statics, per test. */
  availability: string;
  installResult: boolean | "throw";
  availableCalls: number;
  installCalls: number;
}

export const fake: FakeLog = {
  created: [],
  availability: "available",
  installResult: true,
  availableCalls: 0,
  installCalls: 0,
};

export function resetFake(): void {
  fake.created.length = 0;
  fake.availability = "available";
  fake.installResult = true;
  fake.availableCalls = 0;
  fake.installCalls = 0;
}

export const lastFake = () => fake.created[fake.created.length - 1]!;

export class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  processLocally?: boolean;
  /** What `processLocally` was at the moment of start(). */
  startedLocal: boolean | undefined;
  started = false;
  stopped = false;
  aborted = false;
  results: Result[] = [];
  onstart = null;
  onaudiostart: ((e: Event) => void) | null = null;
  onresult: ((e: RecognitionResultEvent) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: ((e: Event) => void) | null = null;
  constructor() {
    fake.created.push(this);
  }
  start() {
    this.started = true;
    this.startedLocal = this.processLocally === true;
  }
  stop() {
    this.stopped = true;
    this.onend?.(new Event("end"));
  }
  abort() {
    this.aborted = true;
    this.onend?.(new Event("end"));
  }
  /** Words in progress. */
  hear(text: string) {
    this.results = [Object.assign([{ transcript: text }], { isFinal: false })];
    act(() => this.onresult?.({ resultIndex: 0, results: this.results }));
  }
  /** One finished phrase, with the recognizer's other guesses. */
  say(text: string, alts: string[] = []) {
    this.results = [Object.assign([{ transcript: text }, ...alts.map((transcript) => ({ transcript }))], { isFinal: true })];
    act(() => this.onresult?.({ resultIndex: 0, results: this.results }));
  }
  end() {
    act(() => this.onend?.(new Event("end")));
  }
  fail(error: string) {
    act(() => this.onerror?.({ error }));
    this.end();
  }
}

/** The same recognizer in a browser that has the on-device statics. */
export class FakeLocalRecognition extends FakeRecognition {
  static available(): Promise<string> {
    fake.availableCalls++;
    return Promise.resolve(fake.availability);
  }
  static install(): Promise<boolean> {
    fake.installCalls++;
    if (fake.installResult === "throw") return Promise.reject(new Error("install failed"));
    return Promise.resolve(fake.installResult);
  }
}
