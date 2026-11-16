
/*  MEDICARE CONNECT - MEDI AI Shared Navbar and Mobile Navigation are handled by components.js.  */


/*  BACK BUTTON  */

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

}


/*  DEMO AI RESPONSES  */

function getAIResponse(question) {

    const text = question.toLowerCase();

    if (text.includes("dengue")) {

        return (
            "Common symptoms of dengue include " +
            "high fever, headache, pain behind the eyes, " +
            "muscle and joint pain, nausea, and rash. " +
            "If you suspect dengue, seek medical assessment. " +
            "Severe abdominal pain, persistent vomiting, " +
            "bleeding, or unusual drowsiness require " +
            "urgent medical attention."
        );

    }

    if (text.includes("blood pressure")) {

        return (
            "To manage blood pressure, reduce excess salt, " +
            "exercise regularly, maintain a healthy diet, " +
            "avoid smoking, and monitor your blood pressure. " +
            "Take prescribed medication as directed " +
            "and consult your doctor for personalized care."
        );

    }

    if (text.includes("sore throat")) {

        return (
            "For a mild sore throat, drink fluids, rest, " +
            "and try warm salt-water gargles. " +
            "Seek medical attention if symptoms are severe, " +
            "persistent, or accompanied by difficulty swallowing. " +
            "Difficulty breathing requires emergency care."
        );

    }

    if (text.includes("check-up")) {

        return (
            "The frequency of health check-ups depends " +
            "on your age, medical history, risk factors, " +
            "and existing conditions. A healthcare professional " +
            "can recommend a suitable screening schedule."
        );

    }

    if (text.includes("paracetamol")) {

        return (
            "Paracetamol is generally well tolerated " +
            "when used as directed. Possible side effects " +
            "include allergic reactions. Taking too much " +
            "can cause serious liver damage. " +
            "Follow the recommended dosage and seek urgent " +
            "medical advice if an overdose is suspected."
        );

    }

    return (
        "Thank you for your question. " +
        "This is a demonstration of Medi AI Assistant. " +
        "For accurate, personalized medical guidance, " +
        "please consult a qualified healthcare professional."
    );

}


/*  SEND QUESTION  */

function sendQuestion() {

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

    // Display user question.
    addMessage(question, "user");

    // Clear textarea.
    input.value = "";

    resizeTextarea();

    // Display demonstration response.
    const answer = getAIResponse(question);

    addMessage(answer, "bot");

    input.focus();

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
