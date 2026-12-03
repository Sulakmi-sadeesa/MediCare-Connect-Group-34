document.addEventListener("DOMContentLoaded", () => {
    const apiBaseUrl = window.MEDICARE_API_BASE_URL || "http://localhost:8080";
    const token = sessionStorage.getItem("medicare_token") ||
        localStorage.getItem("medicare_token");
    const invoiceSelect = document.getElementById("invoiceSelect");
    const historyBody = document.getElementById("historyBody");
    const historyFilter = document.getElementById("historyFilter");
    const payButton = document.getElementById("payButton");
    const paymentModal = document.getElementById("paymentModal");
    const transactions = [];
    let showAllTransactions = true;
    let patientAddress = "";

    function formatCurrency(amount, currency) {
        return `${currency || "LKR"} ${Number(amount).toLocaleString("en-LK", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    }

    function formatDate(value) {
        if (!value) return "—";
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
    }

    function renderHistory() {
        historyBody.replaceChildren();
        const visible = transactions.filter(payment =>
            showAllTransactions || payment.status === "PAID"
        );

        if (!visible.length) {
            const row = historyBody.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 6;
            cell.textContent = transactions.length
                ? "No paid transactions to display."
                : "No payment records found.";
            cell.style.textAlign = "center";
            cell.style.padding = "24px";
            return;
        }

        visible.forEach(payment => {
            const row = historyBody.insertRow();
            const service = payment.appointmentId
                ? `Appointment #${payment.appointmentId}`
                : "Clinic service";
            [
                `PAY-${payment.id}`,
                formatDate(payment.createdAt),
                service,
                formatCurrency(payment.amount, payment.currency),
                payment.status,
                payment.transactionReference || "—"
            ].forEach(value => {
                row.insertCell().textContent = String(value);
            });
        });
    }

    function displayPayment(payment) {
        if (!payment) {
            document.getElementById("invoiceAmount").textContent = "—";
            document.getElementById("totalAmount").textContent = "—";
            document.getElementById("billInvoice").textContent = "—";
            document.getElementById("billService").textContent = "—";
            document.getElementById("billDate").textContent = "—";
            document.getElementById("billStatus").textContent = "—";
            document.getElementById("billAmount").textContent = "—";
            payButton.disabled = true;
            document.getElementById("payButtonText").textContent =
                "No outstanding invoice";
            return;
        }

        const amount = formatCurrency(payment.amount, payment.currency);
        document.getElementById("invoiceAmount").textContent = amount;
        document.getElementById("totalAmount").textContent = amount;
        document.querySelector(".invoice-box > div:nth-child(2) strong").textContent =
            formatCurrency(0, payment.currency);
        document.getElementById("billInvoice").textContent = `PAY-${payment.id}`;
        document.getElementById("billService").textContent = payment.appointmentId
            ? `Appointment #${payment.appointmentId}`
            : "Clinic service";
        document.getElementById("billDate").textContent = formatDate(payment.createdAt);
        document.getElementById("billStatus").textContent = payment.status;
        document.getElementById("billAmount").textContent = amount;
        const isPending = payment.status === "PENDING";
        payButton.disabled = !isPending;
        const method = document.querySelector('input[name="paymentMethod"]:checked')?.value;
        document.getElementById("payButtonText").textContent =
            !isPending
                ? "Payment already recorded"
                : method === "cash"
                    ? "Cashier payment instructions"
                    : "Continue to PayHere";
    }

    async function readJson(response) {
        const text = await response.text();
        let body = {};
        if (text) {
            try {
                body = JSON.parse(text);
            } catch {
                throw new Error("The server returned an invalid response.");
            }
        }
        if (!response.ok) {
            if (response.status === 401) {
                sessionStorage.removeItem("medicare_token");
                sessionStorage.removeItem("medicare_user");
                localStorage.removeItem("medicare_token");
                window.location.replace("login.html");
            }
            throw new Error(body.message || body.error || `Request failed (${response.status}).`);
        }
        return body;
    }

    async function loadPayments() {
        if (!token) {
            window.location.replace("login.html");
            return;
        }

        historyBody.textContent = "Loading payment records...";
        payButton.disabled = true;
        document.getElementById("payButtonText").textContent =
            "Loading invoices...";
        document.querySelectorAll('input[name="paymentMethod"]').forEach(input => {
            input.disabled = false;
        });
        const payHereOption = document.querySelector('input[name="paymentMethod"][value="payhere"]');
        if (payHereOption) payHereOption.checked = true;

        try {
            const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };
            const [paymentsResponse, profileResponse] = await Promise.all([
                fetch(`${apiBaseUrl}/api/payments/me`, { headers, cache: "no-store" }),
                fetch(`${apiBaseUrl}/api/patients/me`, { headers, cache: "no-store" })
            ]);
            const [payments, profile] = await Promise.all([
                readJson(paymentsResponse),
                readJson(profileResponse)
            ]);

            if (!Array.isArray(payments)) {
                throw new Error("Payment records were not returned in the expected format.");
            }

            transactions.splice(0, transactions.length, ...payments);
            invoiceSelect.replaceChildren();
            if (!transactions.length) {
                const empty = document.createElement("option");
                empty.value = "";
                empty.textContent = "No payment records found";
                invoiceSelect.appendChild(empty);
            }
            transactions.forEach(payment => {
                const option = document.createElement("option");
                option.value = String(payment.id);
                option.textContent = `PAY-${payment.id} — ${formatCurrency(payment.amount, payment.currency)} — ${payment.status}`;
                invoiceSelect.appendChild(option);
            });

            const selected = transactions.find(payment =>
                String(payment.id) === invoiceSelect.value
            );
            displayPayment(selected);
            document.getElementById("outstandingAmount").textContent = formatCurrency(
                transactions
                    .filter(payment => payment.status === "PENDING")
                    .reduce((sum, payment) => sum + Number(payment.amount), 0)
            );
            document.getElementById("paidAmount").textContent = formatCurrency(
                transactions
                    .filter(payment => payment.status === "PAID")
                    .reduce((sum, payment) => sum + Number(payment.amount), 0)
            );
            document.getElementById("pendingCount").textContent = String(
                transactions.filter(payment => payment.status === "PENDING").length
            );

            const patientDetails = document.querySelector(".patient-details");
            patientDetails.querySelector("h3").textContent = profile.name || "Patient";
            patientDetails.querySelector("p").textContent =
                `Patient ID: ${profile.patientId || "—"}`;
            patientAddress = profile.address || "";
            document.getElementById("paymentAddress").value = patientAddress;
            document.getElementById("paymentInfo").textContent =
                "Online payment status is confirmed only by PayHere's signed server notification. Cashier-confirmed cash remains available.";
            document.getElementById("paymentInfo").hidden = false;
            renderHistory();
        } catch (error) {
            console.error("Could not load payment records:", error);
            historyBody.replaceChildren();
            const row = historyBody.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 6;
            cell.textContent = error.message || "Unable to load payment records.";
            cell.style.textAlign = "center";
            cell.style.padding = "24px";
        }
    }

    invoiceSelect.addEventListener("change", () => {
        displayPayment(transactions.find(payment =>
            String(payment.id) === invoiceSelect.value
        ));
    });

    historyFilter.addEventListener("click", () => {
        showAllTransactions = !showAllTransactions;
        historyFilter.textContent = showAllTransactions
            ? "All Transactions"
            : "Paid Only";
        renderHistory();
    });

    payButton.addEventListener("click", async () => {
        const payment = transactions.find(item =>
            String(item.id) === invoiceSelect.value
        );
        if (!payment || payment.status !== "PENDING") return;
        const method = document.querySelector('input[name="paymentMethod"]:checked')?.value;
        if (method === "payhere") {
            const address = document.getElementById("paymentAddress").value.trim();
            const city = document.getElementById("paymentCity").value.trim();
            if (!address || !city) {
                document.getElementById("paymentInfo").textContent =
                    "Enter your billing address and city to continue to PayHere.";
                document.getElementById("paymentInfo").hidden = false;
                return;
            }

            payButton.disabled = true;
            document.getElementById("payButtonText").textContent =
                "Connecting to PayHere...";
            try {
                const response = await fetch(
                    `${apiBaseUrl}/api/payments/${encodeURIComponent(payment.id)}/payhere`,
                    {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${token}`,
                            Accept: "application/json",
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({ address, city })
                    }
                );
                const checkout = await readJson(response);
                if (!checkout.checkoutUrl || !checkout.fields) {
                    throw new Error("The server did not return valid PayHere checkout details.");
                }

                const form = document.createElement("form");
                form.method = "POST";
                form.action = checkout.checkoutUrl;
                Object.entries(checkout.fields).forEach(([name, value]) => {
                    const input = document.createElement("input");
                    input.type = "hidden";
                    input.name = name;
                    input.value = String(value);
                    form.appendChild(input);
                });
                document.body.appendChild(form);
                form.submit();
            } catch (error) {
                document.getElementById("paymentInfo").textContent =
                    error.message || "Unable to start PayHere checkout.";
                document.getElementById("paymentInfo").hidden = false;
                payButton.disabled = false;
                document.getElementById("payButtonText").textContent =
                    "Continue to PayHere";
            }
            return;
        }

        document.getElementById("modalTitle").textContent =
            "Pay at the clinic cashier";
        document.getElementById("modalMessage").textContent =
            `Take invoice PAY-${payment.id} and ${formatCurrency(payment.amount, payment.currency)} ` +
            "to the clinic cashier. Your payment history updates only after staff receive the cash and issue a receipt. This page does not process a payment.";
        paymentModal.hidden = false;
    });

    document.getElementById("modalClose").addEventListener("click", () => {
        paymentModal.hidden = true;
    });
    document.getElementById("modalDone").addEventListener("click", () => {
        paymentModal.hidden = true;
    });
    paymentModal.addEventListener("click", event => {
        if (event.target === paymentModal) paymentModal.hidden = true;
    });

    document.querySelectorAll('input[name="paymentMethod"]').forEach(input => {
        input.addEventListener("change", () => {
            document.querySelectorAll(".payment-method").forEach(label =>
                label.classList.toggle("selected",
                    label.querySelector('input[name="paymentMethod"]')?.checked === true)
            );
            const payment = transactions.find(item =>
                String(item.id) === invoiceSelect.value
            );
            if (payment) displayPayment(payment);
        });
    });

    async function waitForPayHereResult() {
        const paymentId = new URLSearchParams(window.location.search)
            .get("paymentId");
        if (!paymentId) return;

        const info = document.getElementById("paymentInfo");
        info.hidden = false;
        info.textContent = "Waiting for PayHere's verified payment notification...";
        for (let attempt = 0; attempt < 15; attempt++) {
            await new Promise(resolve => setTimeout(resolve, 2000));
            await loadPayments();
            const payment = transactions.find(item =>
                String(item.id) === paymentId
            );
            if (payment && payment.status !== "PENDING") {
                info.textContent = payment.status === "PAID"
                    ? `Payment PAY-${payment.id} was confirmed by PayHere.`
                    : `Payment status: ${payment.status}. No successful payment was recorded.`;
                return;
            }
        }
        info.textContent =
            "PayHere has not sent a verified result yet. Your invoice remains pending; refresh this page later to check again.";
    }

    loadPayments().then(waitForPayHereResult);
});
