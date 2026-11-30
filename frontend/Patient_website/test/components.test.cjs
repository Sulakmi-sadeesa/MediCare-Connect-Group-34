const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = readFileSync(
  path.join(__dirname, "..", "src", "js", "components.js"),
  "utf8"
);

async function loadComponents(isBeforeLogin) {
  const containers = new Map([
    ["navbar-container", { innerHTML: "" }],
    ["sidebar-container", { innerHTML: "" }]
  ]);
  const context = {
    console: { warn() {}, error() {} },
    document: {
      body: {
        classList: {
          contains: () => isBeforeLogin
        }
      },
      getElementById: id => containers.get(id),
      readyState: "loading",
      addEventListener() {}
    },
    fetch: async () => {
      throw new Error("Local-file fetch is unavailable.");
    },
    Promise
  };

  vm.createContext(context);
  vm.runInContext(script, context);
  context.initializeBeforeLoginNavigation = () => {};
  context.initializeNavigation = () => {};
  await context.loadComponents();
  return containers;
}

test("public patient pages render the navbar when local-file fetch is blocked", async () => {
  const containers = await loadComponents(true);

  assert.match(containers.get("navbar-container").innerHTML, /class="top-navbar"/);
  assert.match(containers.get("navbar-container").innerHTML, /href="index.html"/);
  assert.equal(containers.get("sidebar-container").innerHTML, "");
});

test("authenticated patient pages render navbar and sidebar when local-file fetch is blocked", async () => {
  const containers = await loadComponents(false);

  assert.match(containers.get("navbar-container").innerHTML, /class="top-navbar"/);
  assert.match(containers.get("sidebar-container").innerHTML, /id="sidebar"/);
  assert.match(containers.get("sidebar-container").innerHTML, /href="dashboard.html"/);
});
