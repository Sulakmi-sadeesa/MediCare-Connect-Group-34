const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const staffScript = readFileSync(
  path.join(__dirname, "..", "src", "Admin", "js", "admin-staff.js"),
  "utf8"
);

function createElement(id = "") {
  const classes = new Set();
  return {
    id,
    children: [],
    dataset: {},
    events: {},
    value: ["roleFilter", "departmentFilter", "statusFilter"].includes(id)
      ? "all"
      : "",
    textContent: "",
    set innerHTML(value) {
      this._innerHTML = value;
      if (value === "") this.children = [];
    },
    get innerHTML() {
      return this._innerHTML || "";
    },
    classList: {
      add(name) { classes.add(name); }
    },
    addEventListener(name, handler) {
      this.events[name] = handler;
    },
    appendChild(child) {
      this.children.push(child);
    },
    setAttribute(name, value) {
      this[name] = value;
    }
  };
}

test("admin staff directory loads real staff records from the admin API", async () => {
  const elements = new Map();
  const documentEvents = {};
  const location = {};
  const document = {
    addEventListener(name, handler) {
      documentEvents[name] = handler;
    },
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
    window: {
      location,
      AdminAPI: {
        async getStaff() {
          return [{
            id: 8,
            staffId: "STF-00008",
            fullName: "Staff Example",
            email: "staff@example.test",
            phone: "0771234567",
            role: "XRAY",
            department: "Radiology",
            active: true
          }];
        }
      }
    },
    String,
    Math
  };
  vm.runInNewContext(staffScript, context);
  documentEvents.DOMContentLoaded();
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(elements.get("totalStaffCount").textContent, "1");
  assert.equal(elements.get("activeStaffCount").textContent, "1");
  assert.equal(elements.get("doctorStaffCount").textContent, "0");
  assert.match(elements.get("staffTableBody").children[0].innerHTML, /STF-00008/);
  assert.match(elements.get("staffTableBody").children[0].innerHTML, /X-ray Technician/);
  assert.match(elements.get("staffTableBody").children[0].innerHTML, /Edit/);
  elements.get("staffTableBody").events.click({
    target: {
      closest() {
        return { dataset: { staffId: "8" } };
      }
    }
  });
  assert.equal(location.href, "staff_profile.html?id=8");
});
