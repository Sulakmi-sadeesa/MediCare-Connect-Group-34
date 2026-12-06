/* MEDICARE CONNECT - MEDI AI CHAT */

document.addEventListener("DOMContentLoaded", function () {

    "use strict";

    const chatMessages = document.getElementById("chatMessages");
    const messageInput = document.getElementById("messageInput");
    const sendButton = document.getElementById("sendButton");
    const newChatButton = document.getElementById("newChatButton");

    const attachButton = document.getElementById("attachButton");
    const fileInput = document.getElementById("fileInput");
    const attachmentPreview = document.getElementById("attachmentPreview");
    const attachmentName = document.getElementById("attachmentName");
    const removeAttachment = document.getElementById("removeAttachment");

    const aiConsent = document.getElementById("aiConsent");
    const voiceLanguage = document.getElementById("voiceLanguage");
    const voiceResponse = document.getElementById("voiceResponse");

    const toast = document.getElementById("toast");

    let isSending = false;
    let toastTimer;
    let activeController = null;
    let chatVersion = 0;

    if (
        !chatMessages ||
        !messageInput ||
        !sendButton ||
        !aiConsent
    ) {
        return;
    }


    /* TOAST MESSAGE */

    function showToast(message) {

        if (!toast) return;

        clearTimeout(toastTimer);

        toast.textContent = message;

        toast.classList.add("show");

        toastTimer = setTimeout(function () {

            toast.classList.remove("show");

        }, 3500);

    }


    /* SCROLL CHAT */

    function scrollToBottom() {

        chatMessages.scrollTop =
            chatMessages.scrollHeight;

    }


    /* MESSAGE TIME */

    function getCurrentTime() {

        return new Date().toLocaleTimeString([], {

            hour: "2-digit",

            minute: "2-digit"

        });

    }


    /* ADD CHAT MESSAGE */

    function addMessage(text, type = "assistant") {

        const message = document.createElement("div");

        message.classList.add("message");

        message.classList.add(

            type === "user"

                ? "user-message"

                : "assistant-message"

        );

        if (type === "error") {

            message.classList.add("error-message");

        }


        /* MESSAGE ICON */

        const icon = document.createElement("div");

        icon.className = "message-icon";

        const iconElement = document.createElement("i");

        iconElement.className =

            type === "user"

                ? "fa-solid fa-user"

                : "fa-solid fa-robot";

        icon.appendChild(iconElement);


        /* MESSAGE CONTENT */

        const content = document.createElement("div");

        content.className = "message-content";

        const bubble = document.createElement("div");

        bubble.className = "message-bubble";

        // Prevent HTML injection.

        bubble.textContent = text;


        /* MESSAGE TIMESTAMP */

        const time = document.createElement("span");

        time.className = "message-time";

        time.textContent =

            (type === "user" ? "You" : "Medi AI")

            + " • " + getCurrentTime();


        content.appendChild(bubble);

        content.appendChild(time);

        message.appendChild(icon);

        message.appendChild(content);

        chatMessages.appendChild(message);

        scrollToBottom();

        return message;

    }


    /* TYPING INDICATOR */

    function showTypingIndicator() {

        const message = addMessage("");

        message.id = "typingMessage";

        const bubble =
            message.querySelector(".message-bubble");

        const indicator =
            document.createElement("div");

        indicator.className = "typing-indicator";

        indicator.setAttribute(

            "aria-label",

            "Medi AI is responding"

        );

        for (let i = 0; i < 3; i++) {

            indicator.appendChild(

                document.createElement("span")

            );

        }

        bubble.appendChild(indicator);

        scrollToBottom();

        return message;

    }


    /* AUTO RESIZE TEXTAREA */

    function resizeInput() {

        messageInput.style.height = "auto";

        messageInput.style.height =

            Math.min(

                messageInput.scrollHeight,

                120

            ) + "px";

    }

    messageInput.addEventListener(

        "input",

        resizeInput

    );


    /* UPDATE SENDING STATE */

    function setSendingState(sending) {

        isSending = sending;

        sendButton.disabled = sending;

        sendButton.setAttribute(

            "aria-busy",

            String(sending)

        );

    }


    /* BASIC PRIVACY VALIDATION */

    function containsPersonalInformation(question) {

        const emailPattern =
            /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

        const nicPattern =
            /\b(?:\d{9}[vVxX]|\d{12})\b/;

        const phonePattern =
            /(?:\+94|0)7\d{8}\b/;

        return (

            emailPattern.test(question) ||

            nicPattern.test(question) ||

            phonePattern.test(question)

        );

    }


    /* SEND MESSAGE */

    async function sendMessage() {

        if (isSending) return;

        const question = messageInput.value.trim();


        /* EMPTY MESSAGE VALIDATION */

        if (!question) {

            showToast(

                "Please enter a health question."

            );

            messageInput.focus();

            return;

        }


        /* AI CONSENT VALIDATION */

        if (!aiConsent.checked) {

            showToast(

                "Please accept the AI consent before sending."

            );

            aiConsent.focus();

            return;

        }


        /* QUESTION LENGTH VALIDATION */

        if (question.length > 2000) {

            showToast(

                "Please keep your question within 2000 characters."

            );

            return;

        }


        /* ATTACHMENT VALIDATION */

        if (fileInput?.files?.length > 0) {

            showToast(

                "Attachments are not supported. Please remove the file before sending."

            );

            return;

        }


        /* PERSONAL INFORMATION VALIDATION */

        if (containsPersonalInformation(question)) {

            showToast(

                "Please remove personal identifiers before sending."

            );

            return;

        }


        /* CHECK AI API */

        if (

            !window.MediAI ||

            typeof window.MediAI.ask !== "function"

        ) {

            showToast(

                "AI API configuration is missing."

            );

            return;

        }


        /* STOP PREVIOUS VOICE ACTIVITIES */

        if (window.MediAIVoice) {

            window.MediAIVoice.stop();

        }


        /* PREPARE REQUEST */

        setSendingState(true);

        const currentVersion = chatVersion;

        const controller = new AbortController();

        activeController = controller;

        const selectedLanguage =

            voiceLanguage?.value || "en-US";


        /* DISPLAY USER MESSAGE */

        addMessage(question, "user");

        messageInput.value = "";

        resizeInput();


        /* SHOW TYPING INDICATOR */

        const typingMessage =

            showTypingIndicator();


        /* CONNECT TO AI BACKEND */

        try {

            const response = await window.MediAI.ask(

                question,

                {

                    consent: true,

                    language: selectedLanguage,

                    signal: controller.signal

                }

            );


            /* IGNORE CANCELLED OR OLD RESPONSES */

            if (

                currentVersion !== chatVersion ||

                controller.signal.aborted

            ) {

                return;

            }


            /* DISPLAY AI RESPONSE */

            typingMessage.remove();

            addMessage(response, "assistant");


            /* AI VOICE RESPONSE */

            if (

                voiceResponse?.checked &&

                aiConsent.checked &&

                window.MediAIVoice

            ) {

                window.MediAIVoice.speak(

                    response,

                    selectedLanguage

                );

            }


        } catch (error) {

            if (

                currentVersion !== chatVersion ||

                controller.signal.aborted

            ) {

                return;

            }

            typingMessage.remove();

            addMessage(

                error.message ||

                "Unable to connect to Medi AI. Please try again.",

                "error"

            );


        } finally {

            if (currentVersion === chatVersion) {

                typingMessage.remove();

                setSendingState(false);

                activeController = null;

                messageInput.focus();

            }

        }

    }


    /* SEND BUTTON */

    sendButton.addEventListener(

        "click",

        function (event) {

            event.preventDefault();

            sendMessage();

        }

    );


    /* ENTER KEY TO SEND */

    messageInput.addEventListener(

        "keydown",

        function (event) {

            if (

                event.key === "Enter" &&

                !event.shiftKey &&

                !event.isComposing

            ) {

                event.preventDefault();

                sendMessage();

            }

        }

    );


    /* SUGGESTED QUESTIONS */

    document.querySelectorAll(".suggestion")

        .forEach(function (button) {

            button.addEventListener(

                "click",

                function () {

                    messageInput.value =

                        button.dataset.question || "";

                    resizeInput();

                    messageInput.focus();

                }

            );

        });


    /* CANCEL ACTIVE AI REQUEST */

    function cancelActiveRequest() {

        chatVersion++;

        if (activeController) {

            activeController.abort();

            activeController = null;

        }

        document.getElementById(

            "typingMessage"

        )?.remove();

        setSendingState(false);

    }


    /* NEW CHAT */

    newChatButton?.addEventListener(

        "click",

        function () {

            /* CANCEL ACTIVE REQUEST */

            cancelActiveRequest();


            /* STOP VOICE RECORDING AND RESPONSE */

            if (window.MediAIVoice) {

                window.MediAIVoice.stop();

            }


            /* RESET CHAT */

            chatMessages.replaceChildren();

            messageInput.value = "";

            clearAttachment();

            resizeInput();


            /* WELCOME MESSAGE */

            addMessage(

                "Hello! I'm Medi AI, your virtual health assistant. How can I help you today?",

                "assistant"

            );

            messageInput.focus();

            showToast("New chat started.");

        }

    );


    /* AI CONSENT WITHDRAWAL */

    aiConsent.addEventListener(

        "change",

        function () {

            if (!aiConsent.checked) {

                cancelActiveRequest();

                if (window.MediAIVoice) {

                    window.MediAIVoice.stop();

                }

                showToast(

                    "AI consent withdrawn."

                );

            }

        }

    );


    /* FILE ATTACHMENT BUTTON */

    attachButton?.addEventListener(

        "click",

        function () {

            fileInput?.click();

        }

    );


    /* FILE SELECTION */

    fileInput?.addEventListener(

        "change",

        function () {

            const file = fileInput.files[0];

            if (!file) {

                clearAttachment();

                return;

            }


            /* FILE TYPE VALIDATION */

            const allowedExtensions =

                /\.(pdf|png|jpe?g)$/i;

            if (!allowedExtensions.test(file.name)) {

                showToast(

                    "Only PDF, PNG and JPG files are allowed."

                );

                clearAttachment();

                return;

            }


            /* FILE SIZE VALIDATION */

            if (file.size > 10 * 1024 * 1024) {

                showToast(

                    "File size must be 10 MB or less."

                );

                clearAttachment();

                return;

            }


            /* DISPLAY ATTACHMENT PREVIEW */

            if (attachmentName) {

                attachmentName.textContent = file.name;

            }

            if (attachmentPreview) {

                attachmentPreview.hidden = false;

            }

            showToast(

                "File selected locally. AI file analysis is not connected."

            );

        }

    );


    /* CLEAR ATTACHMENT */

    function clearAttachment() {

        if (fileInput) {

            fileInput.value = "";

        }

        if (attachmentName) {

            attachmentName.textContent = "";

        }

        if (attachmentPreview) {

            attachmentPreview.hidden = true;

        }

    }

    removeAttachment?.addEventListener(

        "click",

        clearAttachment

    );


    /* DAILY HEALTH TIPS */

    const healthTips = [

        "Regular physical activity, adequate sleep, and a balanced diet can support your overall health.",

        "Drink water regularly throughout the day, unless your healthcare professional has advised fluid restrictions.",

        "Maintain a consistent sleep schedule to support your physical and mental wellbeing.",

        "Include a variety of fruits, vegetables and whole grains in your daily meals.",

        "Attend recommended health checkups and discuss persistent symptoms with your doctor."

    ];


    const tipDescription =

        document.getElementById("tipDescription");

    const tipButtons =

        document.querySelectorAll("#tipDots button");


    /* HEALTH TIP NAVIGATION */

    tipButtons.forEach(function (button) {

        button.addEventListener(

            "click",

            function () {

                const index = Number(

                    button.dataset.tip

                );

                if (

                    !healthTips[index] ||

                    !tipDescription

                ) {

                    return;

                }

                tipDescription.textContent =

                    healthTips[index];

                tipButtons.forEach(function (dot) {

                    dot.classList.remove("active");

                });

                button.classList.add("active");

            }

        );

    });


    /* PAGE EXIT CLEANUP */

    window.addEventListener(

        "pagehide",

        function () {

            cancelActiveRequest();

            if (window.MediAIVoice) {

                window.MediAIVoice.stop();

            }

        }

    );


    /* INITIALIZE CHAT */

    setSendingState(false);

    resizeInput();

    scrollToBottom();

});