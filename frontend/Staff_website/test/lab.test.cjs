const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const labScript = readFileSync(
  path.join(__dirname, "..", "src", "Lab", "js", "lab.js"),
  "utf8"
);
const labPage = readFileSync(
  path.join(__dirname, "..", "src", "Lab", "dashboard.html"),
  "utf8"
);

function createElement(id = "") {
  const classes = new Set();
  return {
    id,
    children: [],
    events: {},
    value: "",
    files: [],
    classList: {
      add(name) { classes.add(name); },
      remove(name) { classes.delete(name); },
      toggle(name, force) {
        if (force) classes.add(name);
        else classes.delete(name);
      },
      contains(name) { return classes.has(name); }
    },
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, handler) {
      this.events[name] = handler;
    },
    appendChild(child) {
      this.children.push(child);
    },
    replaceChildren(...children) {
      this.children = children;
    }
  };
}

test("diagnostic workspace includes accessible department sidebar controls", () => {
  assert.match(labPage, /<aside[^>]+id="diagnosticSidebar"/);
  assert.match(labPage, /aria-label="Department navigation"/);
  assert.match(labPage, /id="sidebarToggle"[^>]+aria-controls="diagnosticSidebar"/);
  assert.match(labPage, /id="sidebarOverlay"[^>]+hidden/);
  assert.match(labPage, /href="css\/lab\.css"/);
});

test("laboratory page loads role-scoped reports and opens report details", async () => {
  const elements = new Map();
  const documentEvents = {};
  const calls = [];
  const request = {
    id: 14,
    patientId: 25,
    patientCode: "MC-0025",
    patientName: "Patient Example",
    testName: "Complete blood count",
    clinicalNotes: "Routine follow-up.",
    resultSummary: null,
    department: "LAB",
    status: "REQUESTED",
    requestedAt: "2026-03-20T08:30:00",
    completedAt: null,
    resultReportId: 21,
    hasFile: false
  };
  const document = {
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
  const context = {
    document,
    window: { location: {} },
    sessionStorage: { getItem: () => "lab-token" },
    Headers,
    FormData,
    URLSearchParams,
    fetch: async (url, options) => {
      calls.push({ url, options });
      if (options.method === "PATCH") {
        request.status = "COMPLETED";
        request.resultSummary = JSON.parse(options.body).resultSummary;
        request.completedAt = "2026-03-20T09:00:00";
      }
      const body = url.endsWith("/14")
        ? request
        : url.includes("/department/test-requests?")
          ? [request]
          : options.method === "PATCH"
            ? request
          : null;
      return {
        ok: true,
        status: 200,
        async text() {
          return body == null ? "" : JSON.stringify(body);
        }
      };
    },
    Date,
    String,
    Array
  };
  vm.runInNewContext(labScript, context);
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(elements.get("requestTotal").textContent, "1");
  assert.equal(elements.get("requestedTotal").textContent, "1");
  assert.equal(elements.get("reportRows").children.length, 1);
  elements.get("sidebarToggle").events.click();
  assert.equal(elements.get("diagnosticSidebar").classList.contains("open"), true);
  assert.equal(elements.get("sidebarOverlay").hidden, false);
  assert.equal(
    elements.get("sidebarToggle").attributes["aria-expanded"],
    "true"
  );
  elements.get("sidebarOverlay").events.click();
  assert.equal(elements.get("diagnosticSidebar").classList.contains("open"), false);
  assert.equal(elements.get("sidebarOverlay").hidden, true);
  assert.match(
    calls[0].url,
    /\/api\/department\/test-requests\?department=LAB$/
  );
  assert.equal(
    calls[0].options.headers.get("Authorization"),
    "Bearer lab-token"
  );

  const openButton =
    elements.get("reportRows").children[0].children[4].children[0];
  await openButton.events.click();

  assert.equal(elements.get("reportDetails").hidden, false);
  assert.equal(elements.get("patientCode").textContent, "MC-0025");
  assert.equal(
    elements.get("clinicalNotes").textContent,
    "Routine follow-up."
  );
  elements.get("resultSummary").value = "No significant findings.";
  elements.get("resultSummary").events.input();
  assert.equal(elements.get("completeButton").disabled, false);

  await elements.get("completeButton").events.click();

  assert.equal(elements.get("reportStatus").textContent, "COMPLETED");
  assert.ok(calls.some(call =>
    call.url.endsWith("/department/test-requests/14/complete") &&
    call.options.method === "PATCH"
  ));
});

test("diagnostic workspace loads only the assigned department queue", async () => {
  const elements = new Map();
  const calls = [];
  const document = {
    title: "",
    addEventListener() {},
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
    window: { location: { search: "?department=XRAY" } },
    sessionStorage: { getItem: () => "xray-token" },
    Headers,
    FormData,
    URLSearchParams,
    fetch: async url => {
      calls.push(url);
      return {
        ok: true,
        status: 200,
        async text() {
          return JSON.stringify([{
            id: 8,
            patientCode: "MC-0008",
            patientName: "Patient Example",
            testName: "Chest X-ray",
            department: "XRAY",
            status: "REQUESTED"
          }]);
        }
      };
    },
    Date,
    String,
    Array
  };
  vm.runInNewContext(labScript, context);
  await new Promise(resolve => setImmediate(resolve));

  assert.match(calls[0], /test-requests\?department=XRAY$/);
  assert.equal(elements.get("departmentLabel").textContent, "X-RAY");
  assert.equal(elements.get("departmentHeading").textContent, "X-ray investigations");
  assert.equal(elements.get("reportRows").children.length, 1);
});
