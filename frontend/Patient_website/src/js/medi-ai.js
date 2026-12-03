
/* =========================================
   MEDI AI - AFTER LOGIN
   FULL REPLACEMENT SCRIPT
========================================= */

/* =========================================
   ELEMENTS
========================================= */

const chatMessages =
    document.getElementById("chatMessages");

const questionInput =
    document.getElementById("questionInput");

const sendButton =
    document.getElementById("sendButton");

const fileInput =
    document.getElementById("fileInput");

const fileNotice =
    document.getElementById("fileNotice");

const MEDI_AI_API_BASE_URL =
    window.MEDI_AI_API_BASE_URL || "http://localhost:3000";
const patientToken =
    sessionStorage.getItem("medicare_token") ||
    localStorage.getItem("medicare_token");
const storedPatientUser =
    sessionStorage.getItem("medicare_user") ||
    localStorage.getItem("medicare_user");

let patientRole = null;
try {
    patientRole = JSON.parse(storedPatientUser || "null")?.role || null;
} catch {
    patientRole = null;
}

if (!patientToken || patientRole !== "PATIENT") {
    window.location.replace("login.html");
}

let isSending = false;

/* =========================================
   CLEAN AI RESPONSE
========================================= */

function cleanAIAnswer(message) {
    let text = String(message ?? "");

    // Remove code block markers
    text = text.replace(/```[\w-]*\n?/g, "");

    // Keep Markdown link labels
    text = text.replace(
        /\[([^\]]+)\]\([^)]+\)/g,
        "$1"
    );

    // Remove heading markers
    text = text.replace(/^\s*#{1,6}\s*/gm, "");

    // 1. **Heading:** Description
    // becomes 1. Heading - Description
    text = text.replace(
        /^(\s*\d+[.)]\s*)\*\*(.+?)\*\*\s*[:：]?\s*/gm,
        (_, number, heading) =>
            number + heading.replace(/[:：]\s*$/, "") + " - "
    );

    // 1. Heading: Description
    // becomes 1. Heading - Description
    text = text.replace(
        /^(\s*\d+[.)]\s*)([^:\n]{3,90})[:：]\s*/gm,
        (_, number, heading) =>
            number + heading.trim() + " - "
    );

    // Remove remaining Markdown symbols
    text = text.replace(/\*\*/g, "");
    text = text.replace(/[*_`~]/g, "");

    // Remove decorative bullet markers
    text = text.replace(/^\s*[•●▪]\s*/gm, "");

    // Remove invisible formatting characters
    text = text.replace(
        /[\u200B-\u200D\uFEFF\u202A-\u202E\u2066-\u2069]/g,
        ""
    );

    // Preserve line breaks
    text = text.replace(/[ \t]+/g, " ");
    text = text.replace(/\n{3,}/g, "\n\n");

    return text.trim();
}

/* =========================================
   SELECT SUGGESTED QUESTION
========================================= */

function selectQuestion(button) {
    if (!questionInput) return;

    const questionElement =
        button.querySelector(".question-text");

    questionInput.value = questionElement
        ? questionElement.innerText.trim()
        : button.innerText
            .replace("◉", "")
            .replace("›", "")
            .trim();

    questionInput.focus();
    questionInput.dispatchEvent(
        new Event("input", { bubbles: true })
    );
}

/* =========================================
   GET CURRENT TIME
========================================= */

function getCurrentTime() {
    return new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });
}

/* =========================================
   SCROLL CHAT TO BOTTOM
========================================= */

function scrollChatToBottom() {
    if (!chatMessages) return;

    chatMessages.scrollTop =
        chatMessages.scrollHeight;
}

/* =========================================
   ADD MESSAGE
========================================= */

function addMessage(message, sender, pending = false) {
    if (!chatMessages) return null;

    const row = document.createElement("div");

    row.className = "message-row " + sender;

    if (pending) {
        row.classList.add("pending");
    }

    // Avatar
    const avatar = document.createElement("div");
    avatar.className = "message-avatar " + sender;
    avatar.textContent = sender === "user" ? "●" : "✚";

    // Message content
    const content = document.createElement("div");
    content.className = "message-content";

    // Message bubble
    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    // Clean AI text without changing user messages
    bubble.textContent =
        sender === "ai" && !pending
            ? cleanAIAnswer(message)
            : String(message);

    // Keep numbered tips on separate lines
    bubble.style.whiteSpace = "pre-wrap";

    // Time
    const time = document.createElement("div");
    time.className = "message-time";
    time.textContent = getCurrentTime();

    content.appendChild(bubble);
    content.appendChild(time);

    row.appendChild(avatar);
    row.appendChild(content);

    chatMessages.appendChild(row);

    requestAnimationFrame(scrollChatToBottom);

    return row;
}

async function sendDataQuestion(question) {
    isSending = true;
    if (sendButton) sendButton.disabled = true;

    addMessage(question, "user");
    questionInput.value = "";
    questionInput.style.height = "32px";

    const loadingMessage = addMessage(
        "Medi AI is checking your clinic information...",
        "ai",
        true
    );
    const dataIntent = window.MediAIData.detectIntent(question);

    try {
        const answer = await window.MediAIData.answerQuestion(
            question,
            patientToken
        );
        if (loadingMessage) loadingMessage.remove();
        addMessage(answer || "The clinic did not return this information.", "ai");
    } catch (error) {
        if (loadingMessage) loadingMessage.remove();
        const answer = error.status === 401
            ? "Your sign-in has expired. Please sign in again to view patient information."
            : error.status === 403
                ? "You must be signed in as a patient to view this information."
                : error.status === 400 && dataIntent?.type === "availability"
                    ? "That date or search range is invalid or in the past. Please ask about today or a future date within the next week."
                : "I could not retrieve current clinic information. Please try again later.";
        addMessage(answer, "ai");
    } finally {
        isSending = false;
        if (sendButton) sendButton.disabled = false;
        questionInput.focus();
        scrollChatToBottom();
    }
}

/* =========================================
   SEND QUESTION
========================================= */

async function sendQuestion() {
    if (isSending || !questionInput) return;

    const question = questionInput.value.trim();

    if (question === "") {
        alert("Please enter a health question.");
        return;
    }

    if (window.MediAIData?.detectIntent(question)) {
        await sendDataQuestion(question);
        return;
    }

    // Questions requiring connected patient records
    const privateKeywords = [
        "my appointment",
        "my appointments",
        "my lab report",
        "my blood test",
        "my medical report",
        "my medication",
        "my medications",
        "my previous report",
        "my previous reports",
        "my health history",
        "my name",
        "my age",
        "my blood group",
        "my blood type",
        "my allergies",
        "my allergy"
    ];

    const needsPatientData = privateKeywords.some(
        keyword => question.toLowerCase().includes(keyword)
    );

    if (needsPatientData) {
        addMessage(question, "user");

        addMessage(
            "I can help explain your medical information, " +
            "but your patient records are not connected yet. " +
            "Please connect your patient account and records " +
            "before requesting personal information.",
            "ai"
        );

        questionInput.value = "";
        questionInput.dispatchEvent(
            new Event("input", { bubbles: true })
        );
        return;
    }

    isSending = true;

    if (sendButton) {
        sendButton.disabled = true;
    }

    addMessage(question, "user");

    questionInput.value = "";
    questionInput.style.height = "32px";

    // Temporary loading message
    const loadingMessage = addMessage(
        "Medi AI is thinking...",
        "ai",
        true
    );

    try {
        const response = await fetch(
            `${MEDI_AI_API_BASE_URL.replace(/\/+$/, "")}/api/chat`,
            {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                question: question
            })
            }
        );

        const data = await response.json();

        if (loadingMessage) {
            loadingMessage.remove();
        }

        if (!response.ok) {
            throw new Error(
                data.error || "Unable to get AI response."
            );
        }

        addMessage(
            data.answer || "No answer was returned.",
            "ai"
        );

    } catch (error) {
        console.error("Medi AI Error:", error);

        if (loadingMessage) {
            loadingMessage.remove();
        }

        addMessage(
            "Sorry, I couldn't connect to Medi AI. " +
            "Please check that your backend is running " +
            "and try again.",
            "ai"
        );

    } finally {
        isSending = false;

        if (sendButton) {
            sendButton.disabled = false;
        }

        questionInput.focus();
        scrollChatToBottom();
    }
}

/* =========================================
   ENTER KEY
========================================= */

if (questionInput) {
    questionInput.addEventListener(
        "keydown",
        function (event) {
            if (
                event.key === "Enter" &&
                !event.shiftKey
            ) {
                event.preventDefault();
                sendQuestion();
            }
        }
    );
}

/* =========================================
   AUTO RESIZE TEXTAREA
========================================= */

if (questionInput) {
    questionInput.addEventListener(
        "input",
        function () {
            this.style.height = "32px";

            this.style.height = Math.min(
                this.scrollHeight,
                110
            ) + "px";
        }
    );
}

/* =========================================
   NEW CHAT
========================================= */

function newChat() {
    if (isSending) {
        alert("Please wait for the current response.");
        return;
    }

    if (!chatMessages) return;

    chatMessages.innerHTML = "";

    const welcome = document.createElement("div");
    welcome.className = "welcome-message";

    welcome.innerHTML = `
        <span class="welcome-icon">✚</span>
        <div class="welcome-text">
            <strong>Hello! I'm Medi AI.</strong>
            <p>
                How can I help you with your
                health questions today?
            </p>
        </div>
    `;

    chatMessages.appendChild(welcome);

    if (questionInput) {
        questionInput.value = "";
        questionInput.focus();
    }

    if (fileInput) {
        fileInput.value = "";
    }

    if (fileNotice) {
        fileNotice.textContent = "";
    }

    scrollChatToBottom();
}

/* =========================================
   FILE ATTACHMENT
========================================= */

function openFilePicker() {
    if (fileInput) {
        fileInput.click();
    }
}

if (fileInput) {
    fileInput.addEventListener(
        "change",
        function () {
            const file = this.files[0];

            if (!file) {
                if (fileNotice) {
                    fileNotice.textContent = "";
                }
                return;
            }

            const allowedTypes = [
                "application/pdf",
                "image/png",
                "image/jpeg"
            ];

            if (!allowedTypes.includes(file.type)) {
                alert("Please select a PDF, PNG or JPG file.");
                this.value = "";
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                alert("File must be smaller than 5 MB.");
                this.value = "";
                return;
            }

            if (fileNotice) {
                fileNotice.textContent =
                    "Selected: " + file.name +
                    " — File analysis is not connected yet.";
            }
        }
    );
}

/* =========================================
   REMINDERS AND NOTIFICATIONS
========================================= */

function viewReminders() {
    alert(
        "Reminders page will be available " +
        "when the patient database is connected."
    );
}

function viewNotifications() {
    alert(
        "Notifications page will be available " +
        "when the patient database is connected."
    );
}

/* =========================================
   HEALTH TIPS
========================================= */

const healthTips = [
    {
        icon: "💧",
        title: "Stay hydrated and drink plenty of water.",
        description:
            "Adequate hydration supports normal body functions " +
            "and helps prevent dehydration."
    },
    {
        icon: "🥗",
        title: "Eat a balanced diet.",
        description:
            "Include vegetables, fruits, whole grains " +
            "and protein in your daily meals."
    },
    {
        icon: "😴",
        title: "Get enough sleep.",
        description:
            "Consistent, sufficient sleep supports " +
            "physical and mental well-being."
    },
    {
        icon: "🚶",
        title: "Stay physically active.",
        description:
            "Regular physical activity supports " +
            "heart health and overall fitness."
    },
    {
        icon: "🧼",
        title: "Practice good hand hygiene.",
        description:
            "Washing your hands regularly helps " +
            "reduce the spread of infections."
    }
];

let currentTip = 0;

/* =========================================
   CHANGE HEALTH TIP
========================================= */

function changeTip(index) {
    if (index < 0 || index >= healthTips.length) {
        return;
    }

    currentTip = index;

    const tip = healthTips[index];

    const tipIcon = document.getElementById("tipIcon");
    const tipTitle = document.getElementById("tipTitle");
    const tipDescription =
        document.getElementById("tipDescription");

    if (tipIcon) {
        tipIcon.textContent = tip.icon;
    }

    if (tipTitle) {
        tipTitle.textContent = tip.title;
    }

    if (tipDescription) {
        tipDescription.textContent = tip.description;
    }

    const dots = document.querySelectorAll(
        "#tipDots button"
    );

    dots.forEach((dot, i) => {
        dot.classList.toggle(
            "active",
            i === index
        );
    });
}

/* =========================================
   FAVORITE HEALTH TIP
========================================= */

function toggleFavorite(button) {
    button.classList.toggle("selected");

    button.textContent =
        button.classList.contains("selected")
            ? "★"
            : "☆";
}

/* =========================================
   INITIAL SCROLL
========================================= */

window.addEventListener("load", function () {
    scrollChatToBottom();
});
