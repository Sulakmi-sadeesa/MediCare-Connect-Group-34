const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const qrScript = readFileSync(
  path.join(__dirname, "..", "src", "js", "my_qr.js"),
  "utf8"
);

function createElement(id = "") {
  const classes = new Set();
  return {
    id,
    textContent: "",
    innerHTML: "",
    attributes: {},
    classList: {
      add(name) { classes.add(name); },
      remove(name) { classes.delete(name); },
      contains(name) { return classes.has(name); }
    },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener() {},
    querySelector() { return null; }
  };
}

function setup(fetch) {
  const elements = new Map();
  const documentEvents = {};
  const document = {
    body: {
      classList: {
        add() {},
        remove() {}
      },
      style: {}
    },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, createElement(id));
      return elements.get(id);
    },
    addEventListener(name, handler) {
      documentEvents[name] = handler;
    },
    createElement(tag) {
      return createElement(tag);
    }
  };
  function QRCode(container, options) {
    container.generatedQr = options;
  }
  QRCode.CorrectLevel = { H: 2 };

  const context = {
    document,
    documentEvents,
    window: {
      innerWidth: 1200,
      addEventListener() {},
      print() {}
    },
    sessionStorage: {
      getItem: key => key === "medicare_token" ? "patient-token" : null,
      removeItem() {}
    },
    navigator: { clipboard: { writeText: async () => {} } },
    fetch,
    Headers,
    QRCode,
    alert() {},
    console
  };
  vm.runInNewContext(qrScript, context);
  return { context, elements, documentEvents };
}

test("patient QR page renders the authenticated API token and patient identity", async () => {
  const calls = [];
  const { elements, documentEvents } = setup(async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          qrToken: "11111111-1111-4111-8111-111111111111",
          patientId: "MC-0004",
          patientName: "Patient Example"
        };
      }
    };
  });

  documentEvents.DOMContentLoaded();
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(calls[0].url, "http://localhost:8080/api/qr/me");
  assert.equal(
    calls[0].options.headers.Authorization,
    "Bearer patient-token"
  );
  assert.equal(elements.get("patientId").textContent, "MC-0004");
  assert.equal(elements.get("patientName").textContent, "Patient Example");
  assert.equal(elements.get("qrAccountStatus").textContent, "Active");
  assert.equal(
    elements.get("qrcode").generatedQr.text,
    "11111111-1111-4111-8111-111111111111"
  );
  assert.equal(elements.get("qrcode").generatedQr.correctLevel, 2);
});
