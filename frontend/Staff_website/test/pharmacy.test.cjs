const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const pharmacyApiScript = readFileSync(
  path.join(__dirname, "..", "src", "Pharmacy", "js", "pharmacy-api.js"),
  "utf8"
);
const dispenseScript = readFileSync(
  path.join(
    __dirname,
    "..",
    "src",
    "Pharmacy",
    "js",
    "dispense_prescription.js"
  ),
  "utf8"
);

test("pharmacy API sends the staff token and uses the verification endpoint", async () => {
  const calls = [];
  const context = {
    window: {},
    sessionStorage: {
      getItem(key) {
        return key === "medicare_token" ? "staff-token" : null;
      }
    },
    Headers,
    fetch: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 200,
        async text() {
          return JSON.stringify({
            prescriptionId: 12,
            verifiedBy: "Pharmacist Example"
          });
        }
      };
    }
  };
  vm.runInNewContext(pharmacyApiScript, context);

  const result = await context.window.PharmacyAPI.verifyPrescription(12);

  assert.equal(result.prescriptionId, 12);
  assert.equal(
    calls[0].url,
    "http://localhost:8080/api/pharmacy/prescriptions/12/verify"
  );
  assert.equal(calls[0].options.method, "POST");
  assert.equal(
    calls[0].options.headers.get("Authorization"),
    "Bearer staff-token"
  );
});

test("pharmacy API surfaces backend verification failures", async () => {
  const context = {
    window: {},
    sessionStorage: {
      getItem() { return "staff-token"; }
    },
    Headers,
    fetch: async () => ({
      ok: false,
      status: 409,
      async text() {
        return JSON.stringify({ detail: "Prescription must be verified." });
      }
    })
  };
  vm.runInNewContext(pharmacyApiScript, context);

  await assert.rejects(
    context.window.PharmacyAPI.dispensePrescription(8),
    /Prescription must be verified/
  );
});

test("pharmacy API creates medicines and receives stock through the backend", async () => {
  const calls = [];
  const context = {
    window: {},
    sessionStorage: {
      getItem() { return "staff-token"; }
    },
    Headers,
    fetch: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 200,
        async text() {
          return JSON.stringify({ id: 7, name: "Medicine A" });
        }
      };
    }
  };
  vm.runInNewContext(pharmacyApiScript, context);

  await context.window.PharmacyAPI.addMedicine({
    name: "Medicine A",
    stockQuantity: 12,
    reorderLevel: 3
  });
  await context.window.PharmacyAPI.updateStock(7, 5);

  assert.equal(
    calls[0].url,
    "http://localhost:8080/api/pharmacy/medicines"
  );
  assert.equal(calls[0].options.method, "POST");
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    name: "Medicine A",
    stockQuantity: 12,
    reorderLevel: 3
  });
  assert.equal(
    calls[1].url,
    "http://localhost:8080/api/pharmacy/medicines/7/stock"
  );
  assert.equal(calls[1].options.method, "PATCH");
  assert.deepEqual(JSON.parse(calls[1].options.body), { change: 5 });
});

function createDispensingHarness() {
  const elements = new Map();
  const documentEvents = {};
  const apiCalls = [];
  const prescription = {
    id: 12,
    patientName: "Patient Example",
    patientCode: "MC-1200",
    patientAllergies: "Penicillin",
    doctorName: "Dr. Example",
    createdAt: "2026-04-04T10:00:00",
    verified: false,
    dispensed: false,
    medicines: [{
      medicineName: "Medicine A",
      dosage: "1 tablet",
      frequency: "Daily",
      durationDays: 5,
      quantity: 5,
      notes: "After breakfast"
    }]
  };

  function element(id) {
    if (elements.has(id)) return elements.get(id);
    const listeners = {};
    const classes = new Set();
    const value = {
      id,
      value: "",
      textContent: "",
      hidden: false,
      disabled: false,
      checked: false,
      children: [],
      events: listeners,
      classList: {
        add(name) { classes.add(name); },
        remove(name) { classes.delete(name); },
        toggle(name, force) {
          if (force) classes.add(name);
          else classes.delete(name);
        },
        contains(name) { return classes.has(name); }
      },
      addEventListener(name, handler) {
        listeners[name] = handler;
      },
      replaceChildren(...children) {
        this.children = children;
      },
      appendChild(child) {
        this.children.push(child);
      }
    };
    Object.defineProperty(value, "options", {
      get() { return this.children; }
    });
    elements.set(id, value);
    return value;
  }

  const window = {
    location: { search: "?id=12" },
    PharmacyAPI: {
      async getPrescriptions() {
        return [{ ...prescription, medicines: prescription.medicines }];
      },
      async getMedicines() {
        return [{
          id: 3,
          name: "Medicine A",
          stockQuantity: 9,
          reorderLevel: 2,
          active: true
        }];
      },
      async verifyPrescription(id) {
        apiCalls.push({ method: "VERIFY", id });
        return {
          prescriptionId: id,
          verifiedAt: "2026-04-04T10:15:00",
          verifiedBy: "Pharmacist Example"
        };
      },
      async dispensePrescription(id) {
        apiCalls.push({ method: "DISPENSE", id });
        return [{
          prescriptionId: id,
          medicineName: "Medicine A",
          quantity: 5,
          dispensedAt: "2026-04-04T10:20:00"
        }];
      }
    }
  };
  const document = {
    getElementById: element,
    createElement() {
      return {
        children: [],
        classList: {
          add() {}
        },
        appendChild(child) {
          this.children.push(child);
        }
      };
    },
    querySelector() {
      return element("allergyCheckText");
    },
    addEventListener(name, handler) {
      documentEvents[name] = handler;
    }
  };

  vm.runInNewContext(dispenseScript, {
    window,
    document,
    URLSearchParams,
    Date,
    Number,
    String,
    Array
  });

  return {
    apiCalls,
    element,
    async start() {
      documentEvents.DOMContentLoaded();
      await new Promise(resolve => setImmediate(resolve));
    }
  };
}

test("dispensing UI requires verification before recording inventory movement", async () => {
  const harness = createDispensingHarness();
  await harness.start();

  assert.equal(harness.element("patientName").textContent, "Patient Example");
  assert.equal(harness.element("medicineLines").textContent, "1");
  assert.equal(harness.element("confirmBtn").disabled, true);

  for (const id of ["checkIdentity", "checkAllergy", "checkMedicine"]) {
    const checkbox = harness.element(id);
    checkbox.checked = true;
    checkbox.events.change();
  }

  assert.equal(harness.element("verifyBtn").disabled, false);
  await harness.element("verifyBtn").events.click();
  assert.equal(harness.element("confirmBtn").disabled, false);

  await harness.element("confirmBtn").events.click();

  assert.deepEqual(harness.apiCalls, [
    { method: "VERIFY", id: 12 },
    { method: "DISPENSE", id: 12 }
  ]);
  assert.equal(harness.element("confirmBtn").disabled, true);
  assert.match(
    harness.element("dispenseStatus").textContent,
    /Dispensing recorded/
  );
});
