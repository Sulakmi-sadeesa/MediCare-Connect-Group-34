const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const scannerScript = readFileSync(
  path.join(__dirname, "..", "src", "Reception", "js", "qr.js"),
  "utf8"
);
const patientToken = "11111111-1111-4111-8111-111111111111";

function createElement(id = "") {
  const classes = new Set();
  return {
    id,
    textContent: "",
    value: "",
    hidden: false,
    checked: false,
    disabled: false,
    style: {},
    children: [],
    classList: {
      add(name) { classes.add(name); },
      remove(name) { classes.delete(name); },
      contains(name) { return classes.has(name); }
    },
    setAttribute() {},
    addEventListener() {},
    appendChild(child) { this.children.push(child); },
    replaceChildren(...children) { this.children = children; },
    pause() {},
    getVideoTracks() { return []; }
  };
}

function createScannerContext(fetch) {
  const elements = new Map();
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, createElement(id));
      return elements.get(id);
    },
    createElement(tag) {
      return createElement(tag);
    }
  };
  const context = {
    document,
    window: { location: {} },
    sessionStorage: { getItem: () => "reception-token" },
    Headers,
    fetch,
    encodeURIComponent,
    String,
    Array,
    console
  };
  vm.runInNewContext(scannerScript, context);
  return { context, elements };
}

test("QR scan verifies the backend token and records reception check-in", async () => {
  const calls = [];
  const { context, elements } = createScannerContext(
    async (url, options) => {
      calls.push({ url, options });
      const body = url.endsWith("/verify")
        ? {
            valid: true,
            patientId: 4,
            patientCode: "MC-0004",
            patientName: "Patient Example"
          }
        : { id: 8, status: "CHECKED_IN" };
      return {
        ok: true,
        status: 200,
        async text() { return JSON.stringify(body); }
      };
    }
  );

  await context.handleQRResult(patientToken);
  assert.equal(elements.get("patientResult").hidden, false);
  assert.equal(elements.get("patientName").textContent, "Patient Example");
  assert.equal(elements.get("patientID").textContent, "Patient ID: MC-0004");
  assert.equal(elements.get("checkInButton").disabled, true);
  assert.match(calls[0].url, /\/api\/staff\/qr\/verify$/);
  assert.equal(
    calls[0].options.headers.get("Authorization"),
    "Bearer reception-token"
  );

  elements.get("identityCheck").checked = true;
  context.confirmIdentity();
  assert.equal(elements.get("checkInButton").disabled, false);
  await context.checkIn();

  assert.match(calls[1].url, /\/api\/staff\/journey\/check-in$/);
  assert.deepEqual(
    JSON.parse(calls[1].options.body),
    { qrToken: patientToken, department: "RECEPTION" }
  );
  assert.equal(
    elements.get("matchStatus").textContent,
    "Identity confirmed • reception check-in recorded"
  );
});

test("scanner rejects a demo patient ID instead of inventing a record", async () => {
  let fetchCalls = 0;
  const { context, elements } = createScannerContext(async () => {
    fetchCalls += 1;
    throw new Error("Unexpected request");
  });

  await context.handleQRResult("MH-PT-0001");

  assert.equal(fetchCalls, 0);
  assert.equal(elements.get("patientResult").hidden, true);
  assert.match(
    elements.get("scannerStatus").textContent,
    /not a MediCare Connect patient pass/
  );
});

test("manual patient lookup uses the authenticated reception search API", async () => {
  const calls = [];
  const { context, elements } = createScannerContext(async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      status: 200,
      async text() {
        return JSON.stringify([{
          id: 12,
          patientId: "MC-0012",
          fullName: "Another Patient"
        }]);
      }
    };
  });

  elements.set("manualPatientId", createElement("manualPatientId"));
  elements.get("manualPatientId").value = "MC-0012";
  await context.manualLookup();

  assert.match(calls[0].url, /patients\/search\?query=MC-0012$/);
  assert.equal(elements.get("patientName").textContent, "Another Patient");
  assert.equal(elements.get("checkInButton").disabled, true);
  assert.match(
    elements.get("matchStatus").textContent,
    /not verified by QR/
  );
});
