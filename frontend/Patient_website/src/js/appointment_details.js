
document.addEventListener("DOMContentLoaded", () => {

  const toast = document.getElementById("toast");
  const cancelModal = document.getElementById("cancelModal");

  const cancelBtn = document.getElementById("cancelBtn");
  const rescheduleBtn =
    document.getElementById("rescheduleBtn");

  const keepAppointment =
    document.getElementById("keepAppointment");

  const confirmCancel =
    document.getElementById("confirmCancel");

  let toastTimeout;
  let previousFocus = null;

  // Toast Notification
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
      toast.classList.remove("show");
    }, 3000);
  }

  // Copy to Clipboard
  document.querySelectorAll(".copy-btn")
    .forEach(button => {
      button.addEventListener("click", async () => {
        const value = button.dataset.copy;

        try {
          await navigator.clipboard.writeText(value);
          showToast("Copied to clipboard!");
        } catch (error) {
          console.error("Copy failed:", error);
          showToast("Unable to copy. Please try again.");
        }
      });
    });

  // Reschedule Button
  rescheduleBtn.addEventListener("click", () => {
    // Replace with your real rescheduling page.
    showToast("Rescheduling page is not connected yet.");
  });

  // Open Cancel Modal
  cancelBtn.addEventListener("click", () => {
    previousFocus = document.activeElement;
    cancelModal.classList.add("show");
    cancelModal.setAttribute("aria-hidden", "false");
    keepAppointment.focus();
  });

  // Close Cancel Modal
  function closeCancelModal() {
    cancelModal.classList.remove("show");
    cancelModal.setAttribute("aria-hidden", "true");
    previousFocus?.focus();
  }

  keepAppointment.addEventListener(
    "click", closeCancelModal
  );

  cancelModal.addEventListener("click", (event) => {
    if (event.target === cancelModal) {
      closeCancelModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      cancelModal.classList.contains("show")
    ) {
      closeCancelModal();
    }

    if (
      event.key === "Tab" &&
      cancelModal.classList.contains("show")
    ) {
      const buttons = [
        keepAppointment,
        confirmCancel
      ];

      const first = buttons[0];
      const last = buttons[buttons.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // Cancel Confirmation (UI demo only)
  confirmCancel.addEventListener("click", () => {
    closeCancelModal();

    showToast(
      "Cancellation confirmed in demo. Backend not connected."
    );
  });

});
