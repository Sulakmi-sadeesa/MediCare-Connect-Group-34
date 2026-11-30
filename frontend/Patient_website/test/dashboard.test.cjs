const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = readFileSync(
  path.join(__dirname, "..", "src", "js", "dashboard.js"),
  "utf8"
);

function createElement() {
  const listeners = {};
  const element = {
    children: [],
    classList: {
      add() {},
      remove() {},
      toggle() {}
    },
    dataset: {},
    style: {},
    addEventListener(name, callback) {
      listeners[name] = callback;
    },
    append(...children) {
      children.forEach(child => this.appendChild(child));
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    focus() {},
    querySelector() {
      return createElement();
    },
    querySelectorAll() {
      return [];
    },
    remove() {},
    removeAttribute() {},
    replaceChildren(...children) {
      this.children = children;
    },
    setAttribute() {},
    listeners
  };
  return element;
}

async function loadDashboard({ appointments, reports }) {
  const elements = new Map();
  const documentListeners = {};
  const requests = [];
  const document = {
    body: createElement(),
    addEventListener(name, callback) {
      documentListeners[name] = callback;
    },
    createElement,
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, createElement());
      return elements.get(id);
    },
    querySelectorAll() {
      return [];
    }
  };
  const window = {
    location: { pathname: "/dashboard.html", href: "" },
    MediCareAPI: {
      async get(endpoint) {
        requests.push(endpoint);
        if (endpoint === "/patients/me") {
          return { name: "Test Patient", patientId: "PID-0007" };
        }
        if (endpoint === "/reports/me") return reports;
        throw new Error(`Unexpected endpoint: ${endpoint}`);
      }
    },
    AppointmentAPI: {
      async getMyAppointments() {
        return appointments;
      },
      async getChannelStatus() {
        return {
          yourChannel: 4,
          lastCompletedChannel: 2,
          statusSummary: "Two patients ahead."
        };
      }
    }
  };

  vm.runInNewContext(script, {
    clearTimeout,
    confirm: () => false,
    document,
    setTimeout,
    window
  });
  documentListeners.DOMContentLoaded();
  await new Promise(resolve => setTimeout(resolve, 0));
  await new Promise(resolve => setImmediate(resolve));

  return { elements, requests };
}

test("dashboard loads patient, appointment, queue, and report data from APIs", async () => {
  const appointmentTime = new Date(Date.now() + 60 * 60 * 1000);
  const { elements, requests } = await loadDashboard({
    appointments: [{
      id: 21,
      doctorName: "Dr. Test",
      appointmentTime: appointmentTime.toISOString(),
      service: "General consultation",
      status: "BOOKED"
    }],
    reports: [{
      id: 5,
      title: "<img src=x>",
      createdAt: "2026-08-18T12:00:00",
      hasFile: true
    }]
  });

  assert.deepEqual(requests, ["/patients/me", "/reports/me"]);
  assert.equal(elements.get("dashboardPatientName").textContent, "Test Patient");
  assert.equal(elements.get("dashboardPatientId").textContent, "PID-0007");
  assert.equal(elements.get("dashboardQrPatientId").textContent, "PID-0007");
  assert.equal(elements.get("dashboardDoctorName").textContent, "Dr. Test");
  assert.equal(elements.get("dashboardAppointmentNumber").textContent, "#21");
  assert.equal(elements.get("dashboardAppointmentStatus").textContent, "BOOKED");

  const reportList = elements.get("dashboardReportList");
  assert.equal(reportList.children.length, 1);
  assert.equal(
    reportList.children[0].children[1].children[0].textContent,
    "<img src=x>"
  );
  assert.equal(reportList.children[0].children[2].type, "button");
});

test("dashboard displays empty appointment and report states without sample data", async () => {
  const { elements } = await loadDashboard({
    appointments: [],
    reports: []
  });

  assert.equal(
    elements.get("dashboardDoctorName").textContent,
    "No upcoming appointment"
  );
  assert.equal(
    elements.get("dashboardReportList").children[0].textContent,
    "No completed medical reports found."
  );
});
