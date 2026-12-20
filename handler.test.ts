import { test } from "node:test";
import assert from "node:assert/strict";
import { handler } from "./lambda/index.mjs";

const BROKEN =
  "<!--<pubDate>file element=rss.pubDate</pubDate>-->";
const FIXED = "<pubDate>2000-01-01T01:00:00Z</pubDate>";

function mockFetch(body: string, init: ResponseInit = {}) {
  const original = globalThis.fetch;
  const calls: string[] = [];
  globalThis.fetch = async (input: RequestInfo | URL) => {
    calls.push(String(input));
    return new Response(body, init);
  };
  return {
    calls,
    restore: () => {
      globalThis.fetch = original;
    },
  };
}

void test("handler replaces broken pubDate elements", async () => {
  const rss = `<rss><channel><item>${BROKEN}</item><item>${BROKEN}</item></channel></rss>`;
  const mock = mockFetch(rss);
  try {
    const result = await handler({
      queryStringParameters: { rssUrl: "https://example.com/feed.xml" },
    });
    assert.equal(result.statusCode, 200);
    assert.equal(
      result.headers["Content-Type"],
      "application/rss+xml; charset=utf-8",
    );
    assert.equal(result.body, rss.replaceAll(BROKEN, FIXED));
    assert.deepEqual(mock.calls, ["https://example.com/feed.xml"]);
  } finally {
    mock.restore();
  }
});

void test("handler passes valid RSS through unchanged", async () => {
  const rss =
    "<rss><channel><item><pubDate>Wed, 01 Jan 2025 00:00:00 GMT</pubDate></item></channel></rss>";
  const mock = mockFetch(rss);
  try {
    const result = await handler({
      queryStringParameters: { rssUrl: "https://example.com/feed.xml" },
    });
    assert.equal(result.statusCode, 200);
    assert.equal(result.body, rss);
  } finally {
    mock.restore();
  }
});

void test("handler passes upstream errors through", async () => {
  const mock = mockFetch("not found", { status: 404 });
  try {
    const result = await handler({
      queryStringParameters: { rssUrl: "https://example.com/missing.xml" },
    });
    assert.equal(result.statusCode, 404);
  } finally {
    mock.restore();
  }
});
