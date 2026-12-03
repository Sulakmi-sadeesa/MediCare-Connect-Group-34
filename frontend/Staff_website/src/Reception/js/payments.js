"use strict";

document.addEventListener("DOMContentLoaded", async () => {
    const apiBaseUrl = window.MEDICARE_API_BASE_URL || "http://localhost:8080";
    const paymentsUrl = `${apiBaseUrl}/api/reception/payments`;
    const token = sessionStorage.getItem("medicare_token") ||
        localStorage.getItem("medicare_token");
    const rows = document.getElementById("paymentRows");
    const searchInput = document.getElementById("paymentSearch");
    const statusFilter = document.getElementById("statusFilter");
    const dialog = document.getElementById("cashDialog");
    const form = document.getElementById("cashConfirmationForm");
    const dialogMessage = document.getElementById("cashDialogMessage");
    const confirmButton = document.getElementById("confirmCashButton");

    let payments = [];
    let selectedPayment = null;

    function formatCurrency(amount, currency) {
        return `${currency || "LKR"} ${Number(amount).toLocaleString("en-LK", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    }

    function formatDate(value) {
        if (!value) return "—";
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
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
                window.location.replace("../Authentication/index.html");
            }
            throw new Error(body.message || body.error || `Request failed (${response.status}).`);
        }
        return body;
    }

    async function apiRequest(url, options = {}) {
        const response = await fetch(url, {
            ...options,
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...options.headers
            },
            cache: "no-store"
        });
        return readJson(response);
    }

    function updateSummary() {
        const pending = payments.filter(payment => payment.status === "PENDING");
        const paid = payments.filter(payment => payment.status === "PAID");
        document.getElementById("pendingTotal").textContent = formatCurrency(
            pending.reduce((total, payment) => total + Number(payment.amount), 0),
            "LKR"
        );
        document.getElementById("paidTotal").textContent = formatCurrency(
            paid.reduce((total, payment) => total + Number(payment.amount), 0),
            "LKR"
        );
        document.getElementById("pendingCount").textContent =
            `${pending.length} invoice${pending.length === 1 ? "" : "s"}`;
        document.getElementById("paidCount").textContent =
            `${paid.length} receipt${paid.length === 1 ? "" : "s"}`;
    }

    function appendCell(row, value) {
        const cell = row.insertCell();
        cell.textContent = value == null || value === "" ? "—" : String(value);
        return cell;
    }

    function renderPayments() {
        rows.replaceChildren();
        const query = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value;
        const visible = payments.filter(payment => {
            const searchable = [
                payment.id,
                payment.patientName,
                payment.patientCode,
                payment.appointmentId,
                payment.transactionReference
            ].join(" ").toLowerCase();
            return searchable.includes(query) &&
                (selectedStatus === "all" || payment.status === selectedStatus);
        });

        if (!visible.length) {
            const row = rows.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 7;
            cell.textContent = payments.length
                ? "No payment records match these filters."
                : "No payment records found.";
            return;
        }

        visible.forEach(payment => {
            const row = rows.insertRow();
            appendCell(row, `PAY-${payment.id}`);

            const patientCell = row.insertCell();
            patientCell.textContent = payment.patientName || "Patient";
            const patientCode = document.createElement("small");
            patientCode.textContent = payment.patientCode || "Patient ID unavailable";
            patientCell.appendChild(patientCode);

            appendCell(row, payment.appointmentId
                ? `Appointment #${payment.appointmentId}`
                : "Clinic service");
            appendCell(row, formatCurrency(payment.amount, payment.currency));

            const statusCell = row.insertCell();
            const status = document.createElement("span");
            status.className = `status ${payment.status}`;
            status.textContent = payment.status;
            statusCell.appendChild(status);

            const receiptCell = row.insertCell();
            receiptCell.textContent = payment.transactionReference
                ? `${payment.transactionReference} • ${formatDate(payment.paidAt)}`
                : formatDate(payment.createdAt);

            const actionCell = row.insertCell();
            if (payment.status === "PENDING") {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "cashier-action";
                button.textContent = "Confirm cash";
                button.dataset.paymentId = String(payment.id);
                actionCell.appendChild(button);
            } else {
                actionCell.textContent = "—";
            }
        });
    }

    async function loadPayments() {
        if (!token) {
            window.location.replace("../Authentication/index.html");
            return;
        }
        rows.replaceChildren();
        const loadingRow = rows.insertRow();
        const loadingCell = loadingRow.insertCell();
        loadingCell.colSpan = 7;
        loadingCell.textContent = "Loading payment records...";

        try {
            const result = await apiRequest(paymentsUrl);
            if (!Array.isArray(result)) {
                throw new Error("Payment records were not returned in the expected format.");
            }
            payments = result;
            updateSummary();
            renderPayments();
            document.getElementById("pageMessage").textContent = "";
        } catch (error) {
            rows.replaceChildren();
            const row = rows.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 7;
            cell.textContent = error.message || "Unable to load payment records.";
            document.getElementById("pageMessage").textContent =
                "Check the connection and your active receptionist access, then refresh.";
        }
    }

    rows.addEventListener("click", event => {
        const button = event.target.closest("[data-payment-id]");
        if (!button) return;
        selectedPayment = payments.find(payment =>
            String(payment.id) === button.dataset.paymentId
        );
        if (!selectedPayment || selectedPayment.status !== "PENDING") return;

        document.getElementById("cashDialogInvoice").textContent =
            `PAY-${selectedPayment.id} • ${selectedPayment.patientName} • ` +
            formatCurrency(selectedPayment.amount, selectedPayment.currency);
        document.getElementById("amountReceived").value =
            Number(selectedPayment.amount).toFixed(2);
        document.getElementById("receiptReference").value = "";
        document.getElementById("cashReceived").checked = false;
        dialogMessage.textContent = "";
        dialog.showModal();
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (!selectedPayment || !form.reportValidity()) return;

        confirmButton.disabled = true;
        dialogMessage.textContent = "";
        try {
            await apiRequest(
                `${paymentsUrl}/${encodeURIComponent(selectedPayment.id)}/cash-confirmation`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        cashReceived: document.getElementById("cashReceived").checked,
                        amountReceived: Number(document.getElementById("amountReceived").value),
                        receiptReference: document.getElementById("receiptReference").value.trim()
                    })
                }
            );
            dialog.close();
            selectedPayment = null;
            await loadPayments();
            document.getElementById("pageMessage").textContent =
                "Cash receipt confirmed and payment history updated.";
        } catch (error) {
            dialogMessage.textContent = error.message || "Cash confirmation failed.";
        } finally {
            confirmButton.disabled = false;
        }
    });

    document.getElementById("cancelCashConfirmation").addEventListener(
        "click",
        () => dialog.close()
    );
    document.getElementById("refreshPayments").addEventListener(
        "click",
        loadPayments
    );
    searchInput.addEventListener("input", renderPayments);
    statusFilter.addEventListener("change", renderPayments);

    await window.componentsReady;
    await loadPayments();
});
