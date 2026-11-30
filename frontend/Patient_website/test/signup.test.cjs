const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = readFileSync(
  path.join(__dirname, "..", "src", "js", "signup.js"),
  "utf8"
);

function createSignupContext(api) {
  const fields = {
    fullName: { value: "  Patient Example  " },
    email: { value: " patient@example.com " },
    phone: { value: "077 123 4567" },
    password: { value: "securepass1" },
    confirmPassword: { value: "securepass1" },
    agreeTerms: { checked: true },
    formMessage: { textContent: "", style: {} }
  };
  const submitButton = {
    disabled: false,
    textContent: "Create Account →"
  };
  let submitHandler;
  const context = {
    document: {
      getElementById: id => fields[id],
      querySelector: () => submitButton
    },
    window: { MediCareAPI: api }
  };

  fields.signupForm = {
    addEventListener: (eventName, handler) => {
      assert.equal(eventName, "submit");
      submitHandler = handler;
    }
  };

  vm.createContext(context);
  vm.runInContext(script, context);

  return {
    fields,
    submitButton,
    submit(event = { preventDefault() {} }) {
      submitHandler(event);
    }
  };
}

test("patient signup sends validated details to the public registration API", async () => {
  let request;
  const ui = createSignupContext({
    post: async (...args) => {
      request = args;
      return { id: 12, patientId: "PID-0012" };
    }
  });

  ui.submit();
  await new Promise(resolve => setImmediate(resolve));

  assert.deepEqual(JSON.parse(JSON.stringify(request)), [
    "/auth/register",
    {
      fullName: "Patient Example",
      email: "patient@example.com",
      phone: "0771234567",
      password: "securepass1"
    },
    { auth: false }
  ]);
  assert.match(ui.fields.formMessage.textContent, /Account created successfully/);
  assert.equal(ui.submitButton.disabled, true);
});

test("patient signup shows server errors and allows retry", async () => {
  const ui = createSignupContext({
    post: async () => {
      throw new Error("Email already registered");
    }
  });

  ui.submit();
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(ui.fields.formMessage.textContent, "Email already registered");
  assert.equal(ui.submitButton.disabled, false);
  assert.equal(ui.submitButton.textContent, "Create Account →");
});
