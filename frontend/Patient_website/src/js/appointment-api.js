
const appointmentAPI = {
  async getMyAppointments() {
    return window.MediCareAPI.get(
      "/appointments/me"
    );
  },

  async bookAppointment(booking) {
    return window.MediCareAPI.post(
      "/appointments",
      {
        doctorId: booking.doctorId,
        appointmentTime: booking.appointmentTime,
        service: booking.service,
        notes: booking.notes || ""
      }
    );
  },

  async cancelAppointment(appointmentId) {
    return window.MediCareAPI.patch(
      `/appointments/${encodeURIComponent(appointmentId)}/cancel`,
      {}
    );
  },

  async rescheduleAppointment(appointmentId, appointmentTime) {
    return window.MediCareAPI.patch(
      `/appointments/${encodeURIComponent(appointmentId)}/reschedule`,
      { appointmentTime }
    );
  }
};

window.AppointmentAPI = appointmentAPI;
