/*  BACK BUTTON  */

let isSending = false;

function goBack() {

    if (window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = "index.html";
    }

}


/*  SELECT SUGGESTED QUESTION  */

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


/*  AUTO RESIZE TEXTAREA  */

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


/*  DISPLAY CHAT MESSAGE  */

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

/*  SEND QUESTION  */

async function sendQuestion() {
    if (isSending) {
        return;
    }

    const input =
        document.getElementById("questionInput");

    if (!input) {
        return;
    }

    const question = input.value.trim();

    if (question === "") {

        alert("Please enter your health question.");

        input.focus();

        return;
    }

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
    if (privateKeywords.some(keyword =>
        question.toLowerCase().includes(keyword)
    )) {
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
    const consent = document.getElementById("aiConsent");
    if (!consent || !consent.checked) {
        addMessage(
            "Please confirm the external AI privacy notice before sending.",
            "bot"
        );
        return;
    }

    addMessage(question, "user");
    input.value = "";
    resizeTextarea();
    const sendButton = document.querySelector(".send-btn");
    const pending = addMessage("Medi AI is thinking...", "bot");
    isSending = true;
    if (sendButton) sendButton.disabled = true;
    try {
        const answer = await window.MediAI.ask(question);
        pending.remove();
        addMessage(answer, "bot");
        window.MediAI.speak(answer);
    } catch (error) {
        pending.remove();
        addMessage(
            error.message || "Medi AI is unavailable. Please try again later.",
            "bot"
        );
    } finally {
        isSending = false;
        if (sendButton) sendButton.disabled = false;
        input.focus();
    }

}


/*  FILE ATTACHMENT  */

function attachFile() {

    const fileInput =
        document.getElementById("fileInput");

    if (fileInput) {
        fileInput.click();
    }

}


/*  INITIALIZE MEDI AI  */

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

                    selectedFile.hidden = true;

                    return;
                }

                // Maximum size: 10 MB.
                const maxSize = 10 * 1024 * 1024;

                if (file.size > maxSize) {

                    alert(
                        "Please select a file smaller than 10 MB."
                    );

                    fileInput.value = "";

                    selectedFile.hidden = true;

                    return;
                }

                const allowedTypes = [
                    "application/pdf",
                    "image/png",
                    "image/jpeg"
                ];

                if (!allowedTypes.includes(file.type)) {

                    alert(
                        "Only PDF, PNG and JPG files are allowed."
                    );

                    fileInput.value = "";

                    selectedFile.hidden = true;

                    return;
                }

                selectedFile.textContent =
                    "📎 Selected file: " +
                    file.name +
                    " (Demo only — not uploaded)";

                selectedFile.hidden = false;

            }
        );
    }

}


/*  START  */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeMediAI,
        { once: true }
    );

} else {

    initializeMediAI();

}
