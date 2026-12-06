// Medicare Connect API Configuration

(function () {

    // Detect local development environment
    const isLocal = [
        "localhost",
        "127.0.0.1"
    ].includes(window.location.hostname);

    // Spring Boot Backend
    window.MEDICARE_API_BASE_URL = isLocal
        ? "http://localhost:8080"
        : "https://medicare-backend-production-6de5061e.up.railway.app";

    // Medi AI Backend
    window.MEDI_AI_API_BASE_URL = isLocal
        ? "http://localhost:3000"
        : "";

})();