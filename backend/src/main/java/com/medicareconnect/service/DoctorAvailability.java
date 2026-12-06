package com.medicareconnect.service;

import com.medicareconnect.entity.Doctor;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class DoctorAvailability {

    private static final String DEFAULT_DAYS =
            "Monday, Tuesday, Wednesday, Thursday, Friday";
    private static final String DEFAULT_SCHEDULE =
            "Mon-Fri: 09:00-13:00";
    private static final Pattern DAY = Pattern.compile(
            "(?i)\\b(monday|mon|tuesday|tues|tue|wednesday|wed|" +
                    "thursday|thurs|thur|thu|friday|fri|saturday|sat|sunday|sun)\\b"
    );
    private static final Pattern DAY_RANGE = Pattern.compile(
            "(?i)\\b(monday|mon|tuesday|tues|tue|wednesday|wed|" +
                    "thursday|thurs|thur|thu|friday|fri|saturday|sat|sunday|sun)" +
                    "\\s*(?:-|–|—|to)\\s*" +
                    "(monday|mon|tuesday|tues|tue|wednesday|wed|" +
                    "thursday|thurs|thur|thu|friday|fri|saturday|sat|sunday|sun)\\b"
    );
    private static final Pattern TIME_RANGE = Pattern.compile(
            "(?<!\\d)((?:[01]?\\d|2[0-3])[:.][0-5]\\d)\\s*(?:-|–|—|to)\\s*" +
                    "((?:[01]?\\d|2[0-3])[:.][0-5]\\d)(?!\\d)",
            Pattern.CASE_INSENSITIVE
    );

    private DoctorAvailability() {}

    public static void ensureAvailable(Doctor doctor, LocalDateTime requestedTime) {
        String schedule = doctor.schedule == null || doctor.schedule.isBlank()
                ? DEFAULT_SCHEDULE
                : doctor.schedule;
        Set<DayOfWeek> scheduleDays = parseDays(schedule);
        Set<DayOfWeek> availableDays = scheduleDays.isEmpty()
                ? parseDays(
                doctor.availableDays == null || doctor.availableDays.isBlank()
                        ? DEFAULT_DAYS
                        : doctor.availableDays
                )
                : scheduleDays;
        if (availableDays.isEmpty()) {
            throw unavailable("Doctor availability is not configured.");
        }
        if (!availableDays.contains(requestedTime.getDayOfWeek())) {
            throw unavailable("The doctor is not available on the selected day.");
        }

        Matcher ranges = TIME_RANGE.matcher(schedule);
        while (ranges.find()) {
            LocalTime start = parseTime(ranges.group(1));
            LocalTime end = parseTime(ranges.group(2));
            if (start.isBefore(end) &&
                    !requestedTime.toLocalTime().isBefore(start) &&
                    requestedTime.toLocalTime().isBefore(end)) {
                return;
            }
        }
        throw unavailable("The selected time is outside the doctor's available hours.");
    }

    public static List<LocalTime> availableSlots(
            Doctor doctor,
            LocalDate date,
            Set<LocalTime> bookedTimes
    ) {
        String schedule = doctor.schedule == null || doctor.schedule.isBlank()
                ? DEFAULT_SCHEDULE
                : doctor.schedule;
        Set<DayOfWeek> scheduleDays = parseDays(schedule);
        Set<DayOfWeek> availableDays = scheduleDays.isEmpty()
                ? parseDays(
                doctor.availableDays == null || doctor.availableDays.isBlank()
                        ? DEFAULT_DAYS
                        : doctor.availableDays
                )
                : scheduleDays;
        if (!availableDays.contains(date.getDayOfWeek())) {
            return List.of();
        }

        List<LocalTime> slots = new ArrayList<>();
        Matcher ranges = TIME_RANGE.matcher(schedule);
        while (ranges.find()) {
            LocalTime start = parseTime(ranges.group(1));
            LocalTime end = parseTime(ranges.group(2));
            for (LocalTime slot = start;
                 start.isBefore(end) && !slot.plusMinutes(30).isAfter(end);
                 slot = slot.plusMinutes(30)) {
                if (!bookedTimes.contains(slot) &&
                        (date.isAfter(LocalDate.now()) ||
                                slot.isAfter(LocalTime.now()))) {
                    slots.add(slot);
                }
            }
        }
        return slots;
    }

    public static boolean hasExplicitSchedule(Doctor doctor) {
        if (doctor == null ||
                doctor.schedule == null ||
                doctor.schedule.isBlank() ||
                !TIME_RANGE.matcher(doctor.schedule).find()) {
            return false;
        }

        if (!parseDays(doctor.schedule).isEmpty()) {
            return true;
        }
        return doctor.availableDays != null &&
                !parseDays(doctor.availableDays).isEmpty();
    }

    public static List<LocalTime> configuredAvailableSlots(
            Doctor doctor,
            LocalDate date,
            Set<LocalTime> bookedTimes,
            LocalDate clinicToday,
            LocalTime clinicNow
    ) {
        if (!hasExplicitSchedule(doctor)) {
            return List.of();
        }

        Set<DayOfWeek> configuredDays = parseDays(doctor.schedule);
        if (configuredDays.isEmpty()) {
            configuredDays = parseDays(doctor.availableDays);
        }
        if (!configuredDays.contains(date.getDayOfWeek())) {
            return List.of();
        }

        Set<LocalTime> availableSlots = new LinkedHashSet<>();
        Matcher ranges = TIME_RANGE.matcher(doctor.schedule);
        while (ranges.find()) {
            LocalTime start = parseTime(ranges.group(1));
            LocalTime end = parseTime(ranges.group(2));
            for (LocalTime slot = start;
                 start.isBefore(end) && !slot.plusMinutes(30).isAfter(end);
                 slot = slot.plusMinutes(30)) {
                if (date.equals(clinicToday) && !slot.isAfter(clinicNow)) {
                    continue;
                }
                LocalTime currentSlot = slot;
                boolean overlapsBooking = bookedTimes.stream()
                        .anyMatch(bookedTime ->
                                bookedTime.isBefore(currentSlot.plusMinutes(30)) &&
                                        bookedTime.plusMinutes(30).isAfter(currentSlot));
                if (!overlapsBooking) {
                    availableSlots.add(slot);
                }
            }
        }
        return List.copyOf(availableSlots);
    }

    private static LocalTime parseTime(String value) {
        String[] parts = value.replace('.', ':').split(":");
        return LocalTime.of(
                Integer.parseInt(parts[0]),
                Integer.parseInt(parts[1])
        );
    }

    private static Set<DayOfWeek> parseDays(String text) {
        EnumSet<DayOfWeek> days = EnumSet.noneOf(DayOfWeek.class);
        Matcher ranges = DAY_RANGE.matcher(text);
        while (ranges.find()) {
            addRange(days, dayOfWeek(ranges.group(1)), dayOfWeek(ranges.group(2)));
        }
        Matcher individualDays = DAY.matcher(text);
        while (individualDays.find()) {
            days.add(dayOfWeek(individualDays.group(1)));
        }
        return days;
    }

    private static void addRange(
            Set<DayOfWeek> days,
            DayOfWeek start,
            DayOfWeek end
    ) {
        int day = start.getValue();
        for (int count = 0; count < 7; count++) {
            days.add(DayOfWeek.of(day));
            if (day == end.getValue()) return;
            day = day % 7 + 1;
        }
    }

    private static DayOfWeek dayOfWeek(String value) {
        return switch (value.substring(0, 3).toLowerCase()) {
            case "mon" -> DayOfWeek.MONDAY;
            case "tue" -> DayOfWeek.TUESDAY;
            case "wed" -> DayOfWeek.WEDNESDAY;
            case "thu" -> DayOfWeek.THURSDAY;
            case "fri" -> DayOfWeek.FRIDAY;
            case "sat" -> DayOfWeek.SATURDAY;
            case "sun" -> DayOfWeek.SUNDAY;
            default -> throw new IllegalArgumentException("Invalid day name");
        };
    }

    private static ResponseStatusException unavailable(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
