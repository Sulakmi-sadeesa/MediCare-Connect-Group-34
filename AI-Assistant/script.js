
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
   PREVENT MULTIPLE REQUESTS
========================================= */

let isSending = false;


/* =========================================
   GET SELECTED VOICE LANGUAGE
========================================= */

function getSelectedLanguage() {

    const languageSelector =
        document.getElementById("voiceLanguage");

    if (languageSelector) {

        return languageSelector.value;

    }

    // Let the server detect the language
    return null;

}


/* =========================================
   SEND QUESTION
========================================= */

async function sendQuestion() {

    // Prevent duplicate requests
    if (isSending) {
        return;
    }

    const input =
        document.getElementById("questionInput");

    if (!input) {
        return;
    }

    const question =
        input.value.trim();


    /* =========================================
       EMPTY QUESTION
    ========================================= */

    if (question === "") {

        alert("Please enter a health question.");

        return;

    }


    /* =========================================
       PRIVATE QUESTIONS
    ========================================= */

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


    const lowerQuestion =
        question.toLowerCase();


    const needsLogin =
        privateKeywords.some(keyword =>
            lowerQuestion.includes(keyword)
        );


    /* =========================================
       PRIVATE INFORMATION
    ========================================= */

    if (needsLogin) {

        alert(
            "Please log in to access your personal medical information."
        );

        return;

    }


    /* =========================================
       SELECT LANGUAGE
    ========================================= */

    const selectedLanguage =
        getSelectedLanguage();


    /* =========================================
       SHOW USER QUESTION
    ========================================= */

    addMessage(
        question,
        "user"
    );


    /* Clear input */

    input.value = "";


    /* =========================================
       DISABLE SEND BUTTON
    ========================================= */

    isSending = true;

    const sendButton =
        document.querySelector(".send-btn");

    if (sendButton) {

        sendButton.disabled = true;

        sendButton.style.opacity = "0.6";

        sendButton.style.cursor = "wait";

    }


    /* =========================================
       SHOW THINKING MESSAGE
    ========================================= */

    const thinkingMessage =
        addMessage(
            "Medi AI is thinking...",
            "thinking"
        );


    try {

        /* =========================================
           CALL BACKEND
        ========================================= */

        const requestData = {
            question: question
        };

        // Send selected language if available
        if (selectedLanguage) {

            requestData.language =
                selectedLanguage;

        }

        const response =
            await fetch("/api/chat", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(
                    requestData
                )

            });


        const data =
            await response.json();


        /* =========================================
           REMOVE THINKING MESSAGE
        ========================================= */

        if (thinkingMessage) {

            thinkingMessage.remove();

        }


        /* =========================================
           CHECK ERROR
        ========================================= */

        if (!response.ok) {

            throw new Error(
                data.error ||
                "Something went wrong."
            );

        }


        /* =========================================
           SHOW AI ANSWER
        ========================================= */

        const answer =
            data.answer ||
            "Sorry, no answer was generated.";


        // voice-chat.js will read AI replies aloud
        addMessage(
            answer,
            "ai"
        );


    } catch (error) {

        console.error(
            "Medi AI Error:",
            error
        );


        if (thinkingMessage) {

            thinkingMessage.remove();

        }


        addMessage(
            "Sorry, I couldn't connect to Medi AI right now. Please try again.",
            "error"
        );

    } finally {

        /* =========================================
           ENABLE SEND BUTTON
        ========================================= */

        isSending = false;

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

function addMessage(message, sender) {

    /*
       If a chat messages container already exists,
       use it.
    */

    let messagesContainer =
        document.getElementById("chatMessages");


    /*
       If it doesn't exist, create it.
    */

    if (!messagesContainer) {

        messagesContainer =
            document.createElement("div");

        messagesContainer.id =
            "chatMessages";


        messagesContainer.style.width =
            "100%";

        messagesContainer.style.marginBottom =
            "10px";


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

                chatBox.prepend(
                    messagesContainer
                );

            }

        }

    }


    /* =========================================
       CREATE MESSAGE
    ========================================= */

    const messageElement =
        document.createElement("div");


    /*
       Keep the same chat-message classes
       for the original design.
    */

    messageElement.className =
        `chat-message ${sender}`;


    const text =
        document.createElement("div");


    text.className =
        "message-text";


    text.innerText =
        message;


    messageElement.appendChild(text);


    messagesContainer.appendChild(
        messageElement
    );


    /* =========================================
       SCROLL TO LATEST MESSAGE
    ========================================= */

    messageElement.scrollIntoView({

        behavior: "smooth",

        block: "nearest"

    });


    return messageElement;

}


/* =========================================
   ENTER KEY
========================================= */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        const input =
            document.getElementById(
                "questionInput"
            );


        if (input) {

            input.addEventListener(
                "keydown",
                function (event) {

                    /*
                       Enter = send question
                       Shift + Enter = new line
                    */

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

    }
);


/* =========================================
   BACK BUTTON
========================================= */

function goBack() {

    window.history.back();

}
