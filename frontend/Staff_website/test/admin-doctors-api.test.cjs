const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = readFileSync(
  path.join(__dirname, "..", "src", "Admin", "js", "admin-doctors.js"),
  "utf8"
);

function createElement(id = "") {
  return {
    id,
    children: [],
    events: {},
    dataset: {},
    style: {},
    value: "",
    textContent: "",
    innerHTML: "",
    hidden: false,
    disabled: false,
    className: "",
    classList: { toggle() {} },
    addEventListener(name, handler) {
      this.events[name] = handler;
    },
    appendChild(child) {
      this.children.push(child);
    },
    replaceChildren(...children) {
      this.children = children;
    },
    setAttribute() {},
    focus() {},
    reset() {
      this.value = "";
    },
    reportValidity() {
      return true;
    },
    querySelector() {
      return this.submitButton || createElement("submit");
    }
  };
}

test("admin doctor directory loads and creates profiles through admin APIs", async () => {
  const elements = new Map();
  const calls = [];
  const submitButton = createElement("submit");
  const document = {
    body: { style: {} },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, createElement(id));
      return elements.get(id);
    },
    createElement(tag) {
      return createElement(tag);
    }
  };
  document.getElementById("doctorForm").submitButton = submitButton;
  let doctors = [{
    id: 8,
    name: "Dr. Existing",
    specialty: "Cardiologist",
    department: "Cardiology",
    room: "Room 02",
    schedule: "Mon-Fri: 09:00-13:00",
    consultationFee: 2500,
    active: true
  }];
  const context = {
    document,
    window: {
      AdminAPI: {
        async request(url, options = {}) {
          calls.push({ url, options });
          if (options.method === "POST") {
            const body = JSON.parse(options.body);
            doctors = [...doctors, { id: 9, ...body }];
            return doctors[1];
          }
          return doctors;
        }
      }
    },
    URL: {},
    Blob,
    String,
    Number,
    Set,
    Math,
    JSON
  };

  document.getElementById("departmentFilter").value = "all";
  document.getElementById("statusFilter").value = "all";
  vm.runInNewContext(script, context);
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(calls.some(call => call.url === "/api/admin/doctors"));
  assert.match(document.getElementById("doctorTableBody").innerHTML, /Dr\. Existing/);
  assert.equal(document.getElementById("registeredDoctors").textContent, "1");

  document.getElementById("addDoctorBtn").events.click();
  document.getElementById("doctorName").value = "Dr. New";
  document.getElementById("doctorSpecialty").value = "General Physician";
  document.getElementById("doctorDepartment").value = "General Medicine";
  document.getElementById("doctorSchedule").value = "Mon-Fri: 09:00-13:00";
  document.getElementById("doctorRoom").value = "Room 03";
  document.getElementById("doctorFee").value = "1750";
  document.getElementById("doctorStatus").value = "Inactive";
  await document.getElementById("doctorForm").events.submit({
    preventDefault() {}
  });
  await new Promise(resolve => setImmediate(resolve));

  const createCall = calls.find(call => call.options.method === "POST");
  assert.equal(createCall.url, "/api/admin/doctors");
  assert.deepEqual(JSON.parse(createCall.options.body), {
    name: "Dr. New",
    specialty: "General Physician",
    department: "General Medicine",
    schedule: "Mon-Fri: 09:00-13:00",
    room: "Room 03",
    consultationFee: 1750,
    active: false
  });
  assert.match(document.getElementById("doctorTableBody").innerHTML, /Dr\. New/);
});
