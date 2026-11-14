
/**
 * MediCare Connect
 * Patient Appointment API
 */

(() => {
  "use strict";

  function getClient() {
    if (!window.MediCareAPI) {
      throw new Error(
        "MediCareAPI is not loaded. Load api.js first."
      );
    }

    return window.MediCareAPI;
  }

  function validateId(id) {
    const value = Number(id);

    if (!Number.isSafeInteger(value) || value <= 0) {
      throw new Error("Invalid appointment ID.");
    }

    return value;
  }

  function validateBooking(booking) {
    if (!booking || typeof booking !== "object") {
      throw new Error("Booking information is required.");
    }

    const doctorId = Number(booking.doctorId);

    if (!Number.isSafeInteger(doctorId) || doctorId <= 0) {
      throw new Error("Please select a valid doctor.");
    }

    if (!booking.appointmentTime) {
      throw new Error("Please select an appointment time.");
    }

    if (!booking.service || !booking.service.trim()) {
      throw new Error("Please select a service.");
    }

    return {
      doctorId,
      appointmentTime: booking.appointmentTime,
      service: booking.service.trim(),
      notes: (booking.notes || "").trim()
    };
  }

  const appointmentAPI = {
    async getMyAppointments() {
      return getClient().get("/appointments/me");
    },

    async bookAppointment(booking) {
      const payload = validateBooking(booking);

      return getClient().post(
        "/appointments",
        payload
      );
    },

    async cancelAppointment(appointmentId) {
      const id = validateId(appointmentId);

      return getClient().patch(
        `/appointments/${id}/cancel`
      );
    },

    async rescheduleAppointment(
      appointmentId,
      appointmentTime
    ) {
      const id = validateId(appointmentId);

      if (!appointmentTime) {
        throw new Error(
          "Please select a new appointment time."
        );
      }

      return getClient().patch(
        `/appointments/${id}/reschedule`,
        { appointmentTime }
      );
    }
  };

  window.AppointmentAPI =
    Object.freeze(appointmentAPI);
})();
