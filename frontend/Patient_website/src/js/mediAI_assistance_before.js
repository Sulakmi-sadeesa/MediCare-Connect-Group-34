/* MEDICARE CONNECT - BEFORE LOGIN MEDI AI */

let isSending = false;


/* BACK BUTTON */

function goBack() {

    if (window.history.length > 1) {

        window.history.back();

    } else {

        window.location.href = "index.html";

    }

}


/* SELECT SUGGESTED QUESTION */

function selectQuestion(button) {

    const questionText =
        button.querySelector(".question-text");

    const input =
        document.getElementById("questionInput");

    if (!questionText || !input) {
        return;
    }

    input.value = questionText.textContent.trim();

    input.focus();

    resizeTextarea();

}


/* AUTO RESIZE TEXTAREA */

function resizeTextarea() {

    const input =
        document.getElementById("questionInput");

    if (!input) {
        return;
    }

    input.style.height = "auto";

    input.style.height =
        Math.min(input.scrollHeight, 130) + "px";

}


/* DISPLAY CHAT MESSAGE */

function addMessage(text, sender) {

    const chatBox =
        document.getElementById("chatMessages");

    if (!chatBox) {
        return;
    }

    const message =
        document.createElement("div");

    message.classList.add("message");

    if (sender === "user") {

        message.classList.add("user-message");

    } else {

        message.classList.add("bot-message");

    }

    // Prevent HTML injection.
    message.textContent = text;

    chatBox.appendChild(message);

    chatBox.classList.add("has-messages");

    chatBox.scrollTop = chatBox.scrollHeight;

    return message;

}


/* UPDATE SEND BUTTON STATE */

function setSendingState(sending) {

    isSending = sending;

    const sendButton =
        document.getElementById("sendButton") ||
        document.querySelector(".send-btn");

    if (sendButton) {

        sendButton.disabled = sending;

        sendButton.setAttribute(
            "aria-busy",
            String(sending)
        );

    }

}


/* BASIC PERSONAL INFORMATION VALIDATION */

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


/* CONNECT TO MEDI AI BACKEND */

async function getAIResponse(question) {

    if (
        !window.MediAI ||
        typeof window.MediAI.ask !== "function"
    ) {

        throw new Error(
            "Medi AI service is not configured."
        );

    }

    return await window.MediAI.ask(

        question,

        {

            consent: true,

            language: "en-US"

        }

    );

}


/* SEND QUESTION */

async function sendQuestion() {

    if (isSending) {
        return;
    }

    const input =
        document.getElementById("questionInput");

    const consent =
        document.getElementById("aiConsent");

    const fileInput =
        document.getElementById("fileInput");

    if (!input) {
        return;
    }

    const question = input.value.trim();


    /* EMPTY QUESTION VALIDATION */

    if (!question) {

        alert("Please enter your health question.");

        input.focus();

        return;

    }


    /* AI CONSENT VALIDATION */

    if (!consent || !consent.checked) {

        addMessage(

            "Please confirm the external AI privacy notice before sending.",

            "bot"

        );

        consent?.focus();

        return;

    }


    /* QUESTION LENGTH VALIDATION */

    if (question.length > 2000) {

        addMessage(

            "Please keep your question within 2000 characters.",

            "bot"

        );

        return;

    }


    /* PERSONAL INFORMATION VALIDATION */

    if (containsPersonalInformation(question)) {

        addMessage(

            "Please remove personal identifiers before sending.",

            "bot"

        );

        return;

    }


    /* ATTACHMENT VALIDATION */

    if (fileInput?.files?.length > 0) {

        addMessage(

            "File analysis is not currently supported. Please remove the attachment before sending.",

            "bot"

        );

        return;

    }


    /* RESTRICT PERSONAL CLINIC RECORD REQUESTS */

    const privateKeywords = [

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

    if (

        privateKeywords.some(keyword =>

            question.toLowerCase().includes(keyword)

        )

    ) {

        addMessage(question, "user");

        addMessage(

            "Personal clinic records are not connected to this assistant. " +
            "Please use your signed-in records pages or contact the clinic.",

            "bot"

        );

        input.value = "";

        resizeTextarea();

        return;

    }


    /* START AI REQUEST */

    setSendingState(true);

    addMessage(question, "user");

    input.value = "";

    resizeTextarea();


    /* DISPLAY LOADING MESSAGE */

    const loadingMessage = addMessage(

        "Medi AI is thinking...",

        "bot"

    );


    try {

        /* GET REAL GEMINI AI RESPONSE */

        const answer =
            await getAIResponse(question);


        /* REMOVE LOADING MESSAGE */

        loadingMessage?.remove();


        /* DISPLAY AI RESPONSE */

        if (consent.checked) {

            addMessage(answer, "bot");

        }

    } catch (error) {

        loadingMessage?.remove();

        if (consent.checked) {

            addMessage(

                error.message ||
                "Medi AI is temporarily unavailable. Please try again.",

                "bot"

            );

        }

    } finally {

        setSendingState(false);

        input.focus();

    }

}


/* FILE ATTACHMENT */

function attachFile() {

    const fileInput =
        document.getElementById("fileInput");

    if (fileInput) {

        fileInput.click();

    }

}


/* REMOVE SELECTED FILE */

function clearAttachment() {

    const fileInput =
        document.getElementById("fileInput");

    const selectedFile =
        document.getElementById("selectedFile");

    if (fileInput) {

        fileInput.value = "";

    }

    if (selectedFile) {

        selectedFile.replaceChildren();

        selectedFile.hidden = true;

    }

}


/* INITIALIZE MEDI AI */

function initializeMediAI() {

    const questionInput =
        document.getElementById("questionInput");

    const fileInput =
        document.getElementById("fileInput");

    const selectedFile =
        document.getElementById("selectedFile");


    /* TEXTAREA AUTO RESIZE */

    if (questionInput) {

        questionInput.addEventListener(

            "input",

            resizeTextarea

        );


        /* SEND WITH ENTER */

        questionInput.addEventListener(

            "keydown",

            function (event) {

                if (

                    event.key === "Enter" &&

                    !event.shiftKey &&

                    !event.isComposing

                ) {

                    event.preventDefault();

                    sendQuestion();

                }

            }

        );

    }


    /* FILE ATTACHMENT VALIDATION */

    if (fileInput && selectedFile) {

        fileInput.addEventListener(

            "change",

            function () {

                const file = fileInput.files[0];

                if (!file) {

                    clearAttachment();

                    return;

                }


                /* MAXIMUM FILE SIZE: 10 MB */

                const maxSize =
                    10 * 1024 * 1024;

                if (file.size > maxSize) {

                    alert(

                        "Please select a file smaller than 10 MB."

                    );

                    clearAttachment();

                    return;

                }


                /* ALLOWED FILE TYPES */

                const allowedTypes = [

                    "application/pdf",

                    "image/png",

                    "image/jpeg"

                ];

                if (!allowedTypes.includes(file.type)) {

                    alert(

                        "Only PDF, PNG and JPG files are allowed."

                    );

                    clearAttachment();

                    return;

                }


                /* DISPLAY SELECTED FILE */

                selectedFile.replaceChildren();

                const fileName =
                    document.createElement("span");

                fileName.textContent =

                    "📎 Selected file: " +

                    file.name +

                    " (not uploaded) ";


                /* REMOVE FILE BUTTON */

                const removeButton =
                    document.createElement("button");

                removeButton.type = "button";

                removeButton.textContent = "✕";

                removeButton.className =
                    "remove-file-btn";

                removeButton.setAttribute(

                    "aria-label",

                    "Remove selected file"

                );

                removeButton.addEventListener(

                    "click",

                    clearAttachment

                );

                selectedFile.appendChild(fileName);

                selectedFile.appendChild(removeButton);

                selectedFile.hidden = false;

            }

        );

    }


    /* INITIAL STATE */

    setSendingState(false);

    resizeTextarea();

}


/* START */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeMediAI,

        { once: true }

    );

} else {

    initializeMediAI();

}