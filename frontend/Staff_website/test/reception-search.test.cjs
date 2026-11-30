const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const searchScript = readFileSync(
  path.join(__dirname, "..", "src", "Reception", "js", "search.js"),
  "utf8"
);

function createElement(id = "") {
  const classes = new Set();
  return {
    id,
    children: [],
    events: {},
    value: "",
    textContent: "",
    className: "",
    classList: {
      toggle(name, force) {
        if (force) classes.add(name);
        else classes.delete(name);
      }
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
    }
  };
}

test("reception patient search uses the authenticated directory API", async () => {
  const elements = new Map();
  const calls = [];
  const location = {};
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, createElement(id));
      return elements.get(id);
    },
    createElement(tag) {
      return createElement(tag);
    }
  };
  const patient = {
    id: 8,
    patientId: "PID-0008",
    fullName: "Patient Example",
    email: "patient@example.test",
    phone: "0771234567",
    dateOfBirth: "1992-04-03",
    gender: "Female",
    bloodGroup: "O+"
  };
  const context = {
    document,
    window: { location },
    URL,
    URLSearchParams,
    sessionStorage: { getItem: () => "reception-token" },
    fetch: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 200,
        async text() { return JSON.stringify([patient]); }
      };
    },
    setTimeout,
    clearTimeout,
    encodeURIComponent,
    Math,
    String
  };

  vm.runInNewContext(searchScript, context);
  await new Promise(resolve => setImmediate(resolve));

  assert.match(calls[0].url, /\/api\/reception\/patients\/search\?query=$/);
  assert.equal(
    calls[0].options.headers.Authorization,
    "Bearer reception-token"
  );
  assert.equal(elements.get("resultCount").textContent, "1");
  const row = elements.get("patientTableBody").children[0];
  assert.equal(row.children[0].children[0].textContent, "Patient Example");
  assert.equal(row.children[3].textContent, "Female");
  row.children[5].children[0].events.click();
  assert.equal(location.href, "patient_record.html?id=8");
});
