
import express from "express";
import OpenAI from "openai";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();

const PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


/* =========================================
   OPENAI CLIENT
========================================= */

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});


/* =========================================
   MIDDLEWARE
========================================= */

app.use(express.json());

app.use(express.static(__dirname));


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


        /* =========================================
           OPENAI RESPONSE
        ========================================= */

        const response = await client.responses.create({

            model: "gpt-5.1",

            instructions: instructions,

            input: question

        });


        /* =========================================
           SEND ANSWER
        ========================================= */

        res.json({

            answer: response.output_text ||
                "Sorry, no answer was generated."

        });


    } catch (error) {

        console.error("OpenAI API Error:", error);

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
