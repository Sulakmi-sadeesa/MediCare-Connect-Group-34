const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const requestTestScript = readFileSync(
  path.join(__dirname, "..", "src", "Doctors", "js", "request_test.js"),
  "utf8"
);

function createElement(id) {
  const classes = new Set();
  return {
    id,
    value: "",
    textContent: "",
    hidden: false,
    disabled: false,
    events: {},
    classList: {
      toggle(name, force) {
        if (force) classes.add(name);
        else classes.delete(name);
      }
    },
    addEventListener(name, handler) {
      this.events[name] = handler;
    },
    reset() {
      for (const element of elements.values()) element.value = "";
    }
  };
}

const elements = new Map();

test("doctor verifies a patient and submits a diagnostic request", async () => {
  elements.clear();
  const calls = [];
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, createElement(id));
      return elements.get(id);
    }
  };
  const context = {
    document,
    window: { location: { search: "" } },
    sessionStorage: { getItem: () => "doctor-token" },
    Headers,
    URLSearchParams,
    Number,
    String,
    fetch: async (url, options) => {
      calls.push({ url, options });
      const body = options.method === "POST"
        ? {
          id: 44,
          department: "LAB",
          status: "REQUESTED"
        }
        : {
          id: 12,
          patientCode: "MC-0012",
          fullName: "Patient Example"
        };
      return {
        ok: true,
        status: options.method === "POST" ? 201 : 200,
        async text() { return JSON.stringify(body); }
      };
    }
  };
  vm.runInNewContext(requestTestScript, context);

  elements.get("patientCode").value = "MC-0012";
  await elements.get("patientLookupForm").events.submit({
    preventDefault() {}
  });
  assert.equal(elements.get("patientDatabaseId").value, 12);
  assert.equal(elements.get("patientSummary").hidden, false);
  assert.equal(elements.get("submitRequest").disabled, false);

  document.getElementById("testName").value = "Complete blood count";
  document.getElementById("department").value = "LAB";
  document.getElementById("clinicalNotes").value = "Routine follow-up";
  await elements.get("testRequestForm").events.submit({
    preventDefault() {}
  });

  assert.equal(
    calls[0].url,
    "http://localhost:8080/api/clinical/patients/lookup?patientCode=MC-0012"
  );
  assert.equal(
    calls[1].url,
    "http://localhost:8080/api/clinical/test-requests"
  );
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    patientId: 12,
    testName: "Complete blood count",
    department: "LAB",
    clinicalNotes: "Routine follow-up"
  });
  assert.match(elements.get("requestStatus").textContent, /Request #44 submitted/);
});
