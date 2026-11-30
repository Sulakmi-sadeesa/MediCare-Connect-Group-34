const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = readFileSync(
  path.join(__dirname, "..", "src", "Reception", "js", "book_appointment.js"),
  "utf8"
);

function createElement(id = "") {
  const element = {
    id,
    children: [],
    events: {},
    dataset: {},
    value: "",
    textContent: "",
    className: "",
    disabled: false,
    hidden: false,
    checked: false,
    classList: {
      add() {},
      remove() {},
      toggle() {}
    },
    addEventListener(name, handler) {
      this.events[name] = handler;
    },
    appendChild(child) {
      this.children.push(child);
    },
    append(...children) {
      this.children.push(...children);
    },
    replaceChildren(...children) {
      this.children = children;
      this.value = "";
    },
    focus() {}
  };
  return element;
}

test("reception booking loads real doctors, selects a patient, and posts consented booking", async () => {
  const elements = new Map();
  const calls = [];
  const form = createElement("bookingForm");
  form.reportValidity = () => true;
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, createElement(id));
      return elements.get(id);
    },
    createElement(tag) {
      return createElement(tag);
    }
  };
  const doctors = [{
    id: 8,
    name: "Dr. Example",
    specialty: "Cardiology",
    department: "Cardiology",
    room: "04",
    schedule: "Monday-Friday",
    availableDays: "Monday, Tuesday",
    consultationFee: 2500
  }];
  const patient = {
    id: 42,
    patientId: "PID-0042",
    fullName: "Patient Example",
    email: "patient@example.test",
    phone: "0771234567"
  };
  const context = {
    document: {
      ...document,
      getElementById(id) {
        return id === "bookingForm"
          ? form
          : document.getElementById(id);
      }
    },
    window: { location: { search: "" } },
    sessionStorage: { getItem: () => "reception-token" },
    fetch: async (url, options = {}) => {
      calls.push({ url, options });
      let body = {};
      if (url.endsWith("/api/doctors")) body = doctors;
      else if (url.includes("/api/reception/patients/search")) body = [patient];
      else if (url.endsWith("/api/reception/appointments")) {
        body = {
          id: 99,
          channelNumber: 3,
          message: "Appointment booked successfully"
        };
      }
      return {
        ok: true,
        status: url.endsWith("/api/reception/appointments") ? 201 : 200,
        async text() {
          return JSON.stringify(body);
        }
      };
    },
    Intl,
    Date,
    Number,
    URLSearchParams,
    encodeURIComponent,
    String,
    JSON
  };
  context.document.getElementById = id => id === "bookingForm"
    ? form
    : document.getElementById(id);

  vm.runInNewContext(script, context);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls[0].url, "http://localhost:8080/api/doctors");
  context.document.getElementById("doctor").value = "8";

  const query = context.document.getElementById("patientQuery");
  query.value = "PID-0042";
  await context.document.getElementById("searchPatientBtn").events.click();
  await context.document.getElementById("patientResults")
    .children[0].events.click();

  const future = new Date(Date.now() + 86400000);
  future.setMinutes(future.getMinutes() - future.getTimezoneOffset());
  context.document.getElementById("appointmentTime").value =
    future.toISOString().slice(0, 16);
  context.document.getElementById("patientConsent").checked = true;
  await form.events.submit({ preventDefault() {} });

  const bookingCall = calls.find(call =>
    call.url.endsWith("/api/reception/appointments")
  );
  assert.ok(bookingCall);
  assert.equal(bookingCall.options.headers.Authorization, "Bearer reception-token");
  const payload = JSON.parse(bookingCall.options.body);
  assert.equal(payload.patientId, 42);
  assert.equal(payload.doctorId, 8);
  assert.equal(payload.patientConsent, true);
  assert.match(
    context.document.getElementById("bookingMessage").textContent,
    /Booking ID: 99/
  );
});
