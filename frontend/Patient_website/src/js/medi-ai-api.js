/* MEDICARE CONNECT - MEDI AI API */

(function () {

    "use strict";

    const AI_BASE_URL = (
        window.MEDI_AI_API_BASE_URL || ""
    ).replace(/\/+$/, "");

    const AI_API_URL =
        `${AI_BASE_URL}/api/chat`;

    const TRANSCRIBE_API_URL =
        `${AI_BASE_URL}/api/transcribe`;


    /* COMMON API REQUEST */

    async function request(
        url,
        requestOptions,
        externalSignal,
        timeoutMs = 60000
    ) {

        const controller = new AbortController();

        let timedOut = false;

        const cancelRequest = function () {

            controller.abort();

        };

        if (externalSignal) {

            if (externalSignal.aborted) {

                controller.abort();

            } else {

                externalSignal.addEventListener(
                    "abort",
                    cancelRequest,
                    { once: true }
                );

            }

        }

        const timeout = setTimeout(function () {

            timedOut = true;

            controller.abort();

        }, timeoutMs);


        try {

            const response = await fetch(url, {

                ...requestOptions,

                signal: controller.signal

            });


            let data;

            try {

                data = await response.json();

            } catch (error) {

                if (error.name === "AbortError") {

                    throw error;

                }

                throw new Error(
                    "The AI server returned an invalid response."
                );

            }


            /* HANDLE SERVER ERRORS */

            if (!response.ok) {

                if (response.status === 429) {

                    throw new Error(
                        "AI request limit reached. Please try again later."
                    );

                }

                if (response.status === 403) {

                    throw new Error(
                        "AI access is unavailable. Check API permissions and billing."
                    );

                }

                if (response.status === 401) {

                    throw new Error(
                        "AI authentication failed."
                    );

                }

                if (response.status === 413) {

                    throw new Error(
                        "Audio recording exceeds the allowed size."
                    );

                }

                if (response.status === 415) {

                    throw new Error(
                        "Unsupported audio recording format."
                    );

                }

                if (response.status === 504) {

                    throw new Error(
                        "AI request timed out. Please try again."
                    );

                }

                throw new Error(

                    typeof data?.error === "string"

                        ? data.error

                        : "AI server request failed. Status: " +
                          response.status

                );

            }

            return data;


        } catch (error) {

            if (error.name === "AbortError") {

                throw new Error(

                    timedOut

                        ? "AI request timed out. Please try again."

                        : "AI request cancelled."

                );

            }

            if (error instanceof TypeError) {

                throw new Error(
                    "Unable to connect to the AI backend. Check whether the server is running and CORS is configured."
                );

            }

            throw error;


        } finally {

            clearTimeout(timeout);

            if (externalSignal) {

                externalSignal.removeEventListener(
                    "abort",
                    cancelRequest
                );

            }

        }

    }


    /* SEND TEXT MESSAGE TO MEDI AI */

    async function ask(question, options = {}) {

        if (
            typeof question !== "string" ||
            !question.trim()
        ) {

            throw new Error(
                "Please enter a question."
            );

        }

        if (question.trim().length > 2000) {

            throw new Error(
                "Question must not exceed 2000 characters."
            );

        }

        if (options.consent !== true) {

            throw new Error(
                "AI consent is required."
            );

        }


        const data = await request(

            AI_API_URL,

            {

                method: "POST",

                headers: {

                    "Content-Type": "application/json",

                    "Accept": "application/json"

                },

                body: JSON.stringify({

                    question: question.trim(),

                    consent: true,

                    language:
                        options.language || "en-US"

                })

            },

            options.signal,

            60000

        );


        /* EXTRACT AI ANSWER */

        const answer =

            data.reply ||
            data.answer ||
            data.response ||
            data.text ||
            data.message ||

            data.candidates?.[0]?.content?.parts

                ?.filter(part => !part.thought)

                .map(part => part.text || "")

                .join("\n");


        if (
            typeof answer !== "string" ||
            !answer.trim()
        ) {

            throw new Error(
                "Medi AI returned an empty or unsupported response."
            );

        }

        return answer.trim();

    }


    /* GET AUDIO FILE EXTENSION */

    function getAudioExtension(mimeType) {

        const type = mimeType
            .split(";")[0]
            .toLowerCase();

        const extensions = {

            "audio/webm": "webm",

            "audio/ogg": "ogg",

            "audio/wav": "wav",

            "audio/mp4": "m4a",

            "audio/mpeg": "mp3",

            "audio/aac": "aac",

            "audio/flac": "flac"

        };

        return extensions[type] || null;

    }


    /* SEND AUDIO FOR TRANSCRIPTION */

    async function transcribe(
        audioBlob,
        options = {}
    ) {

        /* VALIDATE AUDIO */

        if (
            !(audioBlob instanceof Blob) ||
            audioBlob.size === 0
        ) {

            throw new Error(
                "No audio recording available."
            );

        }


        /* VALIDATE AI CONSENT */

        if (options.consent !== true) {

            throw new Error(
                "AI consent is required."
            );

        }


        /* VALIDATE AUDIO SIZE - 5MB */

        const MAX_AUDIO_SIZE =
            5 * 1024 * 1024;

        if (audioBlob.size > MAX_AUDIO_SIZE) {

            throw new Error(
                "Audio recording exceeds the 5MB limit."
            );

        }


        /* VALIDATE AUDIO FORMAT */

        const extension =
            getAudioExtension(audioBlob.type);

        if (!extension) {

            throw new Error(
                "Unsupported audio recording format."
            );

        }


        /* PREPARE AUDIO UPLOAD */

        const formData = new FormData();

        formData.append(

            "audio",

            audioBlob,

            `voice-message.${extension}`

        );

        formData.append(

            "consent",

            "true"

        );

        formData.append(

            "language",

            options.language || "en-US"

        );


        /* UPLOAD AUDIO TO AI BACKEND */

        const data = await request(

            TRANSCRIBE_API_URL,

            {

                method: "POST",

                headers: {

                    "Accept": "application/json"

                },

                body: formData

            },

            options.signal,

            60000

        );


        /* EXTRACT TRANSCRIBED TEXT */

        const transcript = data.transcript;


        if (
            typeof transcript !== "string" ||
            !transcript.trim()
        ) {

            throw new Error(
                "No clear speech detected. Please try again."
            );

        }


        if (transcript.trim().length > 2000) {

            throw new Error(
                "Voice message is too long."
            );

        }

        return transcript.trim();

    }


    /* EXPOSE MEDI AI API FUNCTIONS */

    window.MediAI = {

        ask: ask,

        transcribe: transcribe

    };

})();