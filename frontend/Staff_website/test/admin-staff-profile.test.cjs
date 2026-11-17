const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const profileScript = readFileSync(
  path.join(__dirname, "..", "src", "Admin", "js", "admin-staff-profile.js"),
  "utf8"
);

function createElement(id = "") {
  const classes = new Set();
  return {
    id,
    value: "",
    textContent: "",
    disabled: false,
    events: {},
    classList: {
      add(name) { classes.add(name); }
    },
    addEventListener(name, handler) {
      this.events[name] = handler;
    },
    reportValidity() {
      return true;
    }
  };
}

test("admin staff profile reads, updates, and toggles account status through API", async () => {
  const elements = new Map();
  const calls = [];
  const documentEvents = {};
  const document = {
    addEventListener(name, handler) {
      documentEvents[name] = handler;
    },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, createElement(id));
      return elements.get(id);
    }
  };
  const context = {
    document,
    window: {
      location: { search: "?id=8" },
      confirm: () => true
    },
    URLSearchParams,
    Number,
    Boolean,
    encodeURIComponent,
    AdminAPI: undefined,
    setImmediate,
    console
  };
  context.window.AdminAPI = {
    async request(url, options = {}) {
      calls.push({ url, options });
      if (options.method === "PUT") {
        return {
          id: 8,
          staffId: "STF-00008",
          fullName: JSON.parse(options.body).fullName,
          role: JSON.parse(options.body).role,
          active: true
        };
      }
      if (options.method === "PATCH") {
        return { active: false, message: "Staff account deactivated" };
      }
      return {
        id: 8,
        staffId: "STF-00008",
        fullName: "Staff Example",
        email: "staff@example.test",
        phone: "0771234567",
        role: "XRAY",
        department: "Radiology",
        designation: "Technician",
        active: true
      };
    }
  };

  vm.runInNewContext(profileScript, context);
  documentEvents.DOMContentLoaded();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements.get("fullName").value, "Staff Example");
  assert.equal(elements.get("role").value, "XRAY");
  assert.equal(elements.get("accountStatusButton").textContent, "Deactivate account");

  elements.get("fullName").value = "Updated Staff";
  await elements.get("staffProfileForm").events.submit({
    preventDefault() {}
  });
  assert.equal(calls[1].options.method, "PUT");
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    fullName: "Updated Staff",
    phone: "0771234567",
    department: "Radiology",
    designation: "Technician",
    role: "XRAY"
  });

  await elements.get("accountStatusButton").events.click();
  assert.equal(calls[2].options.method, "PATCH");
  assert.equal(elements.get("summaryStatus").textContent, "Inactive");
});
