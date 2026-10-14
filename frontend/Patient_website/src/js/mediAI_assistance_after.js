
/* =========================================
   MEDI AI ASSISTANT JAVASCRIPT
========================================= */


/* =========================================
   SIDEBAR
========================================= */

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


/* =========================================
   CHAT ELEMENTS
========================================= */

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


/* =========================================
   AUTO SCROLL CHAT TO BOTTOM
========================================= */

function scrollChatToBottom() {

    requestAnimationFrame(function () {

        chatMessages.scrollTop = chatMessages.scrollHeight;

    });

}


/* =========================================
   CREATE CHAT MESSAGE
========================================= */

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

    // textContent prevents HTML injection.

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

}


/* =========================================
   DEMO RESPONSES
========================================= */

/*
   This is a local demonstration chatbot.

   It is NOT connected to an AI model,
   patient records, or medical database.
*/

function getDemoResponse(question) {

    const q = question.toLowerCase();


    if (
        q.includes("emergency") ||
        q.includes("chest pain") ||
        q.includes("difficulty breathing")
    ) {

        return "If you are experiencing severe chest pain, " +
               "difficulty breathing, or another medical emergency, " +
               "seek emergency medical care immediately. " +
               "Do not wait for an online chatbot response.";

    }


    if (
        q.includes("food") ||
        q.includes("eating") ||
        q.includes("diet")
    ) {

        return "A balanced diet generally includes vegetables, " +
               "fruit, whole grains, and appropriate protein sources. " +
               "Your specific nutritional needs may vary. " +
               "A registered dietitian or healthcare professional " +
               "can provide personalized guidance.";

    }


    if (
        q.includes("sleep") ||
        q.includes("rest")
    ) {

        return "Keeping a consistent sleep schedule, " +
               "reducing caffeine late in the day, " +
               "and maintaining a comfortable sleeping environment " +
               "may support better sleep. " +
               "If sleep problems continue, consult a clinician.";

    }


    if (
        q.includes("exercise") ||
        q.includes("workout")
    ) {

        return "Regular physical activity can support " +
               "cardiovascular health, mobility, and well-being. " +
               "Choose activities appropriate for your health " +
               "and fitness level, and consult a clinician " +
               "before starting a new program if needed.";

    }


    if (
        q.includes("appointment") ||
        q.includes("doctor")
    ) {

        return "Before your appointment, consider writing down " +
               "your symptoms, current medicines, allergies, " +
               "and questions. Bring relevant medical documents. " +
               "You can visit the Appointments page for " +
               "appointment-related options.";

    }


    if (
        q.includes("my report") ||
        q.includes("my blood test") ||
        q.includes("my medication") ||
        q.includes("my prescription")
    ) {

        return "I cannot access your personal medical records " +
               "in this demonstration. Please use the " +
               "Medical Reports or Prescriptions page " +
               "to review available information, and consult " +
               "your healthcare professional for interpretation.";

    }


    return "Thanks for your question. " +
           "This demonstration can provide only a few " +
           "predefined general health responses. " +
           "It is not connected to a real AI service. " +
           "For medical decisions, please consult " +
           "a qualified healthcare professional.";

}


/* =========================================
   SEND MESSAGE
========================================= */

function sendMessage() {

    const question = messageInput.value.trim();

    if (!question && !selectedFile) {

        showToast("Please type a message.");

        return;

    }


    if (selectedFile) {

        /*
           The selected file is not uploaded,
           stored, or analyzed in this demo.
        */

        if (question) {
            addMessage(
                question + "\n[Attached: " + selectedFile.name + "]",
                "user"
            );
        } else {
            addMessage(
                "[Attached: " + selectedFile.name + "]",
                "user"
            );
        }

    } else {

        addMessage(question, "user");

    }


    messageInput.value = "";

    messageInput.style.height = "43px";


    const hadAttachment = Boolean(selectedFile);

    clearAttachment();


    let response;

    if (hadAttachment) {

        response =
            "I can see that you selected a file, but this " +
            "demonstration cannot upload or analyze documents. " +
            "Please do not rely on it for interpreting medical reports.";

    } else {

        response = getDemoResponse(question);

    }


    // Small delay to imitate a chat response.

    setTimeout(function () {

        addMessage(response, "assistant");

    }, 450);

}


/* =========================================
   SEND BUTTON
========================================= */

sendButton.addEventListener("click", sendMessage);


/* =========================================
   ENTER TO SEND
========================================= */

messageInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        sendMessage();

    }

});


/* =========================================
   AUTO RESIZE TEXTAREA
========================================= */

messageInput.addEventListener("input", function () {

    messageInput.style.height = "43px";

    messageInput.style.height =
        Math.min(messageInput.scrollHeight, 110) + "px";

});


/* =========================================
   SUGGESTED QUESTIONS
========================================= */

document.querySelectorAll(".suggestion").forEach(function (button) {

    button.addEventListener("click", function () {

        messageInput.value = button.dataset.question;

        messageInput.dispatchEvent(new Event("input"));

        messageInput.focus();

    });

});


/* =========================================
   FILE ATTACHMENT
========================================= */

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


/* =========================================
   REMOVE ATTACHMENT
========================================= */

function clearAttachment() {

    selectedFile = null;

    fileInput.value = "";

    attachmentName.textContent = "";

    attachmentPreview.hidden = true;

}


removeAttachment.addEventListener("click", clearAttachment);


/* =========================================
   NEW CHAT
========================================= */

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


/* =========================================
   NOTIFICATIONS
========================================= */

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


/* =========================================
   TOAST MESSAGE
========================================= */

function showToast(message) {

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(function () {

        toast.classList.remove("show");

    }, 3000);

}


/* =========================================
   ESCAPE KEY
========================================= */

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {
        closeSidebar();
    }

});


/* =========================================
   INITIAL PAGE LOAD
========================================= */

// Sidebar starts closed.

closeSidebar();

// Chat scroll starts at bottom.

scrollChatToBottom();
