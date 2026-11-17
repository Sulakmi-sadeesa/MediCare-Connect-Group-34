const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebarOverlay");
const logoToggle = document.getElementById("logoToggle");
const sidebarClose = document.getElementById("sidebarClose");


function openSidebar() {

    if (!sidebar || !logoToggle) return;
    sidebar.classList.add("open");

    document.body.classList.add("sidebar-open");

    logoToggle.setAttribute("aria-expanded", "true");

    if (window.innerWidth <= 1000 && overlay) {
        overlay.classList.add("show");
    }

}


function closeSidebar() {

    if (!sidebar) {
        document.body.classList.remove("sidebar-open");
        return;
    }
    sidebar.classList.remove("open");

    document.body.classList.remove("sidebar-open");

    if (overlay) {
        overlay.classList.remove("show");
    }

    if (logoToggle) {
        logoToggle.setAttribute("aria-expanded", "false");
    }

}


function toggleSidebar() {

    if (!sidebar) return;
    if (sidebar.classList.contains("open")) {
        closeSidebar();
    } else {
        openSidebar();
    }

}


if (logoToggle) logoToggle.addEventListener("click", toggleSidebar);
if (sidebarClose) sidebarClose.addEventListener("click", closeSidebar);
if (overlay) overlay.addEventListener("click", closeSidebar);


window.addEventListener("resize", function () {

    if (window.innerWidth > 1000 && overlay) {
        overlay.classList.remove("show");
    } else if (overlay && sidebar && sidebar.classList.contains("open")) {
        overlay.classList.add("show");
    }

});




const chatMessages = document.getElementById("chatMessages");

const messageInput = document.getElementById("messageInput");

const sendButton = document.getElementById("sendButton");

const newChatButton = document.getElementById("newChatButton");

const attachButton = document.getElementById("attachButton");

const fileInput = document.getElementById("fileInput");

const attachmentPreview = document.getElementById("attachmentPreview");

const attachmentName = document.getElementById("attachmentName");

const removeAttachment = document.getElementById("removeAttachment");

const toast = document.getElementById("toast");

let selectedFile = null;

let toastTimer;
let isSending = false;




function scrollChatToBottom() {

    requestAnimationFrame(function () {

        chatMessages.scrollTop = chatMessages.scrollHeight;

    });

}




function addMessage(text, sender) {

    const message = document.createElement("div");

    message.className =
        "message " +
        (sender === "user" ? "user-message" : "assistant-message");


    const icon = document.createElement("div");

    icon.className = "message-icon";

    icon.innerHTML = sender === "user"
        ? '<i class="fa-regular fa-user"></i>'
        : '<i class="fa-solid fa-robot"></i>';


    const content = document.createElement("div");

    content.className = "message-content";


    const bubble = document.createElement("div");

    bubble.className = "message-bubble";

    

    bubble.textContent = text;


    const time = document.createElement("span");

    time.className = "message-time";

    const now = new Date();

    time.textContent =
        (sender === "user" ? "You" : "Medi AI") +
        " • " +
        now.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });


    content.append(bubble, time);

    message.append(icon, content);

    chatMessages.appendChild(message);

    scrollChatToBottom();

    return message;
}






const privateQuestionTerms = [
    "my appointment",
    "my appointments",
    "my lab report",
    "my blood test",
    "my medical report",
    "my health history",
    "my medication",
    "my medications",
    "my prescription",
    "my prescriptions"
];

async function sendMessage() {
    if (isSending) return;

    const question = messageInput.value.trim();
    if (!question && !selectedFile) {
        showToast("Please type a message.");
        return;
    }

    if (selectedFile) {
        addMessage(
            question
                ? `${question}\n[Selected file: ${selectedFile.name}]`
                : `[Selected file: ${selectedFile.name}]`,
            "user"
        );
        addMessage(
            "File upload and report analysis are not available. " +
            "The file was not sent. Remove it and ask a general question.",
            "assistant"
        );
        messageInput.value = "";
        clearAttachment();
        return;
    }

    if (!question) return;
    if (privateQuestionTerms.some(term =>
        question.toLowerCase().includes(term)
    )) {
        addMessage(question, "user");
        messageInput.value = "";
        messageInput.style.height = "43px";
        addMessage(
            "Personal clinic records are not connected to this assistant. " +
            "Please use your signed-in records pages or contact the clinic.",
            "assistant"
        );
        return;
    }
    const consent = document.getElementById("aiConsent");
    if (!consent || !consent.checked) {
        showToast("Confirm the external AI privacy notice before sending.");
        return;
    }

    addMessage(question, "user");
    messageInput.value = "";
    messageInput.style.height = "43px";

    isSending = true;
    sendButton.disabled = true;
    const pending = addMessage("Medi AI is thinking...", "assistant");
    try {
        const answer = await window.MediAI.ask(question);
        pending.remove();
        addMessage(answer, "assistant");
        window.MediAI.speak(answer);
    } catch (error) {
        pending.remove();
        addMessage(
            error.message || "Medi AI is unavailable. Please try again later.",
            "assistant"
        );
    } finally {
        isSending = false;
        sendButton.disabled = false;
        messageInput.focus();
        scrollChatToBottom();
    }
}




sendButton.addEventListener("click", sendMessage);




messageInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        sendMessage();

    }

});




messageInput.addEventListener("input", function () {

    messageInput.style.height = "43px";

    messageInput.style.height =
        Math.min(messageInput.scrollHeight, 110) + "px";

});




document.querySelectorAll(".suggestion").forEach(function (button) {

    button.addEventListener("click", function () {

        messageInput.value = button.dataset.question;

        messageInput.dispatchEvent(new Event("input"));

        messageInput.focus();

    });

});




attachButton.addEventListener("click", function () {

    fileInput.click();

});


fileInput.addEventListener("change", function () {

    const file = fileInput.files[0];

    if (!file) return;


    const allowedTypes = [
        "application/pdf",
        "image/png",
        "image/jpeg"
    ];


    if (!allowedTypes.includes(file.type)) {

        showToast("Please select a PDF, PNG, or JPG file.");

        clearAttachment();

        return;

    }


    if (file.size > 5 * 1024 * 1024) {

        showToast("Maximum file size is 5 MB.");

        clearAttachment();

        return;

    }


    selectedFile = file;

    attachmentName.textContent = file.name;

    attachmentPreview.hidden = false;

});




function clearAttachment() {

    selectedFile = null;

    fileInput.value = "";

    attachmentName.textContent = "";

    attachmentPreview.hidden = true;

}


removeAttachment.addEventListener("click", clearAttachment);




newChatButton.addEventListener("click", function () {

    chatMessages.innerHTML = "";

    clearAttachment();

    messageInput.value = "";
    messageInput.style.height = "43px";


    addMessage(
        "Hello! I'm Medi AI, your virtual health assistant. " +
        "How can I help you today?",
        "assistant"
    );

    showToast("New chat started.");

});




const clearNotifications =
    document.getElementById("clearNotifications");

const notificationCount =
    document.getElementById("notificationCount");

const notificationList =
    document.getElementById("notificationList");


clearNotifications.addEventListener("click", function () {

    notificationCount.textContent = "0";

    notificationList.style.opacity = "0.55";

    clearNotifications.textContent = "All marked as read";

    clearNotifications.disabled = true;

    showToast("Notifications marked as read in this demo.");

});




function showToast(message) {

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(function () {

        toast.classList.remove("show");

    }, 3000);

}




document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {
        closeSidebar();
    }

});






closeSidebar();



scrollChatToBottom();
