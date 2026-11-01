
import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* =========================================
   MIDDLEWARE
========================================= */

app.use(express.json());
app.use(express.static(__dirname));

/* =========================================
   GEMINI API CONFIGURATION
========================================= */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const API_BASE =
    "https://generativelanguage.googleapis.com/v1beta";

if (!GEMINI_API_KEY) {
    console.error(
        "ERROR: GEMINI_API_KEY missing in .env"
    );
    process.exit(1);
}

/* =========================================
   CORRECT COMMON SINHALA SPELLING ERRORS
========================================= */

function correctSinhalaSpelling(message) {

    let text = String(message ?? "");

    const corrections = [
        ["අත්යවශ්ය", "අත්‍යවශ්‍ය"],
        ["ප්රමාණවත්", "ප්‍රමාණවත්"],
        ["ධාන්ය", "ධාන්‍ය"],
        ["ප්රෝටීන්", "ප්‍රෝටීන්"],
        ["ව්යායාම", "ව්‍යායාම"],
        ["සාමාන්ය", "සාමාන්‍ය"],
        ["සෞඛ්ය", "සෞඛ්‍ය"],
        ["වෛද්යවරයකු", "වෛද්‍යවරයකු"],
        ["වෛද්යවරයා", "වෛද්‍යවරයා"],
        ["වෛද්ය", "වෛද්‍ය"],
        ["පෝෂ්ය", "පෝෂ්‍ය"],
        ["අධ්යාපනය", "අධ්‍යාපනය"],
        ["විද්යාව", "විද්‍යාව"],
        ["විද්යාත්මක", "විද්‍යාත්මක"],
        ["ක්රියාකාරකම්", "ක්‍රියාකාරකම්"],
        ["ක්රමය", "ක්‍රමය"],
        ["ප්රතිකාර", "ප්‍රතිකාර"],
        ["ප්රතිඵල", "ප්‍රතිඵල"],
        ["ප්රධාන", "ප්‍රධාන"],
        ["ප්රශ්න", "ප්‍රශ්න"],
        ["ප්රයෝජන", "ප්‍රයෝජන"],
        ["ප්රවේශම්", "ප්‍රවේශම්"],
        ["ශාරීරික", "ශාරීරික"]
    ];

    for (const [wrong, correct] of corrections) {
        text = text.replaceAll(wrong, correct);
    }

    return text.normalize("NFC");
}

/* =========================================
   CLEAN AI RESPONSE FORMAT
========================================= */

function cleanAIAnswer(message) {

    let text = correctSinhalaSpelling(message);

    // Remove code block markers
    text = text.replace(/```[\w-]*\n?/g, "");

    // Keep text from Markdown links
    text = text.replace(
        /\[([^\]]+)\]\([^)]+\)/g,
        "$1"
    );

    // Remove Markdown heading markers
    text = text.replace(
        /^\s*#{1,6}\s*/gm,
        ""
    );

    // Convert:
    // 1. **මාතෘකාව:** විස්තරය
    // To:
    // 1. මාතෘකාව - විස්තරය

    text = text.replace(
        /^(\s*\d+[.)]\s*)\*\*(.+?)\*\*\s*[:：]?\s*/gm,
        (_, number, heading) => {
            return (
                number +
                heading.replace(/[:：]\s*$/, "") +
                " - "
            );
        }
    );

    // Convert:
    // 1. මාතෘකාව: විස්තරය
    // To:
    // 1. මාතෘකාව - විස්තරය

    text = text.replace(
        /^(\s*\d+[.)]\s*)([^:\n]{3,90})[:：]\s*/gm,
        (_, number, heading) => {
            return number + heading.trim() + " - ";
        }
    );

    // Remove remaining Markdown formatting
    text = text.replace(/\*\*/g, "");
    text = text.replace(/[*_`~]/g, "");

    // Remove decorative bullet symbols
    text = text.replace(
        /^\s*[•●▪]\s*/gm,
        ""
    );

    // Remove invisible control characters
    text = text.replace(
        /[\u200B\uFEFF\u202A-\u202E\u2066-\u2069]/g,
        ""
    );

    // Keep Sinhala characters and line breaks
    text = text.replace(/[ \t]+/g, " ");
    text = text.replace(/\n{3,}/g, "\n\n");

    return text.trim();
}

/* =========================================
   SINHALA WRITING INSTRUCTIONS
========================================= */

const sinhalaWritingRules = `
SINHALA LANGUAGE QUALITY RULES:

When replying in Sinhala:

1. Write in natural, clear Sri Lankan Sinhala.

2. Use correct standard Sinhala Unicode spelling.

3. Pay special attention to Sinhala conjunct letters,
   especially යංශය and රකාරාංශය.

4. Use the correct Sinhala spelling of medical and
   general health terms.

5. NEVER write these incorrect forms:
   අත්යවශ්ය
   ප්රමාණවත්
   ධාන්ය
   ප්රෝටීන්
   ව්යායාම
   සාමාන්ය
   සෞඛ්ය
   වෛද්යවරයකු

6. ALWAYS use these correct forms:
   අත්‍යවශ්‍ය
   ප්‍රමාණවත්
   ධාන්‍ය
   ප්‍රෝටීන්
   ව්‍යායාම
   සාමාන්‍ය
   සෞඛ්‍ය
   වෛද්‍යවරයකු

7. Prefer familiar Sinhala medical vocabulary.

8. Avoid unnecessary English words in Sinhala answers.

9. Do not mix random English letters with Sinhala words.

10. Do not output Markdown formatting symbols such as:
    **, ###, or decorative asterisks.

11. For numbered health tips, use this exact style:

    1. සමබල ආහාර වේලක් ගන්න - එළවළු සහ පලතුරු ආහාරයට ගන්න.
    2. ප්‍රමාණවත් ජලය පානය කරන්න - දවස පුරා ජලය පානය කරන්න.
    3. ව්‍යායාම කරන්න - දිනපතා ශාරීරික ක්‍රියාකාරකම්වල නිරත වන්න.

12. Use normal sentences and clear punctuation.

13. Before responding, check Sinhala spelling,
    grammar, and sentence clarity.

14. Never invent meaningless Sinhala words.

15. Preserve medical accuracy. Do not change the
    meaning of medical advice just to simplify wording.
`;

/* =========================================
   WAIT FUNCTION
========================================= */

function wait(ms) {
    return new Promise(resolve => {
        setTimeout(resolve, ms);
    });
}

/* =========================================
   FIND AVAILABLE GEMINI MODELS
========================================= */

async function getAvailableModels() {

    const response = await fetch(
        `${API_BASE}/models`,
        {
            headers: {
                "x-goog-api-key": GEMINI_API_KEY
            }
        }
    );

    if (!response.ok) {
        throw new Error(
            `Unable to list models: HTTP ${response.status}`
        );
    }

    const data = await response.json();

    const models = (data.models || [])
        .filter(model =>
            model.supportedGenerationMethods
                ?.includes("generateContent")
        )
        .map(model => model.name)
        .filter(name =>
            name.includes("flash") &&
            !name.includes("image") &&
            !name.includes("tts") &&
            !name.includes("live")
        );

    return models;
}

/* =========================================
   SEND REQUEST TO GEMINI
========================================= */

async function askGemini(
    modelName,
    question,
    instructions
) {

    const url =
        `${API_BASE}/${modelName}:generateContent`;

    const requestBody = {

        system_instruction: {
            parts: [
                { text: instructions }
            ]
        },

        contents: [
            {
                role: "user",
                parts: [
                    { text: question }
                ]
            }
        ]

    };

    /* AUTOMATIC RETRY */

    for (let attempt = 1; attempt <= 3; attempt++) {

        try {

            const response = await fetch(url, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": GEMINI_API_KEY
                },

                body: JSON.stringify(requestBody)

            });

            const data = await response.json();

            if (response.ok) {

                const answer =
                    data.candidates?.[0]?.content?.parts
                        ?.filter(part => part.text)
                        .map(part => part.text)
                        .join("\n");

                if (answer) {
                    return answer;
                }

                throw new Error(
                    "Gemini returned no text response."
                );
            }

            const errorMessage =
                data.error?.message ||
                `HTTP ${response.status}`;

            console.error(
                `${modelName}: ${errorMessage}`
            );

            const temporaryError =
                [429, 500, 502, 503, 504]
                    .includes(response.status);

            if (temporaryError && attempt < 3) {

                console.log(
                    `Retrying ${modelName} (${attempt}/2)...`
                );

                await wait(attempt * 2000);
                continue;
            }

            const error = new Error(errorMessage);
            error.status = response.status;

            throw error;

        } catch (error) {

            if (error.status) {
                throw error;
            }

            if (attempt === 3) {
                throw error;
            }

            console.log(
                `Connection retry ${attempt}/2...`
            );

            await wait(attempt * 2000);
        }
    }
}

/* =========================================
   MEDI AI CHAT API
========================================= */

app.post("/api/chat", async (req, res) => {

    try {

        const question = req.body?.question;
        const language = req.body?.language;

        /* VALIDATE QUESTION */

        if (
            typeof question !== "string" ||
            question.trim() === ""
        ) {

            return res.status(400).json({
                error: "Please enter a question."
            });

        }

        /* =====================================
           LANGUAGE SETTINGS
        ===================================== */

        let languageRule = `
Detect the user's language automatically.

Reply in Sinhala for Sinhala questions.

Reply in English for English questions.

Understand Singlish and reply in Sinhala.
`;

        if (language === "si-LK") {

            languageRule =
                "Always reply in natural Sinhala script.";

        } else if (language === "en-US") {

            languageRule =
                "Always reply in simple English.";

        }

        /* =====================================
           MEDI AI INSTRUCTIONS
        ===================================== */

        const instructions = `
You are Medi AI Assistant.

You are a friendly and helpful
general health information assistant.

LANGUAGE:

${languageRule}

${sinhalaWritingRules}

RESPONSE FORMAT:

1. Use plain text only.
2. Do not use Markdown bold or heading markers.
3. Write numbered lists as 1. 2. 3.
4. For list items with a heading, separate
   the heading and explanation using " - ".
5. Keep paragraphs short and readable.
6. Never include meaningless symbols.
7. Do not invent facts or medical information.

MEDICAL SAFETY RULES:

1. Provide general health information.
2. Respond naturally to greetings.
3. Do not claim to be a doctor.
4. Do not give definite diagnoses.
5. Do not prescribe prescription medicines.
6. Do not advise stopping prescribed medication.
7. For medical emergencies, recommend
   immediate emergency medical care.
8. Recommend consulting a doctor when appropriate.
9. Never invent personal medical records.
10. Explain that private patient records
    are not connected to this chat.
11. Keep responses clear, simple and concise.
12. This assistant is not a substitute
    for professional medical advice.
`;

        /* =====================================
           GET AVAILABLE MODELS
        ===================================== */

        let models = [];

        try {

            models = await getAvailableModels();

        } catch (error) {

            console.error(
                "Model list error:",
                error.message
            );

        }

        /* =====================================
           PRIORITY MODELS
        ===================================== */

        const preferredModels = [
            "models/gemini-3.8-flash"
        ];

        const modelList = [
            ...new Set([
                ...preferredModels,
                ...models
            ])
        ];

        /* =====================================
           TRY MODELS ONE BY ONE
        ===================================== */

        let answer = null;
        let lastError = null;

        for (const modelName of modelList) {

            try {

                console.log(
                    `Trying model: ${modelName}`
                );

                answer = await askGemini(
                    modelName,
                    question,
                    instructions
                );

                if (answer) {

                    console.log(
                        `Success: ${modelName}`
                    );

                    break;
                }

            } catch (error) {

                lastError = error;

                console.error(
                    `Model failed: ${modelName}`,
                    error.message
                );

                if (
                    error.status === 401 ||
                    error.status === 403
                ) {
                    break;
                }
            }
        }

        /* =====================================
           RETURN CLEAN AI RESPONSE
        ===================================== */

        if (answer) {

            const cleanedAnswer =
                cleanAIAnswer(answer);

            return res.json({
                answer: cleanedAnswer
            });

        }

        /* =====================================
           HANDLE FAILED MODELS
        ===================================== */

        console.error(
            "All Gemini models failed:",
            lastError?.message
        );

        return res.status(503).json({

            error:
                "Medi AI is temporarily unavailable. " +
                "Please try again shortly."

        });

    } catch (error) {

        console.error(
            "Medi AI Server Error:",
            error.message
        );

        return res.status(500).json({

            error:
                "Sorry, Medi AI could not process " +
                "your question right now."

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
