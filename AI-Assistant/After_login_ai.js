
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

let isSending = false;


/* =========================================
   SELECT SUGGESTED QUESTION
========================================= */

function selectQuestion(button) {

    questionInput.value =
        button.innerText.trim();

    questionInput.dispatchEvent(
        new Event("input", { bubbles: true })
    );

    questionInput.focus();

}


/* =========================================
   GET SELECTED VOICE LANGUAGE
========================================= */

function getSelectedLanguage() {

    const languageSelector =
        document.getElementById("voiceLanguage");

    if (languageSelector) {

        return languageSelector.value;

    }

    // Server automatically detects language
    return null;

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

    const row = document.createElement("div");

    row.className =
        "message-row " + sender;

    if (pending) {

        row.classList.add("pending");

    }


    // Avatar
    const avatar = document.createElement("div");

    avatar.className =
        "message-avatar " + sender;

    avatar.textContent =
        sender === "user" ? "●" : "✚";


    // Message content
    const content = document.createElement("div");

    content.className = "message-content";


    // Message bubble
    const bubble = document.createElement("div");

    bubble.className = "message-bubble";

    // textContent prevents HTML injection
    bubble.textContent = message;


    // Time
    const time = document.createElement("div");

    time.className = "message-time";

    time.textContent = getCurrentTime();


    content.appendChild(bubble);

    content.appendChild(time);

    row.appendChild(avatar);

    row.appendChild(content);

    chatMessages.appendChild(row);


    // Automatically scroll to bottom
    requestAnimationFrame(
        scrollChatToBottom
    );

    return row;

}


/* =========================================
   SEND QUESTION TO OPENAI BACKEND
========================================= */

async function sendQuestion() {

    if (isSending) {

        return;

    }

    const question =
        questionInput.value.trim();

    if (question === "") {

        alert("Please enter a health question.");

        return;

    }


    /* =========================================
       PRIVATE PATIENT INFORMATION
    ========================================= */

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
        "my health history"

    ];

    const needsPatientData =
        privateKeywords.some(keyword =>
            question.toLowerCase().includes(keyword)
        );


    if (needsPatientData) {

        addMessage(question, "user");

        addMessage(

            "I can help explain your medical information, " +
            "but your patient records are not connected yet. " +
            "Please connect your patient account and records " +
            "before requesting personal information.",

            "ai",

            true

        );

        questionInput.value = "";

        questionInput.dispatchEvent(
            new Event("input", { bubbles: true })
        );

        return;

    }


    /* =========================================
       GET SELECTED LANGUAGE
    ========================================= */

    const selectedLanguage =
        getSelectedLanguage();


    /* =========================================
       DISABLE SEND BUTTON
    ========================================= */

    isSending = true;

    sendButton.disabled = true;


    /* =========================================
       SHOW USER QUESTION
    ========================================= */

    addMessage(question, "user");

    questionInput.value = "";

    questionInput.style.height = "32px";


    /* =========================================
       TEMPORARY LOADING MESSAGE
    ========================================= */

    const loadingMessage = addMessage(

        "Medi AI is thinking...",

        "ai",

        true

    );


    try {

        /* =========================================
           PREPARE REQUEST
        ========================================= */

        const requestData = {

            question: question

        };

        if (selectedLanguage) {

            requestData.language =
                selectedLanguage;

        }


        /* =========================================
           CALL BACKEND
        ========================================= */

        const response = await fetch("/api/chat", {

            method: "POST",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify(requestData)

        });


        const data = await response.json();


        /* =========================================
           REMOVE LOADING MESSAGE
        ========================================= */

        loadingMessage.remove();


        if (!response.ok) {

            throw new Error(

                data.error ||
                "Unable to get AI response."

            );

        }


        /* =========================================
           SHOW AI ANSWER
        ========================================= */

        addMessage(

            data.answer ||
            "No answer was returned.",

            "ai"

        );

        // voice-chat.js automatically reads
        // the AI reply aloud.

    } catch (error) {

        console.error(
            "Medi AI Error:",
            error
        );

        loadingMessage.remove();

        addMessage(

            "Sorry, I couldn't connect to Medi AI. " +
            "Please check that your backend is running " +
            "and try again.",

            "ai",

            true

        );

    } finally {

        /* =========================================
           ENABLE SEND BUTTON
        ========================================= */

        isSending = false;

        sendButton.disabled = false;

        questionInput.focus();

        scrollChatToBottom();

    }

}


/* =========================================
   ENTER KEY
========================================= */

questionInput.addEventListener(
    "keydown",
    function(event) {

        if (
            event.key === "Enter" &&
            !event.shiftKey
        ) {

            event.preventDefault();

            sendQuestion();

        }

    }
);


/* =========================================
   AUTO RESIZE TEXTAREA
========================================= */

questionInput.addEventListener(
    "input",
    function() {

        this.style.height = "32px";

        this.style.height =
            Math.min(
                this.scrollHeight,
                110
            ) + "px";

    }
);


/* =========================================
   NEW CHAT
========================================= */

function newChat() {

    if (isSending) {

        alert(
            "Please wait for the current response."
        );

        return;

    }

    // Stop AI voice when starting new chat
    if ("speechSynthesis" in window) {

        window.speechSynthesis.cancel();

    }

    chatMessages.innerHTML = "";

    const welcome =
        document.createElement("div");

    welcome.className =
        "welcome-message";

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

    questionInput.value = "";

    questionInput.style.height = "32px";

    if (fileInput) {

        fileInput.value = "";

    }

    if (fileNotice) {

        fileNotice.textContent = "";

    }

    questionInput.focus();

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
        function() {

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

                alert(
                    "Please select a PDF, PNG or JPG file."
                );

                this.value = "";

                return;

            }


            if (file.size > 5 * 1024 * 1024) {

                alert(
                    "File must be smaller than 5 MB."
                );

                this.value = "";

                return;

            }


            if (fileNotice) {

                fileNotice.textContent =

                    "Selected: " +
                    file.name +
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

        title:
            "Stay hydrated and drink plenty of water.",

        description:
            "Adequate hydration supports normal body functions " +
            "and helps prevent dehydration."

    },

    {

        icon: "🥗",

        title:
            "Eat a balanced diet.",

        description:
            "Include vegetables, fruits, whole grains " +
            "and protein in your daily meals."

    },

    {

        icon: "😴",

        title:
            "Get enough sleep.",

        description:
            "Consistent, sufficient sleep supports " +
            "physical and mental well-being."

    },

    {

        icon: "🚶",

        title:
            "Stay physically active.",

        description:
            "Regular physical activity supports " +
            "heart health and overall fitness."

    },

    {

        icon: "🧼",

        title:
            "Practice good hand hygiene.",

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

    if (
        index < 0 ||
        index >= healthTips.length
    ) {

        return;

    }

    currentTip = index;

    const tip = healthTips[index];

    document.getElementById(
        "tipIcon"
    ).textContent = tip.icon;

    document.getElementById(
        "tipTitle"
    ).textContent = tip.title;

    document.getElementById(
        "tipDescription"
    ).textContent = tip.description;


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

window.addEventListener(
    "load",
    function() {

        scrollChatToBottom();

    }
);
