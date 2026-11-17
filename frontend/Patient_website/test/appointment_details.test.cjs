const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = readFileSync(
  path.join(__dirname, "..", "src", "js", "appointment_details.js"),
  "utf8"
);

function createHarness(overrides = {}) {
  const elements = new Map();
  const documentEvents = {};
  const apiCalls = [];
  const appointment = {
    id: 42,
    patientId: 7,
    doctorId: 9,
    doctorName: "Dr. Example",
    appointmentTime: "2099-05-22T13:00:00",
    service: "Consultation",
    channelNumber: 3,
    status: "BOOKED",
    notes: "Follow-up"
  };

  function getElement(id) {
    if (elements.has(id)) return elements.get(id);
    const listeners = {};
    const classes = new Set();
    const element = {
      id,
      value: "",
      textContent: "",
      hidden: false,
      disabled: false,
      children: [],
      attributes: {},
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
      setAttribute(name, value) {
        this.attributes[name] = value;
      },
      replaceChildren(...children) {
        this.children = children;
      },
      appendChild(child) {
        this.children.push(child);
      },
      focus() {},
      querySelector() {
        return getElement("rescheduleSubmit");
      }
    };
    Object.defineProperty(element, "options", {
      get() { return this.children; }
    });
    elements.set(id, element);
    return element;
  }

  const window = {
    location: { search: "" },
    setTimeout() { return 1; },
    clearTimeout() {},
    AppointmentAPI: {
      async getMyAppointments() {
        apiCalls.push({ method: "GET" });
        if (overrides.getMyAppointments) {
          return overrides.getMyAppointments();
        }
        return [{ ...appointment }];
      },
      async cancelAppointment(id) {
        apiCalls.push({ method: "CANCEL", id });
        if (overrides.cancelAppointment) {
          return overrides.cancelAppointment(id);
        }
      },
      async rescheduleAppointment(id, time) {
        apiCalls.push({ method: "RESCHEDULE", id, time });
        if (overrides.rescheduleAppointment) {
          return overrides.rescheduleAppointment(id, time);
        }
      }
    }
  };

  const document = {
    getElementById: getElement,
    createElement() {
      return {
        value: "",
        textContent: ""
      };
    },
    addEventListener(name, handler) {
      documentEvents[name] = handler;
    }
  };

  vm.runInNewContext(script, {
    window,
    document,
    URLSearchParams,
    Date,
    String,
    Array,
    console
  });

  return {
    apiCalls,
    element: getElement,
    async start() {
      documentEvents.DOMContentLoaded();
      await new Promise(resolve => setImmediate(resolve));
    }
  };
}

test("appointment history renders patient API records and supports cancellation", async () => {
  const harness = createHarness();
  await harness.start();

  assert.equal(harness.element("doctorName").textContent, "Dr. Example");
  assert.equal(harness.element("appointmentId").textContent, "42");
  assert.equal(harness.element("appointmentNotes").textContent, "Follow-up");
  assert.equal(harness.element("cancelBtn").hidden, false);

  await harness.element("cancelBtn").events.click();
  await harness.element("confirmCancel").events.click();

  assert.deepEqual(
    harness.apiCalls.find(call => call.method === "CANCEL"),
    { method: "CANCEL", id: 42 }
  );
  assert.equal(harness.element("appointmentStatus").textContent, "Cancelled");
  assert.equal(harness.element("cancelBtn").hidden, true);
});

test("rescheduling submits the selected future date and time", async () => {
  const harness = createHarness();
  await harness.start();

  harness.element("rescheduleBtn").events.click();
  harness.element("rescheduleDate").value = "2099-05-23";
  harness.element("rescheduleTime").value = "14:30";
  await harness.element("rescheduleForm").events.submit({
    preventDefault() {}
  });

  assert.deepEqual(
    harness.apiCalls.find(call => call.method === "RESCHEDULE"),
    { method: "RESCHEDULE", id: 42, time: "2099-05-23T14:30:00" }
  );
  assert.equal(
    harness.element("appointmentTime").textContent,
    new Date("2099-05-23T14:30:00").toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit"
    })
  );
});

test("appointment history displays API failures instead of fabricated records", async () => {
  const harness = createHarness({
    getMyAppointments() {
      throw new Error("Appointment service unavailable");
    }
  });
  await harness.start();

  assert.equal(
    harness.element("appointmentPageStatus").textContent,
    "Appointment service unavailable"
  );
  assert.equal(harness.element("appointmentContent").hidden, true);
  assert.equal(harness.element("appointmentSelect").disabled, true);
});
