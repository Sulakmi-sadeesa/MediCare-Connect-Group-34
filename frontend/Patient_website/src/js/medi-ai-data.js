(function (window) {
    "use strict";

    const API_BASE_URL =
        window.MEDICARE_API_BASE_URL || "http://localhost:8080";
    const CLINIC_TIME_ZONE = "Asia/Colombo";
    const MONTHS = [
        "january", "february", "march", "april", "may", "june",
        "july", "august", "september", "october", "november", "december"
    ];

    function profileIntent(question) {
        const text = question.toLowerCase();
        const personal = /\b(my|me|i)\b/.test(text);

        if (/\ballerg(?:y|ies)\b/.test(text) && personal) {
            return "allergies";
        }
        if (/\bblood\s+(?:group|type)\b/.test(text) && personal) {
            return "bloodGroup";
        }
        if (/\b(?:how old am i|my age|what age am i)\b/.test(text)) {
            return "age";
        }
        if (/\b(?:my name|what is my name|what's my name)\b/.test(text)) {
            return "name";
        }
        if (/\bmy\b.*\b(?:basic patient information|patient details|patient profile|profile)\b/.test(text) ||
                /\b(?:basic patient information|patient details)\b/.test(text)) {
            return "basic";
        }
        return null;
    }

    function clinicDate(offsetDays = 0) {
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: CLINIC_TIME_ZONE,
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(new Date());
        const values = Object.fromEntries(
            parts.filter(part => part.type !== "literal")
                .map(part => [part.type, part.value])
        );
        const date = new Date(Date.UTC(
            Number(values.year),
            Number(values.month) - 1,
            Number(values.day) + offsetDays
        ));
        return date.toISOString().slice(0, 10);
    }

    function daysThroughClinicWeekEnd(startDate = clinicDate()) {
        const weekday = new Date(`${startDate}T00:00:00Z`).getUTCDay();
        return 7 - ((weekday + 6) % 7);
    }

    function validIsoDate(year, month, day) {
        const date = new Date(Date.UTC(year, month - 1, day));
        if (date.getUTCFullYear() !== year ||
                date.getUTCMonth() !== month - 1 ||
                date.getUTCDate() !== day) {
            return null;
        }
        return date.toISOString().slice(0, 10);
    }

    function parseNaturalDate(text) {
        let match = text.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
        if (match) {
            return validIsoDate(Number(match[1]), Number(match[2]), Number(match[3]));
        }

        match = text.match(/\b(\d{1,2})[./](\d{1,2})[./](20\d{2})\b/);
        if (match) {
            return validIsoDate(Number(match[3]), Number(match[2]), Number(match[1]));
        }

        const monthPattern = MONTHS.join("|");
        match = text.match(new RegExp(
            `\\b(${monthPattern})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d{2}))?\\b`,
            "i"
        ));
        if (match) {
            return validIsoDate(
                Number(match[3] || clinicDate().slice(0, 4)),
                MONTHS.indexOf(match[1].toLowerCase()) + 1,
                Number(match[2])
            );
        }

        match = text.match(new RegExp(
            `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthPattern})(?:\\s+(20\\d{2}))?\\b`,
            "i"
        ));
        if (match) {
            return validIsoDate(
                Number(match[3] || clinicDate().slice(0, 4)),
                MONTHS.indexOf(match[2].toLowerCase()) + 1,
                Number(match[1])
            );
        }

        return undefined;
    }

    function doctorNameFromQuestion(question) {
        const patterns = [
            /\b(?:for|with)\s+(?:dr\.?\s*)?([\p{L}][\p{L}.'-]*(?:\s+[\p{L}][\p{L}.'-]*){0,3})/iu,
            /\bdr\.?\s+([\p{L}][\p{L}.'-]*(?:\s+[\p{L}][\p{L}.'-]*){0,3})/iu,
            /\bdoctor\s+([\p{L}][\p{L}.'-]*(?:\s+[\p{L}][\p{L}.'-]*){0,3})/iu
        ];
        const stopWords =
            /\b(?:today|tomorrow|on|at|this|next|week|available|availability|time|slots?|appointments?|doctors?|is|are|there|any|the|who|which)\b/i;

        for (const pattern of patterns) {
            const match = question.match(pattern);
            if (!match) continue;

            const name = match[1]
                .split(stopWords)[0]
                .replace(/[?.!,;:]+$/g, "")
                .trim();
            if (name) return name;
        }
        return null;
    }

    function availabilityIntent(question) {
        const hasAvailability = /\b(available|availability|free|open|slots?)\b/i.test(question);
        const referencesDoctorOrAppointment =
            /\b(doctors?|dr\.?|appointments?|slots?)\b/i.test(question);
        if (!hasAvailability || !referencesDoctorOrAppointment) {
            return null;
        }

        const explicitDate = parseNaturalDate(question);
        if (explicitDate === null) {
            return { invalidDate: true };
        }

        let startDate = explicitDate || clinicDate();
        let days = 1;
        if (!explicitDate && /\bnext week\b/i.test(question)) {
            startDate = clinicDate(daysThroughClinicWeekEnd());
            days = 7;
        } else if (!explicitDate && /\bthis week\b/i.test(question)) {
            days = daysThroughClinicWeekEnd(startDate);
        } else if (!explicitDate && /\btomorrow\b/i.test(question)) {
            startDate = clinicDate(1);
        }

        return {
            startDate,
            days,
            doctorName: doctorNameFromQuestion(question),
            sinhala: /[\u0D80-\u0DFF]/.test(question)
        };
    }

    function detectIntent(question) {
        const field = profileIntent(question);
        if (field) {
            return {
                type: "patient",
                field,
                sinhala: /[\u0D80-\u0DFF]/.test(question)
            };
        }

        const availability = availabilityIntent(question);
        return availability
            ? { type: "availability", ...availability }
            : null;
    }

    async function getJson(url, token) {
        const headers = { Accept: "application/json" };
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }
        const response = await fetch(url, {
            headers,
            cache: "no-store"
        });
        if (!response.ok) {
            const error = new Error("Assistant data request failed.");
            error.status = response.status;
            throw error;
        }
        return response.json();
    }

    function allergyNotRecorded(value) {
        return !value || /^(none|n\/a|not recorded)$/i.test(value.trim());
    }

    function profileAnswer(profile, field, sinhala) {
        const name = profile.name || null;
        const age = Number.isInteger(profile.age) ? profile.age : null;
        const bloodGroup = profile.bloodGroup || null;
        const allergies = profile.allergies || null;
        const noAllergiesRecorded = allergyNotRecorded(allergies);

        if (sinhala) {
            if (field === "name") {
                return name
                    ? `ඔබගේ නම ${name} ලෙස පැතිකඩෙහි සටහන් වී ඇත.`
                    : "ඔබගේ නම පැතිකඩෙහි සටහන් කර නැත.";
            }
            if (field === "age") {
                return age == null
                    ? "ඔබගේ උපන් දිනය සටහන් කර නොමැති නිසා වයස ගණනය කළ නොහැක."
                    : `ඔබගේ වයස අවුරුදු ${age} කි.`;
            }
            if (field === "bloodGroup") {
                return bloodGroup
                    ? `ඔබගේ සටහන්ගත රුධිර වර්ගය ${bloodGroup} වේ.`
                    : "ඔබගේ පැතිකඩෙහි රුධිර වර්ගයක් සටහන් කර නැත.";
            }
            if (field === "allergies") {
                return noAllergiesRecorded
                    ? "ඔබගේ පැතිකඩෙහි අසාත්මිකතා තොරතුරු සටහන් කර නැත."
                    : `ඔබගේ පැතිකඩෙහි සටහන්ගත අසාත්මිකතා: ${allergies}.`;
            }
            return [
                "ඔබගේ මූලික රෝගී තොරතුරු:",
                `නම: ${name || "සටහන් කර නැත"}`,
                `වයස: ${age == null ? "උපන් දිනය සටහන් කර නැත" : `අවුරුදු ${age}`}`,
                `රුධිර වර්ගය: ${bloodGroup || "සටහන් කර නැත"}`,
                `අසාත්මිකතා: ${noAllergiesRecorded ? "සටහන් කර නැත" : allergies}`
            ].join("\n");
        }

        if (field === "name") {
            return name
                ? `Your name is recorded as ${name}.`
                : "Your name is not recorded in your patient profile.";
        }
        if (field === "age") {
            return age == null
                ? "Your date of birth is not recorded, so I cannot calculate your age."
                : `Your recorded age is ${age}.`;
        }
        if (field === "bloodGroup") {
            return bloodGroup
                ? `Your recorded blood group is ${bloodGroup}.`
                : "No blood group is recorded in your profile.";
        }
        if (field === "allergies") {
            return noAllergiesRecorded
                ? "No allergies are recorded in your profile."
                : `Your profile lists these recorded allergies: ${allergies}.`;
        }
        return [
            "Your basic patient information:",
            `Name: ${name || "Not recorded"}`,
            `Age: ${age == null ? "Cannot calculate; date of birth is not recorded" : age}`,
            `Blood group: ${bloodGroup || "Not recorded"}`,
            `Recorded allergies: ${noAllergiesRecorded ? "None recorded in your profile" : allergies}`
        ].join("\n");
    }

    function formatTime(value) {
        const [hourText, minuteText] = value.split(":");
        const hour = Number(hourText);
        const minute = minuteText || "00";
        return `${hour % 12 || 12}:${minute} ${hour < 12 ? "AM" : "PM"}`;
    }

    function formatDate(value) {
        return new Intl.DateTimeFormat("en-LK", {
            weekday: "long",
            day: "numeric",
            month: "long",
            timeZone: CLINIC_TIME_ZONE
        }).format(new Date(`${value}T12:00:00+05:30`));
    }

    function formatDoctor(doctor) {
        const name = /^dr\.?\s/i.test(doctor.doctorName)
            ? doctor.doctorName
            : `Dr. ${doctor.doctorName}`;
        const details = [doctor.specialty, doctor.department]
            .filter(Boolean)
            .join(" · ");
        return details ? `${name} (${details})` : name;
    }

    function availabilityAnswer(result, intent) {
        if (result.ambiguous) {
            const candidates = result.matchingDoctors.join(", ");
            return intent.sinhala
                ? `එම නමට ගැළපෙන වෛද්‍යවරු කිහිප දෙනෙක් සිටිති: ${candidates}. ඔබ අදහස් කළේ කවුරුන්දැයි පැහැදිලි කරන්න.`
                : `I found several doctors matching that name: ${candidates}. Which doctor did you mean?`;
        }

        if (!result.doctors.length) {
            if (intent.doctorName) {
                return intent.sinhala
                    ? "එම නමට ගැළපෙන සක්‍රීය වෛද්‍යවරයෙකු හමු නොවීය."
                    : "I could not find an active doctor matching that name.";
            }
            return intent.sinhala
                ? "සක්‍රීය වෛද්‍යවරුන්ගේ තොරතුරු දැනට නොමැත."
                : "No active doctors were found in the system.";
        }

        const availableDoctors = result.doctors.filter(doctor =>
            doctor.dates.some(date => date.timeSlots.length > 0)
        );
        const unconfiguredDoctors = result.doctors.filter(
            doctor => !doctor.scheduleConfigured
        );

        if (!availableDoctors.length) {
            if (unconfiguredDoctors.length === result.doctors.length) {
                return intent.sinhala
                    ? "මෙම වෛද්‍යවරුන්ගේ හමුවීම් කාලසටහන පද්ධතියේ සකසා නැත."
                    : "Appointment schedules are not configured in the system for these doctors.";
            }
            const rangeEnd = new Date(`${result.startDate}T12:00:00+05:30`);
            rangeEnd.setUTCDate(rangeEnd.getUTCDate() + result.days - 1);
            const range = result.days === 1
                ? formatDate(result.startDate)
                : `${formatDate(result.startDate)} through ${formatDate(rangeEnd.toISOString().slice(0, 10))}`;
            let answer = intent.sinhala
                ? `${range} සඳහා ලබාගත හැකි හමුවීම් වේලාවන් හමු නොවීය.`
                : `No available appointment slots were found for ${range}.`;
            if (unconfiguredDoctors.length) {
                answer += intent.sinhala
                    ? ` කාලසටහන සකසා නැති වෛද්‍යවරු: ${unconfiguredDoctors.map(doctor => doctor.doctorName).join(", ")}.`
                    : ` Availability is not configured for: ${unconfiguredDoctors.map(doctor => doctor.doctorName).join(", ")}.`;
            }
            return answer;
        }

        const lines = [intent.sinhala
            ? "ලබාගත හැකි වෛද්‍ය හමුවීම්:"
            : "Available appointment times:"];
        for (const doctor of availableDoctors) {
            lines.push(formatDoctor(doctor));
            for (const date of doctor.dates) {
                if (!date.timeSlots.length) continue;
                lines.push(
                    `${formatDate(date.date)}: ${date.timeSlots.map(formatTime).join(", ")}`
                );
            }
        }
        if (unconfiguredDoctors.length) {
            lines.push(intent.sinhala
                ? `කාලසටහන සකසා නැති වෛද්‍යවරු: ${unconfiguredDoctors.map(doctor => doctor.doctorName).join(", ")}.`
                : `Availability is not configured for: ${unconfiguredDoctors.map(doctor => doctor.doctorName).join(", ")}.`);
        }
        return lines.join("\n");
    }

    async function answerQuestion(question, token) {
        const intent = detectIntent(question);
        if (!intent) return null;

        if (intent.type === "patient") {
            if (!token) {
                return intent.sinhala
                    ? "ඔබගේ පුද්ගලික රෝගී තොරතුරු බැලීමට රෝගී ගිණුමට ඇතුළු වන්න."
                    : "Please sign in to the patient portal to access your own patient information.";
            }
            const profile = await getJson(
                `${API_BASE_URL}/api/assistant/patient-info`,
                token
            );
            return profileAnswer(profile, intent.field, intent.sinhala);
        }

        if (intent.invalidDate) {
            return intent.sinhala
                ? "කරුණාකර වලංගු අනාගත දිනයක් සඳහන් කරන්න."
                : "Please provide a valid future date for the availability search.";
        }

        const url = new URL(`${API_BASE_URL}/api/assistant/availability`);
        url.searchParams.set("startDate", intent.startDate);
        url.searchParams.set("days", String(intent.days));
        if (intent.doctorName) {
            url.searchParams.set("doctorName", intent.doctorName);
        }
        const result = await getJson(url.toString());
        return availabilityAnswer(result, intent);
    }

    window.MediAIData = {
        detectIntent,
        answerQuestion
    };
})(window);
