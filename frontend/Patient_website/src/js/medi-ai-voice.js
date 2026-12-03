
/* =========================================
   MEDI AI - VOICE CHAT
   Sinhala typing corrections
   Sinhala + English voice
   Hold Send to speak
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
    // SINHALA SPELLING CORRECTION
    // =========================================

    function correctSinhala(value) {
        let text = String(value ?? "").normalize("NFC");

        // Do not remove U+200D.
        // Sinhala yanshaya and rakaranshaya need it.
        text = text.replace(
            /[\u200B\uFEFF\u202A-\u202E\u2066-\u2069]/g,
            ""
        );

        const corrections = [
            [/සෞඛ්\u200C?ය/g, "සෞඛ්\u200Dය"],
            [/සව්ක්‍ය|සවුක්‍ය|සෞක්‍ය/g, "සෞඛ්\u200Dය"],
            [/ප්\u200C?රමාණ/g, "ප්\u200Dරමාණ"],
            [/වෛද්\u200C?ය/g, "වෛද්\u200Dය"],
            [/ව්\u200C?යායාම/g, "ව්\u200Dයායාම"],
            [/ක්\u200C?රියාකාරකම්/g, "ක්\u200Dරියාකාරකම්"]
        ];

        for (const [pattern, replacement] of corrections) {
            text = text.replace(pattern, replacement);
        }

        return text;
    }

    window.correctMediSinhala = correctSinhala;

    // =========================================
    // VOICE CONTROLS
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

    const languages = [
        ["si-LK", "සිංහල"],
        ["en-US", "English"]
    ];

    for (const [value, title] of languages) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = title;
        select.appendChild(option);
    }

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

        if (!voiceEnabled && "speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
    });

    toolbar.append(label, select, status, voiceToggle);

    if (send.parentElement) {
        send.parentElement.insertAdjacentElement(
            "afterend",
            toolbar
        );
    }

    // =========================================
    // AVAILABLE VOICES
    // =========================================

    let availableVoices = [];

    function loadVoices() {
        if ("speechSynthesis" in window) {
            availableVoices =
                window.speechSynthesis.getVoices();
        }
    }

    loadVoices();

    if ("speechSynthesis" in window) {
        window.speechSynthesis.addEventListener(
            "voiceschanged",
            loadVoices
        );
    }

    function getMaleVoice(language) {
        loadVoices();

        if (language === "si-LK") {
            return availableVoices.find(voice =>
                voice.lang.toLowerCase() === "si-lk" &&
                /sameera|සමීර/i.test(voice.name)
            ) || null;
        }

        const englishVoices = availableVoices.filter(
            voice => voice.lang.toLowerCase().startsWith("en")
        );

        const maleNames =
            /guy|david|mark|ryan|andrew|christopher|brian|eric|roger|thomas|george/i;

        return englishVoices.find(voice =>
            maleNames.test(voice.name)
        ) || englishVoices[0] || null;
    }

    // =========================================
    // CLEAN AI TEXT FOR SPEECH
    // =========================================

    function cleanTextForSpeech(message, language) {
        let text = String(message ?? "");

        if (typeof window.cleanAIAnswer === "function") {
            text = window.cleanAIAnswer(text);
        }

        text = text
            .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
            .replace(/https?:\/\/\S+/gi, " ")
            .replace(/^\s*#{1,6}\s*/gm, "")
            .replace(/[\*_`~#]/g, "")
            .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, " ");

        if (language === "si-LK") {
            text = text
                .replace(/\bhealth tips\b/gi, "සෞඛ්‍ය උපදෙස්")
                .replace(/\bhealth\b/gi, "සෞඛ්‍යය")
                .replace(/\btips\b/gi, "උපදෙස්")
                .replace(/\bdoctor\b/gi, "වෛද්‍යවරයා")
                .replace(/\bmedical\b/gi, "වෛද්‍ය")
                .replace(/\bmedicine\b/gi, "ඖෂධ")
                .replace(/\bBP\b/gi, "රුධිර පීඩනය")
                .replace(/\bECG\b/gi, "ඊ සී ජී")
                .replace(/\bMRI\b/gi, "එම් ආර් අයි")
                .replace(/\bCT\b/gi, "සී ටී")
                .replace(/\bAI\b/gi, "ඒ අයි");

            text = correctSinhala(text);
        }

        // Preserve U+200D for Sinhala letters.
        return text
            .replace(
                /[\u200B\uFEFF\u202A-\u202E\u2066-\u2069]/g,
                ""
            )
            .replace(/\s+-\s+/g, ". ")
            .replace(/[ \t]+/g, " ")
            .replace(/\n{3,}/g, "\n\n")
            .trim();
    }

    // =========================================
    // TEXT TO SPEECH
    // =========================================

    let activeSpeech = null;

    function speak(message) {
        if (
            !voiceEnabled ||
            !("speechSynthesis" in window) ||
            !message
        ) {
            return;
        }

        window.speechSynthesis.cancel();

        const language = select.value;

        const cleanedText =
            cleanTextForSpeech(message, language);

        if (!cleanedText) return;

        const selectedVoice = getMaleVoice(language);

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

                status.textContent = "Voice playback error";
            }

            if (activeSpeech === utterance) {
                activeSpeech = null;
            }
        };

        window.speechSynthesis.speak(utterance);
    }

    // =========================================
    // CONNECT SPEECH TO AI REPLIES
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
    // MICROPHONE SUPPORT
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
                .map(result => result[0].transcript)
                .join(" ")
                .trim();

            if (transcript) {
                input.value =
                    select.value === "si-LK"
                        ? correctSinhala(transcript)
                        : transcript;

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
    // HOLD SEND BUTTON TO SPEAK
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
    // PREVENT SENDING WHILE RECORDING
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
