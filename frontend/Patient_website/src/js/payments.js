
const invoices = {};

const transactions = [];

/*  ELEMENTS */

const invoiceSelect = document.getElementById("invoiceSelect");

const invoiceAmount = document.getElementById("invoiceAmount");

const totalAmount = document.getElementById("totalAmount");

const payButtonText = document.getElementById("payButtonText");

const billInvoice = document.getElementById("billInvoice");

const billService = document.getElementById("billService");

const billAmount = document.getElementById("billAmount");

const paymentMethods = document.querySelectorAll(
    'input[name="paymentMethod"]'
);

const cardFields = document.getElementById("cardFields");

const paymentInfo = document.getElementById("paymentInfo");

const payButton = document.getElementById("payButton");

const paymentModal = document.getElementById("paymentModal");

const modalTitle = document.getElementById("modalTitle");

const modalMessage = document.getElementById("modalMessage");

const historyBody = document.getElementById("historyBody");

const historyFilter = document.getElementById("historyFilter");

const toast = document.getElementById("toast");

let toastTimer;

let showAllTransactions = true;


/*  FORMAT CURRENCY */

function formatCurrency(amount) {

    return "LKR " + Number(amount).toLocaleString(
        "en-LK",
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    );

}


/* UPDATE SELECTED INVOICE */

function updateInvoice() {
    const invoice = invoices[invoiceSelect.value];
    if (!invoice) {
        invoiceAmount.textContent = "\u2014";
        totalAmount.textContent = "\u2014";
        billInvoice.textContent = "\u2014";
        billService.textContent = "\u2014";
        billAmount.textContent = "\u2014";
        payButton.disabled = true;
        payButtonText.textContent = "No invoice available";
        return;
    }
    invoiceAmount.textContent = formatCurrency(invoice.amount);
    totalAmount.textContent = formatCurrency(invoice.amount);
    billInvoice.textContent = invoice.number;
    billService.textContent = invoice.service;
    billAmount.textContent = formatCurrency(invoice.amount);
    updatePayButton();
}


/* GET SELECTED PAYMENT METHOD */

function getPaymentMethod() {

    const selected = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    return selected ? selected.value : "card";

}


/*  UPDATE PAYMENT METHOD */

function updatePaymentMethod() {

    const method = getPaymentMethod();

    document.querySelectorAll(".payment-method")
        .forEach(function (label) {

            label.classList.remove("selected");

        });

    const checked = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (checked) {
        checked.closest(".payment-method")
            .classList.add("selected");
    }


    cardFields.hidden = method !== "card";

    paymentInfo.hidden = method === "card";


    if (method === "bank") {

        paymentInfo.textContent = "Bank transfer details are unavailable.";

    } else if (method === "cash") {

        paymentInfo.textContent = "Payment instructions are unavailable.";

    }

    updatePayButton();

}


/*  UPDATE PAY BUTTON */

function updatePayButton() {
    const invoice = invoices[invoiceSelect.value];
    if (!invoice) {
        payButton.disabled = true;
        payButtonText.textContent = "No invoice available";
        return;
    }
    payButton.disabled = false;
    const method = getPaymentMethod();
    payButtonText.textContent = method === "cash"
        ? "Pay at Clinic - " + formatCurrency(invoice.amount)
        : method === "bank"
            ? "Bank Transfer - " + formatCurrency(invoice.amount)
            : "Pay " + formatCurrency(invoice.amount);
}


/*  PAYMENT ACTION */

function handlePayment() {

    const method = getPaymentMethod();

    const invoice = invoices[invoiceSelect.value];

    if (!invoice) return;


    if (method === "card") {



        showPaymentModal("Payment unavailable", "Payment processing is not connected.");

    } else if (method === "bank") {

        showPaymentModal("Payment unavailable", "Bank transfer is not available.");

    } else {

        showPaymentModal("Payment unavailable", "No invoice is available for payment.");

    }

}


/*  PAYMENT MODAL */

function showPaymentModal(title, message) {

    modalTitle.textContent = title;

    modalMessage.textContent = message;

    paymentModal.hidden = false;

}


function closePaymentModal() {

    paymentModal.hidden = true;

}


document.getElementById("modalClose")
    .addEventListener("click", closePaymentModal);

document.getElementById("modalDone")
    .addEventListener("click", closePaymentModal);


paymentModal.addEventListener("click", function (event) {

    if (event.target === paymentModal) {
        closePaymentModal();
    }

});


/* RENDER PAYMENT HISTORY= */

function renderHistory() {
    historyBody.replaceChildren();
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 6;
    cell.textContent = "No transactions to display.";
    cell.style.textAlign = "center";
    cell.style.padding = "24px";
    row.appendChild(cell);
    historyBody.appendChild(row);
}


/*  FILTER PAYMENT HISTORY */

historyFilter.addEventListener("click", function () {

    showAllTransactions = !showAllTransactions;

    historyFilter.innerHTML = showAllTransactions
        ? '<i class="fa-solid fa-filter"></i> All Transactions'
        : '<i class="fa-solid fa-filter"></i> Paid Only';

    renderHistory();

});


/* TOAST */

function showToast(message) {

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(function () {

        toast.classList.remove("show");

    }, 3000);

}


/* INPUT FORMATTING */

const cardNumber = document.getElementById("cardNumber");

const expiry = document.getElementById("expiry");


cardNumber.addEventListener("input", function () {

    const digits = cardNumber.value
        .replace(/\D/g, "")
        .slice(0, 16);

    cardNumber.value = digits.replace(/(.{4})/g, "$1 ").trim();

});


expiry.addEventListener("input", function () {

    const digits = expiry.value
        .replace(/\D/g, "")
        .slice(0, 4);

    if (digits.length > 2) {

        expiry.value =
            digits.slice(0, 2) + "/" + digits.slice(2);

    } else {

        expiry.value = digits;

    }

});


/*  EVENTS */

invoiceSelect.addEventListener("change", updateInvoice);


paymentMethods.forEach(function (radio) {

    radio.addEventListener("change", updatePaymentMethod);

});


payButton.addEventListener("click", handlePayment);


/*  ESCAPE KEY */

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {

        closePaymentModal();

    }

});


/* INITIAL PAGE LOAD */


closePaymentModal();

updateInvoice();

updatePaymentMethod();

renderHistory();
