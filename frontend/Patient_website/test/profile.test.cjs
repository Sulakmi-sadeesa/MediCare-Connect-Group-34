const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const profileScript = readFileSync(
    path.join(__dirname, "..", "src", "js", "profile.js"),
    "utf8"
);
const apiScript = readFileSync(
    path.join(__dirname, "..", "src", "js", "api.js"),
    "utf8"
);
const prescriptionScript = readFileSync(
    path.join(__dirname, "..", "src", "js", "prescription.js"),
    "utf8"
);
const reportsScript = readFileSync(
    path.join(__dirname, "..", "src", "js", "medical_reports.js"),
    "utf8"
);
const paymentsScript = readFileSync(
    path.join(__dirname, "..", "src", "js", "payments.js"),
    "utf8"
);
const bookingScript = readFileSync(
    path.join(__dirname, "..", "src", "js", "book_appointment.js"),
    "utf8"
);
const doctorProfileScript = readFileSync(
    path.join(__dirname, "..", "src", "js", "doctors_profile.js"),
    "utf8"
);

function createHarness() {
    const listeners = new Map();
    const elements = new Map();
    const calls = [];
    const profile = {
        id: 12,
        patientId: "PID-0012",
        name: "Patient Example",
        email: "patient@example.test",
        phone: "0770000000",
        gender: "Other",
        address: "Wadduwa",
        dateOfBirth: "1990-02-01",
        bloodGroup: "O+",
        allergies: "Penicillin"
    };

    function element(id) {
        if (elements.has(id)) return elements.get(id);

        const eventHandlers = {};
        const value = {
            id,
            value: "",
            textContent: "",
            disabled: false,
            files: [],
            classList: {
                add() {},
                remove() {}
            },
            addEventListener(name, handler) {
                eventHandlers[name] = handler;
            },
            reportValidity() {
                return true;
            },
            querySelector() {
                return element("passwordSubmit");
            },
            showModal() {
                this.open = true;
            },
            close() {
                this.open = false;
            },
            reset() {},
            events: eventHandlers
        };

        elements.set(id, value);
        return value;
    }

    const api = {
        isAuthenticated: () => true,
        async get(endpoint) {
            calls.push({ method: "GET", endpoint });
            return { ...profile };
        },
        async put(endpoint, body) {
            calls.push({ method: "PUT", endpoint, body });
            return { ...profile, ...body };
        },
        async post(endpoint, body) {
            calls.push({ method: "POST", endpoint, body });
            return { message: "ok" };
        }
    };

    const context = {
        window: { MediCareAPI: api },
        document: {
            getElementById: element
        },
        console,
        URL: {
            createObjectURL: () => "blob:preview",
            revokeObjectURL() {}
        },
        setTimeout: () => 1,
        clearTimeout() {}
    };

    vm.runInNewContext(profileScript, context);

    return {
        calls,
        element,
        context,
        listeners,
        async ready() {
            await new Promise(resolve => setImmediate(resolve));
        }
    };
}

test("profile loads from the API and saves supported fields", async () => {
    const harness = createHarness();
    await harness.ready();

    assert.equal(
        harness.element("displayName").textContent,
        "Patient Example"
    );
    assert.equal(
        harness.element("patientIdentifier").textContent,
        "PID-0012"
    );

    harness.element("phone").value = "0771111111";
    harness.element("allergies").value = "No known allergies";
    await harness.element("saveProfileButton").events.click();

    const update = harness.calls.find(call => call.method === "PUT");
    assert.equal(update.endpoint, "/patients/me");
    assert.equal(update.body.phone, "0771111111");
    assert.equal(update.body.allergies, "No known allergies");
    assert.equal(
        harness.element("profileStatus").textContent,
        ""
    );
});

test("password changes use the authenticated backend endpoint", async () => {
    const harness = createHarness();
    await harness.ready();

    harness.context.window.changePassword();
    assert.equal(harness.element("passwordDialog").open, true);

    harness.element("currentPassword").value = "current-password";
    harness.element("newPassword").value = "new-password";
    harness.element("confirmPassword").value = "new-password";
    await harness.element("passwordForm").events.submit({
        preventDefault() {}
    });

    const change = harness.calls.find(call => call.method === "POST");
    assert.equal(change.endpoint, "/auth/change-password");
    assert.equal(change.body.currentPassword, "current-password");
    assert.equal(change.body.newPassword, "new-password");
    assert.equal(harness.element("passwordDialog").open, false);
});

test("authenticated downloads return the response file and filename", async () => {
    const calls = [];
    const blob = { contents: "report" };
    const context = {
        window: {},
        sessionStorage: {
            getItem(key) {
                return key === "medicare_token" ? "test-token" : null;
            },
            removeItem() {}
        },
        Headers,
        FormData,
        fetch: async (url, options) => {
            calls.push({ url, options });
            return {
                ok: true,
                status: 200,
                headers: {
                    get(name) {
                        return name === "content-disposition"
                            ? 'attachment; filename="report-42.txt"'
                            : "text/plain";
                    }
                },
                async blob() {
                    return blob;
                }
            };
        }
    };

    vm.runInNewContext(apiScript, context);

    const result = await context.window.MediCareAPI.download(
        "/report-files/42/download"
    );

    assert.equal(
        calls[0].url,
        "http://localhost:8080/api/report-files/42/download"
    );
    assert.equal(
        calls[0].options.headers.get("Authorization"),
        "Bearer test-token"
    );
    assert.equal(result.blob, blob);
    assert.equal(result.filename, "report-42.txt");
});

test("prescriptions load from the patient API and can be selected", async () => {
    const elements = new Map();
    const prescriptions = [
        {
            id: 21,
            patientCode: "PID-0021",
            doctorName: "Dr. Example",
            instructions: "Take with food",
            createdAt: "2026-03-20T10:00:00",
            medicines: [{
                medicineName: "Medication A",
                dosage: "1 tablet",
                frequency: "Daily",
                durationDays: 5,
                quantity: 5,
                notes: "After breakfast"
            }]
        },
        {
            id: 22,
            doctorName: "Dr. Second",
            createdAt: "2026-03-21T10:00:00",
            medicines: []
        }
    ];

    function element(id) {
        if (elements.has(id)) return elements.get(id);

        const listeners = {};
        const value = {
            id,
            value: "",
            textContent: "",
            disabled: false,
            hidden: false,
            children: [],
            options: [],
            classList: {
                add() {},
                remove() {},
                contains() { return false; }
            },
            addEventListener(name, handler) {
                listeners[name] = handler;
            },
            setAttribute() {},
            replaceChildren(...children) {
                this.children = children;
            },
            appendChild(child) {
                this.children.push(child);
            },
            add(option) {
                this.options.push(option);
                if (!this.value) this.value = option.value;
            },
            events: listeners
        };
        elements.set(id, value);
        return value;
    }

    const calls = [];
    const context = {
        window: {
            innerWidth: 1200,
            MediCareAPI: {
                isAuthenticated: () => true,
                async get(endpoint) {
                    calls.push(endpoint);
                    return prescriptions;
                }
            },
            addEventListener() {}
        },
        document: {
            body: element("body"),
            getElementById: element,
            querySelector: () => element("medicinesBody"),
            createElement: tag => element(`created-${tag}-${Math.random()}`),
            addEventListener() {}
        },
        Option: function Option(text, optionValue) {
            this.text = text;
            this.value = optionValue;
        },
        setTimeout,
        clearTimeout
    };

    vm.runInNewContext(prescriptionScript, context);
    await new Promise(resolve => setImmediate(resolve));

    assert.deepEqual(calls, ["/prescriptions/me"]);
    assert.equal(element("prescriptionId").textContent, "#21");
    assert.equal(element("doctorName").textContent, "Dr. Example");
    assert.equal(element("prescriptionInstructions").textContent, "Take with food");
    assert.equal(element("medicinesBody").children[0].children[0].textContent, "Medication A");

    const selector = element("prescriptionSelect");
    selector.value = "22";
    selector.events.change();
    assert.equal(element("prescriptionId").textContent, "#22");
    assert.match(
        element("medicinesBody").children[0].children[0].textContent,
        /No medicine items/
    );
});

test("medical reports load for the patient and download through the API", async () => {
    const elements = new Map();
    const downloadCalls = [];
    const createdLinks = [];
    const report = {
        id: 42,
        title: "Blood panel",
        summary: "Results reviewed by the laboratory.",
        department: "LAB",
        status: "COMPLETED",
        createdAt: "2026-03-20T10:00:00",
        hasFile: true
    };

    function element(id) {
        if (elements.has(id)) return elements.get(id);

        const listeners = {};
        const classes = new Set();
        const value = {
            id,
            textContent: "",
            value: "",
            disabled: false,
            hidden: false,
            children: [],
            style: {},
            dataset: {},
            classList: {
                add(name) { classes.add(name); },
                remove(name) { classes.delete(name); },
                contains(name) { return classes.has(name); }
            },
            addEventListener(name, handler) {
                listeners[name] = handler;
            },
            setAttribute() {},
            append(...items) {
                this.children.push(...items);
            },
            appendChild(item) {
                this.children.push(item);
            },
            remove() {},
            click() {
                if (listeners.click) return listeners.click();
            },
            events: listeners
        };
        Object.defineProperty(value, "innerHTML", {
            get() { return ""; },
            set() { value.children = []; }
        });
        if (id.startsWith("created-a-")) createdLinks.push(value);
        elements.set(id, value);
        return value;
    }

    const context = {
        window: {
            innerWidth: 1200,
            addEventListener() {},
            MediCareAPI: {
                isAuthenticated: () => true,
                async get(endpoint) {
                    assert.equal(endpoint, "/reports/me");
                    return [report];
                },
                async download(endpoint) {
                    downloadCalls.push(endpoint);
                    return {
                        blob: { contents: "file" },
                        filename: "report-42.txt"
                    };
                }
            }
        },
        document: {
            body: element("body"),
            getElementById: element,
            createElement: tag => element(`created-${tag}-${Math.random()}`),
            querySelectorAll: () => [],
            addEventListener() {}
        },
        URL: {
            createObjectURL: () => "blob:report",
            revokeObjectURL() {}
        },
        setTimeout: () => 1,
        clearTimeout() {}
    };

    vm.runInNewContext(reportsScript, context);
    await new Promise(resolve => setImmediate(resolve));

    const row = element("reportsBody").children[0];
    assert.equal(row.children[0].children[0].children[1].textContent, "Blood panel");
    assert.equal(row.children[2].textContent, report.summary);
    assert.equal(row.children[3].children[0].textContent, "Ready");

    row.children[4].children[0].children[0].events.click();
    assert.equal(element("modalTitle").textContent, "Blood panel");
    assert.equal(element("modalSummary").textContent, report.summary);

    row.children[4].children[0].children[1].events.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(downloadCalls, ["/report-files/42/download"]);
    assert.equal(createdLinks[0].download, "report-42.txt");
});

test("payment history uses API records and enables receipts only for paid entries", async () => {
    const elements = new Map();
    const downloadCalls = [];
    const payments = [
        {
            id: 8,
            appointmentId: 31,
            amount: "1200.00",
            currency: "LKR",
            status: "PAID",
            createdAt: "2026-03-19T10:00:00",
            paidAt: "2026-03-20T10:00:00"
        },
        {
            id: 9,
            appointmentId: null,
            amount: "450.00",
            currency: "LKR",
            status: "PENDING",
            createdAt: "2026-03-21T10:00:00",
            paidAt: null
        }
    ];

    function element(id) {
        if (elements.has(id)) return elements.get(id);

        const listeners = {};
        const value = {
            id,
            textContent: "",
            value: "",
            disabled: false,
            children: [],
            classList: {
                add() {},
                remove() {}
            },
            addEventListener(name, handler) {
                listeners[name] = handler;
            },
            replaceChildren(...children) {
                this.children = children;
                if (id === "paymentSelect" && children.length === 0) {
                    this.options = [];
                    this.value = "";
                }
            },
            appendChild(child) {
                this.children.push(child);
            },
            add(option) {
                this.options.push(option);
                if (!this.value) this.value = option.value;
            },
            click() {
                if (listeners.click) return listeners.click();
            },
            remove() {},
            events: listeners,
            options: []
        };
        elements.set(id, value);
        return value;
    }

    const context = {
        window: {
            MediCareAPI: {
                isAuthenticated: () => true,
                async get(endpoint) {
                    assert.equal(endpoint, "/payments/me");
                    return payments;
                },
                async download(endpoint) {
                    downloadCalls.push(endpoint);
                    return {
                        blob: { contents: "receipt" },
                        filename: "receipt-MCC-00000008.txt"
                    };
                }
            }
        },
        document: {
            body: element("body"),
            getElementById: element,
            createElement: tag => element(`created-${tag}-${Math.random()}`)
        },
        Option: function Option(text, optionValue) {
            this.text = text;
            this.value = optionValue;
        },
        URL: {
            createObjectURL: () => "blob:receipt",
            revokeObjectURL() {}
        },
        setTimeout: () => 1,
        clearTimeout() {}
    };

    vm.runInNewContext(paymentsScript, context);
    await new Promise(resolve => setImmediate(resolve));

    assert.equal(element("outstandingAmount").textContent, "LKR 450.00");
    assert.equal(element("paidAmount").textContent, "LKR 1,200.00");
    assert.equal(element("pendingCount").textContent, "1");
    assert.equal(element("historyBody").children.length, 2);

    const paidReceipt = element("historyBody")
        .children[0].children[5].children[0];
    const pendingReceipt = element("historyBody")
        .children[1].children[5].children[0];
    assert.equal(paidReceipt.disabled, false);
    assert.equal(pendingReceipt.disabled, true);

    await paidReceipt.events.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(downloadCalls, ["/receipts/8/download"]);
});

test("appointment booking sends the authenticated API payload", async () => {
    const elements = new Map();
    const slotButtons = ["09:00", "10:00"].map(time => ({
        dataset: { time },
        classList: {
            add() {},
            remove() {}
        },
        addEventListener(name, handler) {
            this[`on${name}`] = handler;
        },
        setAttribute() {}
    }));

    function element(id) {
        if (elements.has(id)) return elements.get(id);

        const listeners = {};
        const classes = new Set();
        const value = {
            id,
            textContent: "",
            value: "",
            disabled: false,
            children: [],
            dataset: {},
            classList: {
                add(name) { classes.add(name); },
                remove(name) { classes.delete(name); },
                contains(name) { return classes.has(name); },
                toggle(name, active) {
                    if (active) classes.add(name);
                    else classes.delete(name);
                }
            },
            addEventListener(name, handler) {
                listeners[name] = handler;
            },
            setAttribute() {},
            appendChild(child) {
                this.children.push(child);
            },
            replaceChildren(...children) {
                this.children = children;
            },
            querySelector() {
                return element("submitButton");
            },
            checkValidity() {
                return true;
            },
            reportValidity() {},
            events: listeners
        };
        Object.defineProperty(value, "innerHTML", {
            get() { return ""; },
            set() { value.children = []; }
        });
        elements.set(id, value);
        return value;
    }

    const bookingCalls = [];
    const context = {
        window: {
            innerWidth: 1200,
            location: {
                search: "?doctor=7",
                href: ""
            },
            history: { length: 1, back() {} },
            addEventListener() {},
            MediCareAPI: {
                async get(endpoint, options) {
                    assert.equal(endpoint, "/doctors");
                    assert.equal(options.auth, false);
                    return [{ id: 7, name: "Dr. Example", specialty: "General" }];
                }
            },
            AppointmentAPI: {
                async bookAppointment(booking) {
                    bookingCalls.push(booking);
                    return { id: 51, channelNumber: 4 };
                }
            }
        },
        document: {
            body: element("body"),
            getElementById: element,
            createElement: tag => element(`created-${tag}-${Math.random()}`),
            querySelectorAll(selector) {
                return selector === ".time-slot" ? slotButtons : [];
            },
            addEventListener() {}
        },
        URLSearchParams,
        setTimeout,
        clearTimeout
    };

    vm.runInNewContext(bookingScript, context);
    await new Promise(resolve => setImmediate(resolve));

    const today = new Date();
    const tomorrow = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() + 1
    );
    if (tomorrow.getMonth() !== today.getMonth()) {
        element("nextMonth").events.click();
    }
    const dateButton = element("calendarDays").children.find(
        button => Number(button.textContent) === tomorrow.getDate()
    );
    dateButton.events.click();
    slotButtons[0].onclick();
    element("appointmentType").value = "General Consultation";
    element("notes").value = "Follow-up";

    await element("appointmentForm").events.submit({
        preventDefault() {}
    });

    assert.equal(bookingCalls.length, 1);
    assert.equal(bookingCalls[0].doctorId, "7");
    assert.equal(bookingCalls[0].appointmentTime, `${element("selectedDate").value}T09:00:00`);
    assert.equal(bookingCalls[0].service, "General Consultation");
    assert.equal(bookingCalls[0].notes, "Follow-up");
    assert.match(element("bookingStatus").textContent, /Appointment #51 is booked/);
});

test("doctor profile displays API data and links booking by doctor ID", async () => {
    const elements = new Map();
    const calls = [];

    function element(id) {
        if (!elements.has(id)) {
            const listeners = {};
            elements.set(id, {
                id,
                textContent: "",
                disabled: false,
                addEventListener(name, handler) {
                    listeners[name] = handler;
                },
                events: listeners
            });
        }
        return elements.get(id);
    }

    const context = {
        window: {
            location: {
                search: "?doctor=7",
                href: ""
            },
            history: { length: 1, back() {} },
            MediCareAPI: {
                async get(endpoint, options) {
                    calls.push({ endpoint, options });
                    return {
                        id: 7,
                        name: "Dr. Example",
                        specialty: "General",
                        department: "Outpatient",
                        room: "12",
                        schedule: "Weekdays, morning",
                        availableDays: "Monday-Friday",
                        consultationFee: "2500.00"
                    };
                }
            }
        },
        document: {
            title: "",
            getElementById: element
        },
        URLSearchParams
    };

    vm.runInNewContext(doctorProfileScript, context);
    await new Promise(resolve => setImmediate(resolve));

    assert.equal(calls[0].endpoint, "/doctors/7");
    assert.equal(calls[0].options.auth, false);
    assert.equal(element("doctorName").textContent, "Dr. Example");
    assert.equal(element("doctorRoom").textContent, "12");
    assert.equal(element("doctorFee").textContent, "LKR 2,500.00");
    assert.equal(element("bookButton").disabled, false);

    element("bookButton").events.click();
    assert.equal(context.window.location.href, "appointments.html?doctor=7");
});
