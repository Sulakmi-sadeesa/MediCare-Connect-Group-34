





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

}






function getAIUnavailableMessage() {
    return "Medi AI service is not connected yet.";
}




function sendMessage() {

    const question = messageInput.value.trim();

    if (!question && !selectedFile) {

        showToast("Please type a message.");

        return;

    }


    if (selectedFile) {

        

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

        response = "File upload is not available.";

    } else {

        response = getAIUnavailableMessage(question);

    }


    

    setTimeout(function () {

        addMessage(response, "assistant");

    }, 450);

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

    showToast("No notifications to clear.");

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
