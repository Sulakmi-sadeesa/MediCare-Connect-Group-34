/*  SIDEBAR */

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebarOverlay");
const logoToggle = document.getElementById("logoToggle");
const sidebarClose = document.getElementById("sidebarClose");


function openSidebar() {

    sidebar.classList.add("open");

    document.body.classList.add("sidebar-open");

    logoToggle.setAttribute("aria-expanded", "true");

    if (window.innerWidth <= 1000) {
        overlay.classList.add("show");
    }

}


function closeSidebar() {

    sidebar.classList.remove("open");

    document.body.classList.remove("sidebar-open");

    overlay.classList.remove("show");

    logoToggle.setAttribute("aria-expanded", "false");

}


function toggleSidebar() {

    if (sidebar.classList.contains("open")) {
        closeSidebar();
    } else {
        openSidebar();
    }

}


logoToggle.addEventListener("click", toggleSidebar);

sidebarClose.addEventListener("click", closeSidebar);

overlay.addEventListener("click", closeSidebar);


window.addEventListener("resize", function () {

    if (window.innerWidth > 1000) {
        overlay.classList.remove("show");
    } else if (sidebar.classList.contains("open")) {
        overlay.classList.add("show");
    }

});


/* DEMO INVOICE DATA */

const invoices = {

    "2500": {
        number: "INV-2026-1042",
        service: "Doctor Consultation",
        amount: 2500
    },

    "2000": {
        number: "INV-2026-1043",
        service: "Laboratory Services",
        amount: 2000
    }

};


/*  PAYMENT HISTORY DATA */

const transactions = [

    {
        id: "TXN-2026-0921",
        date: "20 Aug 2026",
        service: "Doctor Consultation",
        amount: 2500,
        status: "Paid"
    },

    {
        id: "TXN-2026-0918",
        date: "18 Aug 2026",
        service: "Laboratory Services",
        amount: 4500,
        status: "Paid"
    },

    {
        id: "TXN-2026-0912",
        date: "12 Aug 2026",
        service: "Pharmacy",
        amount: 1750,
        status: "Paid"
    },

    {
        id: "INV-2026-1042",
        date: "24 Aug 2026",
        service: "Doctor Consultation",
        amount: 2500,
        status: "Pending"
    },

    {
        id: "INV-2026-1043",
        date: "24 Aug 2026",
        service: "Laboratory Services",
        amount: 2000,
        status: "Pending"
    }

];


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

    if (!invoice) return;

    invoiceAmount.textContent =
        formatCurrency(invoice.amount);

    totalAmount.textContent =
        formatCurrency(invoice.amount);

    billInvoice.textContent =
        invoice.number;

    billService.textContent =
        invoice.service;

    billAmount.textContent =
        formatCurrency(invoice.amount);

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

        paymentInfo.textContent =
            "Bank transfer is a demo option. " +
            "Actual bank account instructions must " +
            "come from your verified clinic billing system.";

    } else if (method === "cash") {

        paymentInfo.textContent =
            "Choose Pay at Clinic to indicate your " +
            "preferred payment method. " +
            "The clinic must confirm payment in person.";

    }

    updatePayButton();

}


/*  UPDATE PAY BUTTON */

function updatePayButton() {

    const invoice = invoices[invoiceSelect.value];

    if (!invoice) return;

    const method = getPaymentMethod();

    if (method === "cash") {

        payButtonText.textContent =
            "Pay at Clinic - " + formatCurrency(invoice.amount);

    } else if (method === "bank") {

        payButtonText.textContent =
            "Bank Transfer - " + formatCurrency(invoice.amount);

    } else {

        payButtonText.textContent =
            "Pay " + formatCurrency(invoice.amount);

    }

}


/*  DEMO PAYMENT ACTION */

function handlePayment() {

    const method = getPaymentMethod();

    const invoice = invoices[invoiceSelect.value];

    if (!invoice) return;


    if (method === "card") {

        /*
           IMPORTANT:
           Never process or store raw card details
           using this front-end demo.

           A real application must redirect to a
           certified hosted payment gateway.
        */

        showPaymentModal(
            "Payment Gateway Required",
            "This is a demo interface. " +
            "Card payments require integration " +
            "with a certified payment gateway. " +
            "No money has been charged."
        );

    } else if (method === "bank") {

        showPaymentModal(
            "Bank Transfer",
            "Bank transfer instructions are not " +
            "configured yet. No transfer has been made."
        );

    } else {

        showPaymentModal(
            "Pay at Clinic",
            "Please contact the clinic to arrange " +
            "payment in person. This demo has not " +
            "created a booking or updated your invoice."
        );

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

    historyBody.innerHTML = "";

    const visibleTransactions = showAllTransactions
        ? transactions
        : transactions.filter(function (transaction) {
            return transaction.status === "Paid";
        });


    visibleTransactions.forEach(function (transaction) {

        const row = document.createElement("tr");


        const idCell = document.createElement("td");
        idCell.textContent = transaction.id;


        const dateCell = document.createElement("td");
        dateCell.textContent = transaction.date;


        const serviceCell = document.createElement("td");
        serviceCell.textContent = transaction.service;


        const amountCell = document.createElement("td");
        amountCell.textContent =
            formatCurrency(transaction.amount);


        const statusCell = document.createElement("td");

        const badge = document.createElement("span");

        badge.className =
            "status-badge " + transaction.status.toLowerCase();

        badge.textContent = transaction.status;

        statusCell.appendChild(badge);


        const actionCell = document.createElement("td");

        const receiptButton = document.createElement("button");

        receiptButton.className = "receipt-button";

        receiptButton.innerHTML =
            '<i class="fa-solid fa-download"></i> Receipt';

        receiptButton.disabled =
            transaction.status !== "Paid";

        receiptButton.addEventListener("click", function () {

            showToast(
                "Demo only: Receipt download is not connected."
            );

        });

        actionCell.appendChild(receiptButton);


        row.append(
            idCell,
            dateCell,
            serviceCell,
            amountCell,
            statusCell,
            actionCell
        );

        historyBody.appendChild(row);

    });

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

        closeSidebar();

        closePaymentModal();

    }

});


/* INITIAL PAGE LOAD */

closeSidebar();

closePaymentModal();

updateInvoice();

updatePaymentMethod();

renderHistory();
