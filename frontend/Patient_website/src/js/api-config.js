/* MEDICARE CONNECT - API CONFIGURATION */

(function () {

    const isLocal =
        ["localhost", "127.0.0.1"].includes(
            window.location.hostname
        );


    /* SPRING BOOT BACKEND */

    window.MEDICARE_API_BASE_URL = isLocal
        ? "http://localhost:8080"
        : "https://medicare-backend-production-6de5061e.up.railway.app";


    /* MEDI AI BACKEND */

    window.MEDI_AI_API_BASE_URL = isLocal
        ? "http://localhost:3000"
        : "";

})();