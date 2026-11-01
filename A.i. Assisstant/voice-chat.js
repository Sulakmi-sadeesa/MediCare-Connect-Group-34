
/* =========================================
   MEDI AI - VOICE CHAT
   Sinhala Male + English Male
   Clean AI Speech
   Load AFTER script.js / After_login_ai.js
========================================= */

(function () {
    "use strict";

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    const send = document.getElementById("sendButton");
    const input = document.getElementById("questionInput");

    if (!send || !input) return;

    // =========================================
    // CREATE VOICE CONTROLS
    // =========================================

    const toolbar = document.createElement("div");

    toolbar.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 9px;
        margin: 8px 0;
        font: 13px Arial, sans-serif;
        color: #52678b;
    `;

    const label = document.createElement("label");
    label.textContent = "Voice language";
    label.htmlFor = "voiceLanguage";

    const select = document.createElement("select");
    select.id = "voiceLanguage";

    select.style.cssText = `
        padding: 5px 9px;
        border: 1px solid #cdd9ec;
        border-radius: 7px;
        background: white;
        color: #243d60;
    `;

    [
        { value: "si-LK", text: "සිංහල" },
        { value: "en-US", text: "English" }
    ].forEach(item => {
        const option = document.createElement("option");
        option.value = item.value;
        option.textContent = item.text;
        select.appendChild(option);
    });

    select.value = "en-US";

    const status = document.createElement("span");
    status.textContent = "Hold Send to speak";
    status.setAttribute("aria-live", "polite");

    const voiceToggle = document.createElement("button");
    voiceToggle.type = "button";
    voiceToggle.textContent = "🔊";
    voiceToggle.title = "Turn AI voice on/off";

    voiceToggle.style.cssText = `
        border: 1px solid #cdd9ec;
        border-radius: 7px;
        background: white;
        padding: 5px 9px;
        cursor: pointer;
    `;

    let voiceEnabled = true;

    voiceToggle.addEventListener("click", () => {
        voiceEnabled = !voiceEnabled;

        voiceToggle.textContent =
            voiceEnabled ? "🔊" : "🔇";

        if (!voiceEnabled &&
            "speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
    });

    toolbar.append(label, select, status, voiceToggle);

    const inputArea = send.parentElement;

    if (inputArea) {
        inputArea.insertAdjacentElement(
            "afterend",
            toolbar
        );
    }

    // =========================================
    // LOAD AVAILABLE VOICES
    // =========================================

    let availableVoices = [];

    function loadVoices() {
        if (!("speechSynthesis" in window)) return;

        availableVoices =
            window.speechSynthesis.getVoices();
    }

    loadVoices();

    if ("speechSynthesis" in window) {
        window.speechSynthesis.addEventListener(
            "voiceschanged",
            loadVoices
        );
    }

    // =========================================
    // SELECT MALE VOICE
    // =========================================

    function getMaleVoice(language) {
        loadVoices();

        if (language === "si-LK") {
            // Microsoft Sameera - Sinhala Male
            const sameera = availableVoices.find(v =>
                v.lang.toLowerCase() === "si-lk" &&
                (
                    v.name.includes("සමීර") ||
                    v.name.toLowerCase().includes("sameera")
                )
            );

            if (sameera) {
                console.log(
                    "Selected Sinhala voice:",
                    sameera.name
                );
            } else {
                console.warn(
                    "Microsoft Sameera voice not found."
                );
            }

            return sameera || null;
        }

        // Prefer English male voices
        const englishVoices = availableVoices.filter(v =>
            v.lang.toLowerCase().startsWith("en")
        );

        const maleNames = [
            "guy",
            "david",
            "mark",
            "ryan",
            "andrew",
            "christopher",
            "brian",
            "eric",
            "roger",
            "thomas",
            "george"
        ];

        const maleVoice = englishVoices.find(v =>
            maleNames.some(name =>
                v.name.toLowerCase().includes(name)
            )
        );

        return maleVoice || englishVoices[0] || null;
    }

    // =========================================
    // CLEAN TEXT FOR SPEECH
    // =========================================

    function cleanTextForSpeech(message, language) {
        let text = String(message ?? "");

        // Use the same cleaning function as chat display
        if (typeof window.cleanAIAnswer === "function") {
            text = window.cleanAIAnswer(text);
        } else {
            // Remove Markdown heading markers
            text = text.replace(
                /^\s*#{1,6}\s*/gm,
                ""
            );

            // Numbered bold headings:
            // 1. **Heading:** Text
            // becomes 1. Heading - Text
            text = text.replace(
                /^(\s*\d+[.)]\s*)\*\*(.+?)\*\*\s*[:：]?\s*/gm,
                (_, number, heading) =>
                    number +
                    heading.replace(/[:：]\s*$/, "") +
                    " - "
            );

            // Remove remaining Markdown symbols
            text = text.replace(/[*_`~#]/g, "");
        }

        // Remove Markdown links, keep their labels
        text = text.replace(
            /\[([^\]]+)\]\([^)]+\)/g,
            "$1"
        );

        // Remove URLs
        text = text.replace(
            /https?:\/\/\S+/gi,
            " "
        );

        // Remove decorative emojis
        text = text.replace(
            /[\p{Extended_Pictographic}\uFE0F]/gu,
            " "
        );

        // Sinhala speech-friendly English terms
        if (language === "si-LK") {
            text = text
                .replace(
                    /\bhealth tips\b/gi,
                    "සෞඛ්‍ය උපදෙස්"
                )
                .replace(
                    /\bhealth\b/gi,
                    "සෞඛ්‍යය"
                )
                .replace(
                    /\btips\b/gi,
                    "උපදෙස්"
                )
                .replace(
                    /\bdoctor\b/gi,
                    "වෛද්‍යවරයා"
                )
                .replace(
                    /\bmedical\b/gi,
                    "වෛද්‍ය"
                )
                .replace(
                    /\bmedicine\b/gi,
                    "ඖෂධ"
                )
                .replace(
                    /\bBP\b/gi,
                    "රුධිර පීඩනය"
                )
                .replace(
                    /\bECG\b/gi,
                    "ඊ සී ජී"
                )
                .replace(
                    /\bMRI\b/gi,
                    "එම් ආර් අයි"
                )
                .replace(
                    /\bCT\b/gi,
                    "සී ටී"
                )
                .replace(
                    /\bAI\b/gi,
                    "ඒ අයි"
                );
        }

        // Remove invisible control characters
        text = text.replace(
            /[\u200B-\u200D\uFEFF\u202A-\u202E\u2066-\u2069]/g,
            ""
        );

        // Use punctuation as natural pauses
        text = text.replace(/\s+-\s+/g, ". ");

        // Normalize spaces
        text = text.replace(/[ \t]+/g, " ");
        text = text.replace(/\n{3,}/g, "\n\n");

        return text.trim();
    }

    // =========================================
    // SPEAK AI RESPONSE
    // =========================================

    let activeSpeech = null;

    function speak(message) {
        if (
            !voiceEnabled ||
            !("speechSynthesis" in window) ||
            !message
        ) return;

        window.speechSynthesis.cancel();

        const language = select.value;

        const cleanedText =
            cleanTextForSpeech(message, language);

        if (!cleanedText) return;

        const selectedVoice = getMaleVoice(language);

        // Avoid falling back to a female Sinhala voice
        if (language === "si-LK" && !selectedVoice) {
            status.textContent =
                "Sinhala male voice unavailable";
            return;
        }

        const utterance =
            new SpeechSynthesisUtterance(cleanedText);

        utterance.lang = language;

        utterance.rate =
            language === "si-LK" ? 0.88 : 0.95;

        utterance.pitch =
            language === "si-LK" ? 0.95 : 1;

        utterance.volume = 1;

        if (selectedVoice) {
            utterance.voice = selectedVoice;
        }

        activeSpeech = utterance;

        utterance.onend = () => {
            if (activeSpeech === utterance) {
                activeSpeech = null;
            }
        };

        utterance.onerror = event => {
            if (
                event.error !== "interrupted" &&
                event.error !== "canceled"
            ) {
                console.warn(
                    "Medi AI voice error:",
                    event.error
                );

                status.textContent =
                    "Voice playback error";
            }

            if (activeSpeech === utterance) {
                activeSpeech = null;
            }
        };

        window.speechSynthesis.speak(utterance);
    }

    // =========================================
    // CONNECT VOICE TO AI MESSAGES
    // =========================================

    const originalAddMessage = window.addMessage;

    if (typeof originalAddMessage === "function") {
        window.addMessage = function (
            message,
            sender,
            pending
        ) {
            const result =
                originalAddMessage.apply(this, arguments);

            if (
                sender === "ai" &&
                !pending &&
                message !== "Medi AI is thinking..."
            ) {
                speak(message);
            }

            return result;
        };
    }

    // =========================================
    // VOICE INPUT SUPPORT
    // =========================================

    if (!SpeechRecognition) {
        status.textContent =
            "Voice input unavailable in this browser";
        return;
    }

    let recognition = null;
    let holdTimer = null;
    let longPressed = false;
    let suppressClick = false;

    const HOLD_MS = 550;

    // =========================================
    // START LISTENING
    // =========================================

    function startListening() {
        if (recognition) return;

        longPressed = true;
        suppressClick = true;

        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }

        recognition = new SpeechRecognition();

        recognition.lang = select.value;
        recognition.interimResults = false;
        recognition.continuous = false;

        status.textContent = "Listening...";

        recognition.onresult = event => {
            const transcript = Array.from(event.results)
                .map(r => r[0].transcript)
                .join(" ")
                .trim();

            if (transcript) {
                input.value = transcript;

                input.dispatchEvent(
                    new Event("input", {
                        bubbles: true
                    })
                );

                status.textContent =
                    "Voice captured - press Send";
            }
        };

        recognition.onerror = event => {
            status.textContent =
                "Microphone: " + event.error;
        };

        recognition.onend = () => {
            recognition = null;

            if (status.textContent === "Listening...") {
                status.textContent =
                    "Hold Send to speak";
            }
        };

        try {
            recognition.start();
        } catch (error) {
            recognition = null;

            status.textContent =
                "Could not start microphone";
        }
    }

    // =========================================
    // HOLD SEND BUTTON
    // =========================================

    send.addEventListener("pointerdown", event => {
        if (event.button !== 0 || send.disabled) {
            return;
        }

        longPressed = false;
        clearTimeout(holdTimer);

        holdTimer = setTimeout(
            startListening,
            HOLD_MS
        );
    });

    function release() {
        clearTimeout(holdTimer);

        if (longPressed && recognition) {
            setTimeout(() => {
                if (recognition) {
                    recognition.stop();
                }
            }, 450);
        }
    }

    send.addEventListener("pointerup", release);
    send.addEventListener("pointercancel", release);
    send.addEventListener("pointerleave", release);

    // =========================================
    // PREVENT SEND AFTER LONG PRESS
    // =========================================

    send.addEventListener("click", event => {
        if (!suppressClick) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        suppressClick = false;
        longPressed = false;
    }, true);

    send.addEventListener(
        "contextmenu",
        event => event.preventDefault()
    );

})();
