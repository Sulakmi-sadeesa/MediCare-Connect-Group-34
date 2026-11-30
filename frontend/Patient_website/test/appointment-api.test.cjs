const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = readFileSync(
  path.join(__dirname, "..", "src", "js", "appointment-api.js"),
  "utf8"
);

test("patient appointment API requests live channel status for a valid appointment", async () => {
  const requests = [];
  const window = {
    MediCareAPI: {
      get(endpoint) {
        requests.push(endpoint);
        return Promise.resolve({ lastCompletedChannel: 3 });
      }
    }
  };
  vm.runInNewContext(script, { window, Number, Error, Promise });

  const response = await window.AppointmentAPI.getChannelStatus(42);

  assert.equal(response.lastCompletedChannel, 3);
  assert.deepEqual(requests, ["/appointments/42/channel"]);
});

test("patient appointment API rejects invalid channel appointment IDs", async () => {
  const window = {
    MediCareAPI: {
      get() {
        throw new Error("Request should not be sent.");
      }
    }
  };
  vm.runInNewContext(script, { window, Number, Error, Promise });

  await assert.rejects(
    window.AppointmentAPI.getChannelStatus("invalid"),
    /Invalid appointment ID/
  );
});
