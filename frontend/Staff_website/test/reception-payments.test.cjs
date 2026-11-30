const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = readFileSync(
  path.join(__dirname, "..", "src", "Reception", "js", "payments.js"),
  "utf8"
);

function createElement(id = "") {
  return {
    id,
    children: [],
    events: {},
    dataset: {},
    value: "",
    textContent: "",
    className: "",
    hidden: false,
    disabled: false,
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
      if (!this.value && child.value) this.value = child.value;
    },
    append(...children) {
      this.children.push(...children);
    },
    replaceChildren(...children) {
      this.children = children;
      this.value = children.length ? children[0].value || "" : "";
    },
    focus() {},
    reportValidity() {
      return true;
    }
  };
}

test("reception cashier creates and records payments through authenticated APIs", async () => {
  const elements = new Map();
  const calls = [];
  let payments = [];
  const patient = {
    id: 42,
    patientId: "PID-0042",
    fullName: "Patient Example",
    phone: "0771234567",
    email: "patient@example.test"
  };
  const appointment = {
    id: 11,
    patientId: 42,
    service: "Consultation",
    appointmentTime: "2030-04-03T10:00:00"
  };
  const document = {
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
      confirm: () => true,
      setTimeout: () => 1,
      clearTimeout() {}
    },
    sessionStorage: { getItem: () => "reception-token" },
    fetch: async (url, options = {}) => {
      calls.push({ url, options });
      if (url.endsWith("/api/reception/patients/search?query=PID-0042")) {
        return {
          ok: true,
          status: 200,
          async text() { return JSON.stringify([patient]); }
        };
      }
      if (url.endsWith("/api/reception/appointments")) {
        return {
          ok: true,
          status: 200,
          async text() { return JSON.stringify([appointment]); }
        };
      }
      if (url.endsWith("/api/reception/payments") && options.method === "POST") {
        const request = JSON.parse(options.body);
        const created = {
          id: 71,
          patientId: request.patientId,
          patientCode: "PID-0042",
          patientName: "Patient Example",
          appointmentId: request.appointmentId,
          amount: request.amount,
          currency: "LKR",
          status: "PENDING",
          createdAt: "2030-04-03T09:00:00",
          transactionReference: null
        };
        payments = [created];
        return {
          ok: true,
          status: 201,
          async text() { return JSON.stringify(created); }
        };
      }
      if (url.endsWith("/api/reception/payments/71/status")) {
        payments = payments.map(item => ({
          ...item,
          status: "PAID",
          transactionReference: "RCPT-71"
        }));
        return {
          ok: true,
          status: 200,
          async text() {
            return JSON.stringify({
              id: 71,
              status: "PAID",
              transactionReference: "RCPT-71"
            });
          }
        };
      }
      return {
        ok: true,
        status: 200,
        async text() { return JSON.stringify(payments); }
      };
    },
    Intl,
    Date,
    Number,
    String,
    JSON,
    encodeURIComponent
  };

  vm.runInNewContext(script, context);
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(calls.some(call =>
    call.url.endsWith("/api/reception/payments")
  ));
  assert.ok(calls.some(call =>
    call.url.endsWith("/api/reception/appointments")
  ));

  const query = document.getElementById("patientQuery");
  query.value = "PID-0042";
  await document.getElementById("searchPatientBtn").events.click();
  await document.getElementById("patientResults").children[0].events.click();
  document.getElementById("appointmentId").value = "11";
  document.getElementById("amount").value = "1250.00";
  document.getElementById("paymentNotes").value = "Consultation charge";
  await document.getElementById("paymentForm").events.submit({ preventDefault() {} });

  const createCall = calls.find(call => call.options.method === "POST");
  assert.ok(createCall);
  assert.equal(createCall.options.headers.Authorization, "Bearer reception-token");
  const createPayload = JSON.parse(createCall.options.body);
  assert.equal(createPayload.patientId, 42);
  assert.equal(createPayload.appointmentId, 11);
  assert.equal(createPayload.amount, 1250);
  assert.equal("cardNumber" in createPayload, false);

  await new Promise(resolve => setImmediate(resolve));
  const recordButton = document.getElementById("paymentTable")
    .children[0].children[6].children[0];
  await recordButton.events.click();
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));

  const statusCall = calls.find(call =>
    call.url.endsWith("/api/reception/payments/71/status")
  );
  assert.equal(statusCall.options.headers.Authorization, "Bearer reception-token");
  assert.deepEqual(
    JSON.parse(statusCall.options.body),
    { status: "PAID" }
  );
  assert.equal(document.getElementById("receivedAmount").textContent, "LKR 1,250.00");
});
