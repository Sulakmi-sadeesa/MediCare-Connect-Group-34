
import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();

const PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const apiKey = process.env.GEMINI_API_KEY?.trim();
const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";


/* =========================================
   MIDDLEWARE
========================================= */

app.use(express.json());

app.use(express.static(__dirname));

const allowedOrigins = new Set([
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:5501",
    "http://127.0.0.1:5501"
]);

app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
    }
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }
    next();
});

app.get("/health", (_req, res) => {
    res.status(200).json({
        status: "UP",
        service: "medi-ai-assistant",
        provider: apiKey ? "gemini-with-free-fallback" : "free-fallback"
    });
});


/* =========================================
   AI CHAT API
========================================= */

app.post("/api/chat", async (req, res) => {

    try {
        const question = req.body.question;

        // Optional language from frontend
        const language = req.body.language;

        /* =========================================
           CHECK QUESTION
        ========================================= */

        if (
            typeof question !== "string" ||
            question.trim() === ""
        ) {

            return res.status(400).json({
                error: "Please enter a question."
            });

        }


        /* =========================================
           LANGUAGE SELECTION
        ========================================= */

        let languageInstruction = `
Detect the language of the user's question.

If the user asks in Sinhala, reply in Sinhala.
If the user asks in English, reply in English.
If the user uses Sinhala written with English
letters (Singlish), understand the question and
reply in natural Sinhala.

Use simple words and short explanations.
`;

        if (language === "si-LK") {

            languageInstruction = `
Reply in natural Sinhala using Sinhala script.
Understand Sinhala, English and Singlish questions.
Keep medical explanations clear and simple.
`;

        } else if (language === "en-US") {

            languageInstruction = `
Reply in clear, simple English.
Understand Sinhala, English and Singlish questions.
`;

        }


        /* =========================================
           MEDI AI SYSTEM INSTRUCTIONS
        ========================================= */

        const instructions = `
You are Medi AI Assistant, a friendly health
information assistant.

Your job is to provide clear, simple and useful
GENERAL health information.

LANGUAGE RULES:

${languageInstruction}

IMPORTANT MEDICAL SAFETY RULES:

1. Do not claim to be a doctor.

2. Do not make a definite diagnosis.

3. Do not prescribe prescription medicines.

4. Do not tell users to stop or change
   prescribed medication.

5. If the user describes a medical emergency,
   advise them to seek emergency medical care
   immediately.

6. Explain medical topics in simple language.

7. If appropriate, mention when the user should
   contact a doctor.

8. Do not pretend to know the user's private
   medical records.

9. If the user asks about personal medical
   records, lab reports, previous appointments,
   medications or private health history,
   explain that those records are not connected
   unless the relevant information is provided.

10. Keep answers reasonably concise and
    easy to understand.

11. This assistant provides general health
    information and is not a substitute for
    professional medical advice.

12. Never invent patient information,
    medical reports or test results.

13. If symptoms suggest a serious condition,
    encourage prompt professional assessment.

Answer the user's question now.
`;


        let answer = null;

        if (apiKey) {
            try {
                const geminiUrl =
                    "https://generativelanguage.googleapis.com/v1beta/models/" +
                    encodeURIComponent(model) + ":generateContent";

                const providerResponse = await fetch(geminiUrl, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "x-goog-api-key": apiKey
                    },
                    body: JSON.stringify({
                        system_instruction: {
                            parts: [{ text: instructions }]
                        },
                        contents: [{
                            role: "user",
                            parts: [{ text: question }]
                        }],
                        generationConfig: {
                            temperature: 0.4,
                            maxOutputTokens: 700
                        }
                    })
                });

                const providerData = await providerResponse.json();
                if (providerResponse.ok) {
                    answer = providerData.candidates?.[0]?.content?.parts
                        ?.map(part => part.text)
                        .filter(Boolean)
                        .join("");
                } else {
                    console.error(
                        "Gemini API Error:",
                        providerData.error?.message || providerResponse.status
                    );
                }
            } catch (error) {
                console.error("Gemini connection error:", error.message);
            }
        }

        if (!answer?.trim()) {
            const fallbackResponse = await fetch(
                "https://text.pollinations.ai/",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        messages: [
                            { role: "system", content: instructions },
                            { role: "user", content: question }
                        ],
                        model: "openai",
                        private: true,
                        safe: true
                    })
                }
            );

            if (!fallbackResponse.ok) {
                return res.status(502).json({
                    error: "Medi AI could not reach a free provider right now."
                });
            }

            answer = await fallbackResponse.text();
        }


        /* =========================================
           SEND ANSWER
        ========================================= */

        res.json({

            answer: answer?.trim() ||
                "Sorry, no answer was generated."

        });


    } catch (error) {

        console.error("Medi AI Error:", error);

        res.status(500).json({

            error:
                "Sorry, I couldn't process your question right now."

        });

    }

});


/* =========================================
   START SERVER
========================================= */

app.listen(PORT, () => {

    console.log(
        `Medi AI Assistant running at http://localhost:${PORT}`
    );

});
