const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = readFileSync(
  path.join(__dirname, "..", "src", "Reception", "js", "appointment.js"),
  "utf8"
);

function createElement(id = "") {
  const classes = new Set();
  return {
    id,
    children: [],
    events: {},
    dataset: {},
    value: "",
    textContent: "",
    className: "",
    hidden: false,
    classList: {
      add(name) { classes.add(name); },
      remove(name) { classes.delete(name); },
      toggle(name, force) {
        if (force) classes.add(name);
        else classes.delete(name);
      }
    },
    addEventListener(name, handler) {
      this.events[name] = handler;
    },
    appendChild(child) {
      this.children.push(child);
      if (!this.value && child.value) this.value = child.value;
    },
    append(...children) {
      this.children.push(...children);
    },
    replaceChildren(...children) {
      this.children = children;
      this.value = children.length ? children[0].value || "" : "";
    },
    scrollIntoView() {}
  };
}

test("appointment management lists API records and updates cancellation through the API", async () => {
  const elements = new Map();
  const calls = [];
  let appointments = [{
    id: 99,
    patientId: 42,
    patientCode: "PID-0042",
    patientName: "Patient Example",
    patientPhone: "0771234567",
    doctorId: 8,
    doctorName: "Dr. Example",
    doctorSpecialty: "Cardiology",
    doctorRoom: "Room 04",
    appointmentTime: "2030-04-03T10:00:00",
    service: "Consultation",
    channelNumber: 3,
    status: "BOOKED",
    notes: null
  }];
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, createElement(id));
      return elements.get(id);
    },
    createElement(tag) {
      return createElement(tag);
    },
    createTextNode(text) {
      return { textContent: text };
    },
    querySelectorAll() {
      return [];
    },
    querySelector() {
      return createElement("bottom-grid");
    },
    addEventListener() {}
  };
  const context = {
    document,
    window: {
      confirm: () => true,
      setTimeout: () => 1,
      clearTimeout() {}
    },
    sessionStorage: { getItem: () => "reception-token" },
    fetch: async (url, options = {}) => {
      calls.push({ url, options });
      if (options.method === "PATCH") {
        const request = JSON.parse(options.body);
        appointments = appointments.map(item =>
          item.id === 99 ? { ...item, status: request.status } : item
        );
        return {
          ok: true,
          status: 200,
          async text() {
            return JSON.stringify({
              id: 99,
              status: request.status,
              message: "Appointment status updated"
            });
          }
        };
      }
      return {
        ok: true,
        status: 200,
        async text() {
          return JSON.stringify(appointments);
        }
      };
    },
    Intl,
    Date,
    JSON,
    String
  };

  vm.runInNewContext(script, context);
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(calls[0].url, "http://localhost:8080/api/reception/appointments");
  assert.equal(elements.get("totalBookings").textContent, "1");
  assert.equal(elements.get("appointmentTable").children.length, 1);
  assert.match(elements.get("appointmentTable").children[0].children[0]
    .children[0].textContent, /Patient Example/);

  const row = elements.get("appointmentTable").children[0];
  const cancelButton = row.children[5].children.find(child =>
    child.dataset && child.dataset.action === "cancel"
  );
  elements.get("appointmentTable").events.click({
    target: {
      closest() {
        return cancelButton;
      }
    }
  });
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));

  const updateCall = calls.find(call => call.options.method === "PATCH");
  assert.equal(
    updateCall.url,
    "http://localhost:8080/api/reception/appointments/99/status"
  );
  assert.equal(updateCall.options.headers.Authorization, "Bearer reception-token");
  assert.equal(JSON.parse(updateCall.options.body).status, "CANCELLED");
  assert.equal(elements.get("cancelledBookings").textContent, "1");
});
