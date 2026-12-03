const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = readFileSync(
  path.join(__dirname, "..", "src", "js", "medi-ai-data.js"),
  "utf8"
);

function createMediAIData(fetchImpl) {
  const window = {};
  vm.runInNewContext(script, { window, fetch: fetchImpl, URL });
  return window.MediAIData;
}

test("recognizes patient profile fields and availability questions", () => {
  const data = createMediAIData(async () => {
    throw new Error("No API call expected.");
  });

  assert.equal(data.detectIntent("What is my blood group?").field, "bloodGroup");
  assert.equal(data.detectIntent("How old am I?").field, "age");
  assert.equal(data.detectIntent("Do I have recorded allergies?").field, "allergies");
  assert.equal(data.detectIntent("Which doctors are available tomorrow?").days, 1);

  const thisWeek = data.detectIntent("Which doctors are available this week?");
  const weekday = new Date(`${thisWeek.startDate}T00:00:00Z`).getUTCDay();
  const daysThroughSunday = 7 - ((weekday + 6) % 7);
  assert.equal(thisWeek.days, daysThroughSunday);

  const nextWeek = data.detectIntent("Which doctors are available next week?");
  const expectedMonday = new Date(`${thisWeek.startDate}T00:00:00Z`);
  expectedMonday.setUTCDate(expectedMonday.getUTCDate() + daysThroughSunday);
  assert.equal(nextWeek.startDate, expectedMonday.toISOString().slice(0, 10));
  assert.equal(nextWeek.days, 7);
});

test("returns only authenticated profile data and states when allergies are unrecorded", async () => {
  let request;
  const data = createMediAIData(async (url, options) => {
    request = { url: String(url), options };
    return {
      ok: true,
      async json() {
        return {
          name: "Patient Example",
          age: 34,
          bloodGroup: null,
          allergies: null
        };
      }
    };
  });

  const answer = await data.answerQuestion(
    "Do I have any recorded allergies?",
    "authenticated-patient-token"
  );
  assert.match(answer, /No allergies are recorded/);
  assert.equal(request.url, "http://localhost:8080/api/assistant/patient-info");
  assert.equal(
    request.options.headers.Authorization,
    "Bearer authenticated-patient-token"
  );
});

test("formats the patient's recorded name, age, blood group, and allergies", async () => {
  const data = createMediAIData(async () => ({
    ok: true,
    async json() {
      return {
        name: "Patient Example",
        age: 34,
        bloodGroup: "A positive",
        allergies: "Penicillin"
      };
    }
  }));

  assert.match(
    await data.answerQuestion("What is my name?", "patient-token"),
    /Patient Example/
  );
  assert.match(
    await data.answerQuestion("How old am I?", "patient-token"),
    /34/
  );
  assert.match(
    await data.answerQuestion("What is my blood group?", "patient-token"),
    /A positive/
  );
  assert.match(
    await data.answerQuestion("Do I have any recorded allergies?", "patient-token"),
    /Penicillin/
  );
});

test("availability answers use returned slots without sending patient credentials", async () => {
  let request;
  const data = createMediAIData(async (url, options) => {
    request = { url: new URL(String(url)), options };
    return {
      ok: true,
      async json() {
        return {
          startDate: "2099-06-15",
          days: 1,
          ambiguous: false,
          matchingDoctors: [],
          doctors: [{
            doctorName: "Dr. Example",
            specialty: "Cardiology",
            department: "Cardiology",
            scheduleConfigured: true,
            dates: [{
              date: "2099-06-15",
              timeSlots: ["10:00", "14:30"]
            }]
          }]
        };
      }
    };
  });

  const answer = await data.answerQuestion(
    "What time slots are available for Dr. Example on June 15, 2099?",
    "unused-token"
  );
  assert.equal(request.url.searchParams.get("startDate"), "2099-06-15");
  assert.equal(request.url.searchParams.get("doctorName"), "Example");
  assert.equal("Authorization" in request.options.headers, false);
  assert.match(answer, /10:00 AM, 2:30 PM/);
});

test("asks for clarification when doctor matching is ambiguous", async () => {
  const data = createMediAIData(async () => ({
    ok: true,
    async json() {
      return {
        startDate: "2099-06-15",
        days: 1,
        ambiguous: true,
        matchingDoctors: ["Dr. Alex Example — Cardiology", "Dr. Alex Example — Neurology"],
        doctors: []
      };
    }
  }));

  const answer = await data.answerQuestion(
    "Is Dr. Alex Example available tomorrow?"
  );
  assert.match(answer, /several doctors matching that name/);
  assert.match(answer, /Which doctor did you mean/);
});
