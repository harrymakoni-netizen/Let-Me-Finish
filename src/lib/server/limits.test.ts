import { describe, expect, it } from "vitest";
import { isCrossSite, readJson } from "./limits";

const post = (body: BodyInit, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api", { method: "POST", body, headers });

describe("readJson", () => {
  it("reads a small JSON body", async () => {
    expect(await readJson(post('{"a":"é"}'), 100)).toEqual({ ok: true, value: { a: "é" } });
  });
  it("refuses invalid JSON", async () => {
    expect(await readJson(post("nope"), 100)).toEqual({ ok: false, reason: "invalid" });
  });
  it("stops reading an oversized body that does not declare its length", async () => {
    let sent = 0;
    const endless = new ReadableStream<Uint8Array>({
      pull(c) {
        sent += 1;
        c.enqueue(new Uint8Array(1000).fill(32));
      },
    });
    const request = new Request("http://localhost/api", { method: "POST", body: endless, duplex: "half" } as RequestInit);
    expect(await readJson(request, 5000)).toEqual({ ok: false, reason: "too_large" });
    expect(sent).toBeLessThan(20);
  });
});

describe("isCrossSite", () => {
  it("allows our own pages and non-browser clients, refuses other sites", () => {
    expect(isCrossSite(new Headers({ "sec-fetch-site": "same-origin" }))).toBe(false);
    expect(isCrossSite(new Headers())).toBe(false);
    expect(isCrossSite(new Headers({ "sec-fetch-site": "cross-site" }))).toBe(true);
    expect(isCrossSite(new Headers({ "sec-fetch-site": "same-site" }))).toBe(true);
  });
});
