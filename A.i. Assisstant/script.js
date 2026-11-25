
/* =========================================
   MEDI AI - BEFORE LOGIN
   FULL REPLACEMENT SCRIPT
   SINHALA UNICODE FIX
========================================= */

/* =========================================
   CORRECT SINHALA UNICODE
========================================= */

function correctSinhalaText(message) {
    let text = String(message ?? "").normalize("NFC");

    // Keep U+200D for Sinhala Yanshaya and Rakaranshaya.
    // Remove only unwanted invisible characters.
    text = text.replace(
        /[\u200B\uFEFF\u202A-\u202E\u2066-\u2069]/g,
        ""
    );

    // Correct known Sinhala Unicode spelling variants.
    const corrections = [
        [/සෞඛ්\u200C?ය/g, "සෞඛ්\u200Dය"],
        [/සව්ක්‍ය|සවුක්‍ය|සෞක්‍ය/g, "සෞඛ්\u200Dය"],
        [/ප්\u200C?රමාණ/g, "ප්\u200Dරමාණ"],
        [/වෛද්\u200C?ය/g, "වෛද්\u200Dය"],
        [/ව්\u200C?යායාම/g, "ව්\u200Dයායාම"],
        [/ක්\u200C?රියාකාරකම්/g, "ක්\u200Dරියාකාරකම්"]
    ];

    corrections.forEach(([pattern, replacement]) => {
        text = text.replace(pattern, replacement);
    });

    return text;
}

/* =========================================
   CLEAN AI RESPONSE
========================================= */

function cleanAIAnswer(message) {
    let text = String(message ?? "");

    // Remove fenced code markers.
    text = text.replace(/```[\w-]*\n?/g, "");
    text = text.replace(/```/g, "");

    // Markdown links: keep the visible label.
    text = text.replace(
        /\[([^\]]+)\]\([^)]+\)/g,
        "$1"
    );

    // Remove Markdown headings.
    text = text.replace(/^\s*#{1,6}\s*/gm, "");

    // Numbered headings with bold formatting.
    text = text.replace(
        /^(\s*\d+[.)]\s*)\*\*(.+?)\*\*\s*[:：]?\s*/gm,
        (_, number, heading) =>
            number +
            heading.replace(/[:：]\s*$/, "") +
            " - "
    );

    // Numbered headings without bold formatting.
    text = text.replace(
        /^(\s*\d+[.)]\s*)([^:\n]{3,90})[:：]\s*/gm,
        (_, number, heading) =>
            number + heading.trim() + " - "
    );

    // Remove remaining Markdown symbols.
    text = text.replace(/\*\*/g, "");
    text = text.replace(/[*_`~]/g, "");

    // Remove decorative list markers.
    text = text.replace(/^\s*[•●▪]\s*/gm, "");

    // Correct Sinhala Unicode.
    text = correctSinhalaText(text);

    // Remove excessive spaces but preserve line breaks.
    text = text.replace(/[ \t]+/g, " ");
    text = text.replace(/\n{3,}/g, "\n\n");

    return text.trim();
}

// Allow voice-chat.js to use the same cleaning function.
window.cleanAIAnswer = cleanAIAnswer;

/* =========================================
   SELECT SUGGESTED QUESTION
========================================= */

function selectQuestion(button) {
    const questionElement =
        button.querySelector(".question-text");

    let question;

    if (questionElement) {
        question = questionElement.innerText.trim();
    } else {
        question = button.innerText
            .replace("◉", "")
            .replace("›", "")
            .trim();
    }

    const input =
        document.getElementById("questionInput");

    if (input) {
        input.value = question;
        input.focus();
    }
}

/* =========================================
   SEND QUESTION
========================================= */

let beforeLoginSending = false;

async function sendQuestion() {
    if (beforeLoginSending) return;

    const input =
        document.getElementById("questionInput");

    if (!input) return;

    const question = input.value.trim();

    if (question === "") {
        alert("Please enter a health question.");
        return;
    }

    /* PRIVATE QUESTIONS */

    const privateKeywords = [
        "my lab report",
        "my blood test",
        "my medical report",
        "my health history",
        "my appointment",
        "my medication",
        "my medications",
        "my previous report",
        "my previous reports",
        "analyse my report",
        "analyze my report"
    ];

    const lowerQuestion = question.toLowerCase();

    const needsLogin = privateKeywords.some(keyword =>
        lowerQuestion.includes(keyword)
    );

    if (needsLogin) {
        alert(
            "Please log in to access your personal medical information."
        );
        return;
    }

    /* SHOW USER QUESTION */

    addMessage(question, "user");
    input.value = "";

    beforeLoginSending = true;

    const sendButton =
        document.getElementById("sendButton") ||
        document.querySelector(".send-btn");

    if (sendButton) {
        sendButton.disabled = true;
        sendButton.style.opacity = "0.6";
        sendButton.style.cursor = "wait";
    }

    /* THINKING MESSAGE */

    const thinkingMessage = addMessage(
        "Medi AI is thinking...",
        "ai",
        true
    );

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                question: question
            })
        });

        const data = await response.json();

        if (thinkingMessage) {
            thinkingMessage.remove();
        }

        if (!response.ok) {
            throw new Error(
                data.error || "Something went wrong."
            );
        }

        /* SHOW CLEAN AI ANSWER */

        addMessage(
            data.answer || "No answer was returned.",
            "ai"
        );

    } catch (error) {
        console.error("Medi AI Error:", error);

        if (thinkingMessage) {
            thinkingMessage.remove();
        }

        addMessage(
            "Sorry, I couldn't connect to Medi AI right now. Please try again.",
            "ai"
        );

    } finally {
        beforeLoginSending = false;

        if (sendButton) {
            sendButton.disabled = false;
            sendButton.style.opacity = "1";
            sendButton.style.cursor = "pointer";
        }
    }
}

/* =========================================
   ADD CHAT MESSAGE
========================================= */

function addMessage(message, sender, pending = false) {

    let messagesContainer =
        document.getElementById("chatMessages");

    if (!messagesContainer) {
        messagesContainer = document.createElement("div");
        messagesContainer.id = "chatMessages";

        messagesContainer.style.width = "100%";
        messagesContainer.style.marginBottom = "10px";

        const chatBox =
            document.querySelector(".chat-box");

        if (chatBox) {
            const inputArea =
                chatBox.querySelector(".input-area");

            if (inputArea) {
                chatBox.insertBefore(
                    messagesContainer,
                    inputArea
                );
            } else {
                chatBox.prepend(messagesContainer);
            }
        }
    }

    const messageElement =
        document.createElement("div");

    messageElement.className =
        `chat-message ${sender}`;

    const text = document.createElement("div");
    text.className = "message-text";

    // Clean only completed AI replies.
    text.textContent =
        sender === "ai" && !pending
            ? cleanAIAnswer(message)
            : String(message);

    // Preserve numbering and line breaks.
    text.style.whiteSpace = "pre-wrap";

    messageElement.appendChild(text);
    messagesContainer.appendChild(messageElement);

    requestAnimationFrame(() => {
        messageElement.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    });

    return messageElement;
}

// Keep the function accessible to voice-chat.js.
window.addMessage = addMessage;

/* =========================================
   BEFORE LOGIN FILE ATTACHMENT
========================================= */

function showLoginRequired() {
    alert("You have to login to upload a file.");
}

function openFilePicker() {
    showLoginRequired();
}

function attachFile() {
    showLoginRequired();
}

/* =========================================
   ENTER KEY + FILE BUTTON
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const input =
        document.getElementById("questionInput");

    if (input) {
        input.addEventListener("keydown", event => {
            if (
                event.key === "Enter" &&
                !event.shiftKey
            ) {
                event.preventDefault();
                sendQuestion();
            }
        });
    }

    const fileInput =
        document.getElementById("fileInput");

    if (fileInput) {
        fileInput.addEventListener("click", event => {
            event.preventDefault();
            showLoginRequired();
        });

        fileInput.addEventListener("change", function () {
            this.value = "";
        });
    }

    // Common attachment button class names.
    const attachButtons = document.querySelectorAll(
        ".attach-btn, .file-btn, .attachment-btn"
    );

    attachButtons.forEach(button => {
        button.addEventListener("click", event => {
            event.preventDefault();
            event.stopImmediatePropagation();
            showLoginRequired();
        }, true);
    });
});

/* =========================================
   BACK BUTTON
========================================= */

function goBack() {
    window.history.back();
}
