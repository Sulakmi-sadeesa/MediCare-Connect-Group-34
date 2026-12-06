/* MEDICARE CONNECT - API CONFIGURATION */

const isLocal =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";


/* SPRING BOOT BACKEND */

window.MEDICARE_API_BASE_URL = isLocal

    ? "http://localhost:8080"

    : "https://medicare-backend-production-6de5061e.up.railway.app";


/* MEDI AI NODE.JS BACKEND */

window.MEDI_AI_API_BASE_URL = isLocal

    ? "http://localhost:3000"

    : "https://cooperative-empathy-production-a3032df2.up.railway.app";
