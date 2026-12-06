/* MEDICARE CONNECT - MEDI AI VOICE */

document.addEventListener("DOMContentLoaded", function () {

    "use strict";

    const voiceButton = document.getElementById("voiceButton");
    const sendButton = document.getElementById("sendButton");
    const messageInput = document.getElementById("messageInput");
    const voiceLanguage = document.getElementById("voiceLanguage");
    const voiceResponse = document.getElementById("voiceResponse");
    const voiceStatus = document.getElementById("voiceStatus");
    const aiConsent = document.getElementById("aiConsent");

    if (
        !voiceButton ||
        !sendButton ||
        !messageInput ||
        !voiceLanguage ||
        !voiceResponse ||
        !voiceStatus ||
        !aiConsent
    ) {
        return;
    }


    /* RECORDING CONFIGURATION */

    const MAX_RECORDING_TIME = 60000;
    const MAX_AUDIO_SIZE = 5 * 1024 * 1024;

    let currentSession = null;
    let activePointer = null;
    let voicePermissionAccepted = false;
    let activeUtterance = null;


    /* STATUS MESSAGE */

    function setStatus(message) {

        voiceStatus.textContent = message;

    }


    /* UPDATE MICROPHONE BUTTON */

    function updateMicrophone(recording) {

        voiceButton.classList.toggle(
            "listening",
            recording
        );

        voiceButton.setAttribute(
            "aria-pressed",
            String(recording)
        );

        voiceButton.innerHTML = recording

            ? '<i class="fa-solid fa-stop"></i>'

            : '<i class="fa-solid fa-microphone"></i>';

        voiceButton.title = recording

            ? "Release to send"

            : "Hold microphone to speak";

    }


    /* UPDATE MESSAGE INPUT */

    function updateInput(text) {

        messageInput.value = text;

        messageInput.dispatchEvent(

            new Event("input", {
                bubbles: true
            })

        );

    }


    /* SELECT SUPPORTED AUDIO FORMAT */

    function getSupportedMimeType() {

        const formats = [

            "audio/webm;codecs=opus",

            "audio/webm",

            "audio/mp4",

            "audio/ogg;codecs=opus",

            "audio/ogg"

        ];

        return formats.find(type =>

            MediaRecorder.isTypeSupported(type)

        ) || "";

    }


    /* RELEASE MICROPHONE STREAM */

    function releaseStream(session) {

        if (session.stream) {

            session.stream.getTracks().forEach(track => {

                track.stop();

            });

            session.stream = null;

        }

    }


    /* STOP AI VOICE RESPONSE */

    function stopSpeaking() {

        activeUtterance = null;

        if ("speechSynthesis" in window) {

            window.speechSynthesis.cancel();

        }

    }


    /* CLEAN UP RECORDING SESSION */

    function cleanupSession(session) {

        clearTimeout(session.timer);

        releaseStream(session);

        session.chunks = [];

        if (currentSession === session) {

            currentSession = null;

            updateMicrophone(false);

        }

    }


    /* CANCEL RECORDING */

    function cancelRecording(message = "") {

        const session = currentSession;

        activePointer = null;

        if (session) {

            session.cancelled = true;

            session.controller.abort();

            clearTimeout(session.timer);

            if (
                session.recorder &&
                session.recorder.state !== "inactive"
            ) {

                try {

                    session.recorder.stop();

                } catch {

                    // Recorder already stopped.

                }

            }

            cleanupSession(session);

        }

        updateMicrophone(false);

        setStatus(message);

    }


    /* PROCESS RECORDED AUDIO */

    async function processRecording(session) {

        clearTimeout(session.timer);

        releaseStream(session);

        if (
            session.cancelled ||
            currentSession !== session
        ) {

            return;

        }

        updateMicrophone(false);

        session.state = "processing";

        try {

            if (!aiConsent.checked) {

                throw new Error(
                    "AI consent is required."
                );

            }

            const mimeType =

                session.recorder.mimeType ||

                session.chunks[0]?.type ||

                session.mimeType;


            const audioBlob = new Blob(

                session.chunks,

                { type: mimeType }

            );


            /* VALIDATE RECORDING */

            if (
                audioBlob.size === 0 ||
                Date.now() - session.startedAt < 400
            ) {

                throw new Error(
                    "Recording is too short. Hold the microphone and speak."
                );

            }

            if (audioBlob.size > MAX_AUDIO_SIZE) {

                throw new Error(
                    "Audio recording exceeds the 5MB limit."
                );

            }

            if (
                !window.MediAI ||
                typeof window.MediAI.transcribe !== "function"
            ) {

                throw new Error(
                    "Audio transcription API is not connected."
                );

            }


            /* UPLOAD AUDIO TO BACKEND */

            setStatus("Converting voice to text...");

            const transcript = await window.MediAI.transcribe(

                audioBlob,

                {

                    consent: true,

                    language: session.language,

                    signal: session.controller.signal

                }

            );


            /* CHECK SESSION IS STILL ACTIVE */

            if (
                session.cancelled ||
                currentSession !== session ||
                !aiConsent.checked
            ) {

                return;

            }

            if (!transcript || !transcript.trim()) {

                throw new Error(
                    "No clear speech detected."
                );

            }


            /* PREPARE CHAT MESSAGE */

            const question = (

                messageInput.value.trim() + " " +
                transcript.trim()

            ).trim();


            if (question.length > 2000) {

                throw new Error(
                    "Voice message exceeds 2000 characters."
                );

            }

            updateInput(question);

            cleanupSession(session);


            /* AUTOMATICALLY SEND MESSAGE */

            if (sendButton.disabled) {

                setStatus(
                    "Voice captured. Press Send when the AI is ready."
                );

                return;

            }

            setStatus("");

            sendButton.click();


        } catch (error) {

            if (
                session.cancelled ||
                currentSession !== session
            ) {

                return;

            }

            cleanupSession(session);

            setStatus(

                error.message ||

                "Unable to process voice recording."

            );

        }

    }


    /* STOP RECORDING AND SEND AUDIO */

    function stopRecording() {

        const session = currentSession;

        if (!session) return;

        if (session.state === "starting") {

            cancelRecording(
                "Microphone was released before recording started. Hold again to speak."
            );

            return;

        }

        if (
            session.state !== "recording" ||
            !session.recorder
        ) {

            return;

        }

        session.state = "stopping";

        clearTimeout(session.timer);

        updateMicrophone(false);

        setStatus("Processing voice message...");

        try {

            if (session.recorder.state !== "inactive") {

                session.recorder.stop();

            }

        } catch {

            cancelRecording(
                "Unable to complete recording."
            );

        }

    }


    /* START MICROPHONE RECORDING */

    async function startRecording() {

        if (
            currentSession ||
            sendButton.disabled
        ) {

            return;

        }


        /* VALIDATE CONSENT */

        if (!aiConsent.checked) {

            setStatus(
                "Please accept AI consent before using voice input."
            );

            aiConsent.focus();

            return;

        }


        /* AUDIO PRIVACY CONSENT */

        if (!voicePermissionAccepted) {

            const accepted = window.confirm(

                "Your voice recording will be sent to the Medi AI backend and Google Gemini for transcription. Do not speak personal details or private medical information. Continue?"

            );

            if (accepted) {

                voicePermissionAccepted = true;

                setStatus(
                    "Voice enabled. Hold the microphone again to speak."
                );

            }

            return;

        }


        /* CHECK BROWSER SUPPORT */

        if (
            !navigator.mediaDevices ||
            !navigator.mediaDevices.getUserMedia ||
            !window.MediaRecorder
        ) {

            setStatus(
                "Audio recording is not supported by this browser."
            );

            return;

        }

        stopSpeaking();


        /* CREATE RECORDING SESSION */

        const session = {

            stream: null,

            recorder: null,

            chunks: [],

            mimeType: "",

            state: "starting",

            cancelled: false,

            controller: new AbortController(),

            language: voiceLanguage.value,

            startedAt: 0,

            timer: null

        };

        currentSession = session;

        setStatus("Starting microphone...");


        try {

            /* REQUEST MICROPHONE ACCESS */

            const stream = await navigator.mediaDevices.getUserMedia({

                audio: {

                    echoCancellation: true,

                    noiseSuppression: true,

                    autoGainControl: true

                }

            });


            /* CHECK IF RECORDING WAS CANCELLED */

            if (
                session.cancelled ||
                currentSession !== session
            ) {

                stream.getTracks().forEach(track => {

                    track.stop();

                });

                return;

            }

            session.stream = stream;

            session.mimeType = getSupportedMimeType();


            /* CREATE MEDIA RECORDER */

            const options = {

                audioBitsPerSecond: 64000

            };

            if (session.mimeType) {

                options.mimeType = session.mimeType;

            }

            session.recorder = new MediaRecorder(

                stream,

                options

            );


            /* RECEIVE RECORDED AUDIO */

            session.recorder.ondataavailable = function (event) {

                if (
                    !session.cancelled &&
                    event.data &&
                    event.data.size > 0
                ) {

                    session.chunks.push(event.data);

                }

            };


            /* RECORDING STOPPED */

            session.recorder.onstop = function () {

                if (session.cancelled) {

                    cleanupSession(session);

                    return;

                }

                processRecording(session);

            };


            /* RECORDING ERROR */

            session.recorder.onerror = function () {

                if (currentSession === session) {

                    cancelRecording(
                        "Microphone recording failed. Please try again."
                    );

                }

            };


            /* START RECORDING */

            session.recorder.start(250);

            session.startedAt = Date.now();

            session.state = "recording";

            updateMicrophone(true);

            setStatus(
                "Recording... Release microphone to send."
            );


            /* MAXIMUM RECORDING TIME */

            session.timer = setTimeout(function () {

                if (currentSession === session) {

                    activePointer = null;

                    stopRecording();

                }

            }, MAX_RECORDING_TIME);


        } catch (error) {

            if (
                session.cancelled ||
                currentSession !== session
            ) {

                return;

            }

            cleanupSession(session);

            switch (error.name) {

                case "NotAllowedError":

                    setStatus(
                        "Microphone permission denied. Please allow microphone access."
                    );

                    break;

                case "NotFoundError":

                    setStatus(
                        "No microphone detected."
                    );

                    break;

                case "NotReadableError":

                    setStatus(
                        "Microphone is unavailable or being used by another application."
                    );

                    break;

                case "SecurityError":

                    setStatus(
                        "Microphone access requires HTTPS or localhost."
                    );

                    break;

                default:

                    setStatus(
                        "Unable to start microphone: " +
                        error.message
                    );

            }

        }

    }


    /* HOLD MICROPHONE TO RECORD */

    voiceButton.addEventListener(

        "pointerdown",

        function (event) {

            if (
                event.button !== 0 ||
                activePointer !== null ||
                currentSession ||
                sendButton.disabled
            ) {

                return;

            }

            event.preventDefault();

            activePointer = event.pointerId;

            try {

                voiceButton.setPointerCapture(
                    event.pointerId
                );

            } catch {

                // Pointer capture unavailable.

            }

            startRecording();

        }

    );


    /* RELEASE MICROPHONE TO SEND */

    window.addEventListener(

        "pointerup",

        function (event) {

            if (event.pointerId !== activePointer) {

                return;

            }

            activePointer = null;

            stopRecording();

        }

    );


    /* CANCEL POINTER RECORDING */

    voiceButton.addEventListener(

        "pointercancel",

        function () {

            if (activePointer !== null) {

                cancelRecording(
                    "Voice recording cancelled."
                );

            }

        }

    );


    voiceButton.addEventListener(

        "lostpointercapture",

        function () {

            if (activePointer !== null) {

                cancelRecording(
                    "Voice recording cancelled."
                );

            }

        }

    );


    /* PREVENT CONTEXT MENU */

    voiceButton.addEventListener(

        "contextmenu",

        function (event) {

            event.preventDefault();

        }

    );


    /* PREVENT DEFAULT BUTTON CLICK */

    voiceButton.addEventListener(

        "click",

        function (event) {

            event.preventDefault();

        }

    );


    /* KEYBOARD ACCESSIBILITY */

    voiceButton.addEventListener(

        "keydown",

        function (event) {

            if (
                event.key !== " " &&
                event.key !== "Enter"
            ) {

                return;

            }

            event.preventDefault();

            if (!event.repeat && !currentSession) {

                startRecording();

            }

        }

    );


    voiceButton.addEventListener(

        "keyup",

        function (event) {

            if (
                event.key === " " ||
                event.key === "Enter"
            ) {

                event.preventDefault();

                stopRecording();

            }

        }

    );


    /* AI TEXT TO SPEECH */

    function speak(text, language = "en-US") {

        if (!("speechSynthesis" in window)) {

            setStatus(
                "Voice response is not supported."
            );

            return;

        }

        if (
            !text ||
            !text.trim() ||
            !voiceResponse.checked ||
            !aiConsent.checked ||
            currentSession
        ) {

            return;

        }

        stopSpeaking();

        const voices =
            window.speechSynthesis.getVoices();

        const languageCode =
            language.toLowerCase().split("-")[0];

        const matchingVoice = voices.find(

            voice =>
                voice.lang.toLowerCase() ===
                language.toLowerCase()

        ) || voices.find(

            voice =>
                voice.lang.toLowerCase().split("-")[0] ===
                languageCode

        );

        if (
            !matchingVoice &&
            languageCode !== "en"
        ) {

            setStatus(
                "No compatible voice is available for this language."
            );

            return;

        }

        const utterance =
            new SpeechSynthesisUtterance(text);

        utterance.lang = language;

        utterance.rate = 0.95;

        utterance.pitch = 1;

        utterance.volume = 1;

        if (matchingVoice) {

            utterance.voice = matchingVoice;

        }

        activeUtterance = utterance;


        utterance.onstart = function () {

            if (activeUtterance === utterance) {

                setStatus("Medi AI is speaking...");

            }

        };


        utterance.onend = function () {

            if (activeUtterance === utterance) {

                activeUtterance = null;

                setStatus("");

            }

        };


        utterance.onerror = function (event) {

            if (activeUtterance !== utterance) return;

            activeUtterance = null;

            if (
                event.error !== "canceled" &&
                event.error !== "interrupted"
            ) {

                setStatus(
                    "Unable to play the voice response."
                );

            }

        };

        window.speechSynthesis.speak(utterance);

    }


    /* STOP ALL VOICE ACTIVITIES */

    function stop() {

        cancelRecording();

        stopSpeaking();

        setStatus("");

    }


    /* VOICE RESPONSE CHECKBOX */

    voiceResponse.addEventListener(

        "change",

        function () {

            if (!voiceResponse.checked) {

                stopSpeaking();

                if (!currentSession) {

                    setStatus("");

                }

            }

        }

    );


    /* CHECK TEXT TO SPEECH SUPPORT */

    if ("speechSynthesis" in window) {

        window.speechSynthesis.getVoices();

    } else {

        voiceResponse.disabled = true;

    }


    /* CHECK MICROPHONE SUPPORT */

    if (
        !navigator.mediaDevices?.getUserMedia ||
        !window.MediaRecorder
    ) {

        voiceButton.disabled = true;

        voiceButton.title =
            "Audio recording is not supported.";

    } else {

        voiceButton.title =
            "Hold microphone to speak";

    }


    /* CONSENT WITHDRAWAL */

    aiConsent.addEventListener(

        "change",

        function () {

            if (!aiConsent.checked) {

                stop();

                voicePermissionAccepted = false;

            }

        }

    );


    /* CANCEL WHEN WINDOW LOSES FOCUS */

    window.addEventListener(

        "blur",

        function () {

            if (currentSession?.state === "recording") {

                cancelRecording(
                    "Voice recording cancelled."
                );

            }

        }

    );


    /* PAGE EXIT */

    window.addEventListener("pagehide", stop);


    /* EXPORT VOICE FUNCTIONS */

    window.MediAIVoice = {

        speak: speak,

        stop: stop

    };

});