const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = readFileSync(
  path.join(__dirname, "..", "src", "js", "medi-ai-api.js"),
  "utf8"
);

function createMediAI(fetchImpl, baseUrl) {
  const window = {};
  const document = {
    getElementById() {
      return { checked: true };
    }
  };
  if (baseUrl) window.MEDI_AI_API_BASE_URL = baseUrl;
  vm.runInNewContext(script, {
    window,
    document,
    fetch: fetchImpl,
    URL,
    JSON,
    String
  });
  return window.MediAI;
}

test("patient assistant sends only the question and selected language to AI", async () => {
  let request;
  const api = createMediAI(async (url, options) => {
    request = { url: String(url), options };
    return {
      ok: true,
      async json() { return { answer: "General information." }; }
    };
  }, "http://localhost:3000/");

  assert.equal(await api.ask("  How can I sleep better?  ", "si-LK"),
    "General information.");
  assert.equal(request.url, "http://localhost:3000/api/chat");
  assert.deepEqual(JSON.parse(request.options.body), {
    question: "How can I sleep better?",
    consent: true,
    language: "si-LK"
  });
  assert.equal("Authorization" in request.options.headers, false);
});

test("patient assistant rejects empty and oversized questions before sending", async () => {
  let called = false;
  const api = createMediAI(async () => {
    called = true;
  });
  await assert.rejects(api.ask("  "), /Please enter a question/);
  await assert.rejects(api.ask("x".repeat(2001)), /2000 characters/);
  assert.equal(called, false);
});

test("patient assistant shows configuration and provider errors", async () => {
  const api = createMediAI(async () => ({
    ok: false,
    status: 503,
    async json() {
      return { error: "Medi AI is not configured." };
    }
  }));
  await assert.rejects(api.ask("What is sleep hygiene?"),
    /Medi AI is not configured/);
});
