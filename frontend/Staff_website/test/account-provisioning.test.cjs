const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..", "src");
const registrationScript = readFileSync(
  path.join(root, "Reception", "js", "register.js"),
  "utf8"
);
const invitationScript = readFileSync(
  path.join(root, "Authentication", "js", "accept_invitation.js"),
  "utf8"
);

function createElement(id = "") {
  return {
    id,
    disabled: false,
    hidden: false,
    checked: false,
    value: "",
    textContent: "",
    className: "",
    events: {},
    classList: {
      add() {},
      remove() {}
    },
    addEventListener(name, handler) {
      this.events[name] = handler;
    },
    focus() {}
  };
}

test("reception registration submits consented patient details without QR secrets", async () => {
  const elements = new Map();
  const calls = [];
  const form = createElement("registrationForm");
  const submitButton = createElement("submitButton");
  const fields = [];
  form.reportValidity = () => true;
  form.reset = () => {};
  form.querySelector = () => submitButton;
  form.querySelectorAll = () => fields;
  const document = {
    addEventListener() {},
    getElementById(id) {
      if (id === "registrationForm") return form;
      if (!elements.has(id)) {
        const element = createElement(id);
        elements.set(id, element);
        fields.push(element);
      }
      return elements.get(id);
    }
  };
  const values = {
    fullName: "Patient Example",
    dob: "1992-04-03",
    gender: "Female",
    mobile: "0771234567",
    email: "patient@example.test",
    address: "Clinic Road",
    privacyConsent: true,
    portalConsent: true
  };
  Object.entries(values).forEach(([id, value]) => {
    document.getElementById(id).value =
      typeof value === "boolean" ? "" : value;
    document.getElementById(id).checked =
      typeof value === "boolean" ? value : false;
  });
  const context = {
    document,
    window: { location: {} },
    sessionStorage: { getItem: () => "reception-token" },
    fetch: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 201,
        async text() {
          return JSON.stringify({
            patientId: "PID-0042",
            fullName: "Patient Example",
            phone: "0771234567",
            invitationSent: true,
            message: "Patient registered; account invitation sent"
          });
        }
      };
    },
    Intl,
    Date,
    Number,
    JSON,
    String
  };

  vm.runInNewContext(registrationScript, context);
  const request = { preventDefault() {} };
  await form.events.submit(request);

  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/api\/reception\/patients$/);
  assert.equal(calls[0].options.headers.Authorization, "Bearer reception-token");
  const payload = JSON.parse(calls[0].options.body);
  assert.equal(payload.privacyNoticeAccepted, true);
  assert.equal(payload.portalInvitationConsent, true);
  assert.equal(payload.email, "patient@example.test");
  assert.equal("password" in payload, false);
  assert.equal("qrToken" in payload, false);
  assert.equal(elements.get("patientIdPreview").textContent, "Patient ID: PID-0042");
});

test("invitation page posts the one-time token and password to the public API", async () => {
  const elements = new Map();
  const calls = [];
  const form = createElement("invitationForm");
  form.hidden = false;
  const document = {
    getElementById(id) {
      if (id === "invitationForm") return form;
      if (!elements.has(id)) elements.set(id, createElement(id));
      return elements.get(id);
    }
  };
  document.getElementById("password").value = "long enough password";
  document.getElementById("confirmPassword").value = "long enough password";
  let cleanedUrl = false;
  const context = {
    document,
    window: {
      location: { search: "?token=single-use-token", pathname: "/accept.html" },
      history: {
        replaceState() {
          cleanedUrl = true;
        }
      }
    },
    URLSearchParams,
    fetch: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 200,
        async text() {
          return JSON.stringify({
            role: "PATIENT",
            message: "Account setup completed. You can now sign in."
          });
        }
      };
    },
    JSON
  };

  vm.runInNewContext(invitationScript, context);
  await form.events.submit({ preventDefault() {} });

  assert.equal(cleanedUrl, true);
  assert.match(calls[0].url, /\/api\/auth\/invitations\/accept$/);
  assert.equal(JSON.parse(calls[0].options.body).token, "single-use-token");
  assert.equal(document.getElementById("loginLink").hidden, false);
  assert.match(document.getElementById("loginLink").href, /Patient_website/);
});
