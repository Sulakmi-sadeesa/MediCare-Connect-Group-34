
/* Medi AI - Sinhala and English Voice Chat */

(() => {
    const input = document.getElementById("questionInput");
    const send = document.getElementById("sendButton")
        || document.querySelector(".send-btn");

    if (!input || !send) return;

    // Language selector and voice status
    const bar = document.createElement("div");
    bar.className = "voice-tools";

    bar.innerHTML = `
        <label for="voiceLanguage">Voice language</label>

        <select id="voiceLanguage">
            <option value="en-US">English</option>
            <option value="si-LK">සිංහල</option>
        </select>

        <span id="voiceStatus" role="status">
            Hold send to speak
        </span>

        <button type="button" id="stopVoice"
                title="Stop speaking">🔇</button>
    `;

    const anchor = send.closest(".input-container")
        || send.closest(".input-area")
        || send.parentElement;

    anchor.insertAdjacentElement("afterend", bar);

    const lang = document.getElementById("voiceLanguage");
    const status = document.getElementById("voiceStatus");
    const stopVoice = document.getElementById("stopVoice");

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    let recognizer = null;
    let recording = false;
    let holdTimer = null;
    let holdStarted = false;
    let swallowClick = false;
    let resultText = "";
    let finished = false;
    let voiceSession = 0;

    function setStatus(text) {
        status.textContent = text;
    }

    function getLanguage() {
        return lang.value;
    }

    // Read AI replies aloud
    function speak(text) {
        if (!("speechSynthesis" in window)) return;
        if (!text || !text.trim()) return;

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = getLanguage();
        utterance.rate = 0.96;

        const voices = window.speechSynthesis.getVoices();
        const locale = getLanguage().toLowerCase();

        const matching = voices.find(
            v => v.lang.toLowerCase() === locale
        ) || voices.find(
            v => v.lang.toLowerCase().startsWith(
                locale.slice(0, 2)
            )
        );

        if (matching) utterance.voice = matching;

        utterance.onerror = () => {
            setStatus("Voice playback unavailable");
        };

        window.speechSynthesis.speak(utterance);
    }

    // Stop AI voice
    stopVoice.addEventListener("click", () => {
        window.speechSynthesis?.cancel();
        setStatus("Voice stopped");
    });

    // Change language
    lang.addEventListener("change", () => {
        window.speechSynthesis?.cancel();

        setStatus(
            lang.value === "si-LK"
                ? "කතා කිරීමට Send අල්ලාගෙන සිටින්න"
                : "Hold send to speak"
        );
    });

    // Speak only actual AI responses
    if (typeof window.addMessage === "function") {
        const originalAddMessage = window.addMessage;

        window.addMessage = function(message, sender, pending) {
            const element = originalAddMessage.apply(
                this, arguments
            );

            const text = String(message || "");

            if (
                sender === "ai" &&
                !pending &&
                !/Medi AI is thinking|couldn't connect|not connected yet|unable to get/i.test(text)
            ) {
                speak(text);
            }

            return element;
        };
    }

    // Start microphone
    function beginVoice() {
        if (!SpeechRecognition) {
            setStatus(
                "Speech recognition not supported in this browser"
            );
            return;
        }

        window.speechSynthesis?.cancel();

        resultText = "";
        finished = false;
        holdStarted = true;
        recording = true;

        const session = ++voiceSession;

        recognizer = new SpeechRecognition();
        recognizer.lang = getLanguage();
        recognizer.interimResults = true;
        recognizer.continuous = true;

        recognizer.onresult = event => {
            if (session !== voiceSession) return;

            let combined = "";

            for (let i = 0; i < event.results.length; i++) {
                combined +=
                    event.results[i][0].transcript + " ";
            }

            resultText = combined.trim();
            input.value = resultText;

            input.dispatchEvent(
                new Event("input", { bubbles: true })
            );

            setStatus(
                getLanguage() === "si-LK"
                    ? "සවන් දෙමින්..."
                    : "Listening..."
            );
        };

        recognizer.onerror = event => {
            if (session !== voiceSession) return;

            if (
                event.error !== "aborted" &&
                event.error !== "no-speech"
            ) {
                setStatus("Microphone error: " + event.error);
            }
        };

        recognizer.onend = () => {
            if (session !== voiceSession) return;

            if (!recording && !finished) {
                finished = true;
                sendRecognized();
            }
        };

        try {
            recognizer.start();
            send.classList.add("voice-recording");
            setStatus("Listening... release to send");
        } catch (error) {
            recording = false;
            setStatus("Could not start microphone");
        }
    }

    // Send recognized speech
    function sendRecognized() {
        send.classList.remove("voice-recording");

        if (resultText.trim()) {
            input.value = resultText.trim();
            setStatus("Sending voice question...");

            if (typeof window.sendQuestion === "function") {
                window.sendQuestion();
            }
        } else {
            setStatus("No speech detected. Try again.");
        }
    }

    // Hold send button
    send.addEventListener("pointerdown", event => {
        if (send.disabled || event.button !== 0) return;

        holdStarted = false;
        clearTimeout(holdTimer);

        holdTimer = setTimeout(beginVoice, 350);
    });

    // Release send button
    function release() {
        clearTimeout(holdTimer);

        if (!holdStarted) return;

        swallowClick = true;
        holdStarted = false;
        recording = false;

        send.classList.remove("voice-recording");

        if (recognizer) {
            try {
                recognizer.stop();
            } catch (error) {
                // Recognition may already be stopped
            }
        }

        const session = voiceSession;

        setTimeout(() => {
            if (
                session === voiceSession &&
                !finished
            ) {
                finished = true;
                sendRecognized();
            }
        }, 1000);
    }

    send.addEventListener("pointerup", release);
    send.addEventListener("pointercancel", release);

    send.addEventListener("pointerleave", () => {
        if (holdStarted) {
            release();
        } else {
            clearTimeout(holdTimer);
        }
    });

    // Prevent normal send click after voice recording
    send.addEventListener("click", event => {
        if (swallowClick) {
            event.preventDefault();
            event.stopImmediatePropagation();
            swallowClick = false;
        }
    }, true);
})();
