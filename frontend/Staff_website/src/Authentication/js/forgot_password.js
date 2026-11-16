
/* =====================================
   MEDI HOUSE - FORGOT PASSWORD
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("forgotPasswordForm");

    const staffIdInput = document.getElementById("staffId");

    const resetButton = document.getElementById("resetButton");

    const message = document.getElementById("message");


    /* =====================================
       DISPLAY MESSAGE
    ===================================== */

    function showMessage(text, type) {

        message.textContent = text;

        message.className = "message show " + type;

    }


    /* =====================================
       CLEAR MESSAGE
    ===================================== */

    function clearMessage() {

        message.textContent = "";

        message.className = "message";

    }


    /* =====================================
       SEND PASSWORD RESET REQUEST
    ===================================== */

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        clearMessage();

        const staffId = staffIdInput.value.trim();


        // Check Staff ID
        if (!staffId) {

            showMessage(
                "Please enter your Staff ID.",
                "error"
            );

            staffIdInput.focus();

            return;

        }


        // Disable button while processing
        resetButton.disabled = true;

        resetButton.querySelector("span").textContent =
            "Sending...";


        try {

            /* =====================================
               SPRING BOOT BACKEND API
            ===================================== */

            const response = await fetch(
                "/api/auth/staff/forgot-password",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        staffId: staffId
                    })
                }
            );


            if (!response.ok) {

                throw new Error("Unable to process request.");

            }


            /* =====================================
               SUCCESS MESSAGE
            ===================================== */

            showMessage(
                "If this Staff ID is registered, password reset instructions will be sent to the associated email address.",
                "success"
            );

            form.reset();

        }

        catch (error) {

            console.error("Password reset error:", error);

            showMessage(
                "Unable to contact the server. Please try again later.",
                "error"
            );

        }

        finally {

            resetButton.disabled = false;

            resetButton.querySelector("span").textContent =
                "Send Reset Link";

        }

    });

});
