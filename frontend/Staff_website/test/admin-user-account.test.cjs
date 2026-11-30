const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const accountsScript = readFileSync(
  path.join(__dirname, "..", "src", "Admin", "js", "admin-user_account.js"),
  "utf8"
);

function createElement(id = "") {
  const classes = new Set();
  return {
    id,
    children: [],
    dataset: {},
    events: {},
    value: ["roleFilter", "statusFilter"].includes(id) ? "all" : "",
    textContent: "",
    className: "",
    disabled: false,
    classList: {
      add(name) { classes.add(name); }
    },
    addEventListener(name, handler) {
      this.events[name] = handler;
    },
    append(...children) {
      this.children.push(...children);
    },
    appendChild(child) {
      this.children.push(child);
    },
    replaceChildren(...children) {
      this.children = children;
    },
    setAttribute(name, value) {
      this[name] = value;
    }
  };
}

test("user accounts screen renders backend account state and opens profile editing", async () => {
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
            fullName: "Staff Example",
            email: "staff@example.test",
            staffId: "STF-00008",
            role: "XRAY",
            department: "Radiology",
            active: false
          }];
        }
      }
    },
    String,
    Math,
    encodeURIComponent
  };

  vm.runInNewContext(accountsScript, context);
  documentEvents.DOMContentLoaded();
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(elements.get("staffCount").textContent, "1");
  assert.equal(elements.get("inactiveCount").textContent, "1");
  const row = elements.get("accountsTableBody").children[0];
  assert.equal(row.children[1].textContent, "X-ray staff");
  assert.equal(row.children[4].children[0].textContent, "Inactive");
  row.children[5].children[0].events.click();
  assert.equal(location.href, "staff_profile.html?id=8");
});
