package com.medicareconnect.controller;

import com.medicareconnect.entity.*;
import com.medicareconnect.repository.AuditLogRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/admin/analytics")
@Transactional(readOnly = true)
public class AdminAnalyticsController {

    @PersistenceContext
    private EntityManager entityManager;

    private final AuditLogRepository auditLogs;

    public AdminAnalyticsController(
            AuditLogRepository auditLogs
    ) {
        this.auditLogs = auditLogs;
    }

    // Dashboard summary response
    public record DashboardSummary(
            long totalPatients,
            long totalDoctors,
            long activeDoctors,
            long totalStaff,
            long activeStaff,
            long totalAppointments,
            long todayAppointments,
            long completedAppointments,
            long pendingAppointments,
            long totalPrescriptions,
            long totalMedicalReports,
            long totalMedicines,
            long lowStockMedicines,
            long totalAuditLogs,
            BigDecimal paidRevenueLkr
    ) {}

    // Appointment chart response
    public record StatusCount(
            String status,
            long count
    ) {}

    // Monthly revenue chart response
    public record MonthlyRevenue(
            String month,
            BigDecimal revenue,
            long payments
    ) {}

    // Pharmacy stock response
    public record StockSummary(
            long totalMedicines,
            long activeMedicines,
            long lowStockMedicines,
            long outOfStockMedicines,
            long totalStockUnits
    ) {}

    // Department journey response
    public record DepartmentSummary(
            String department,
            long totalVisits,
            long checkedIn,
            long inProgress,
            long completed,
            long cancelled
    ) {}

    // Recent audit activity response
    public record ActivityView(
            Long id,
            Long actorUserId,
            String actorRole,
            String action,
            String module,
            String status,
            LocalDateTime createdAt
    ) {}

    // Get summary statistics for the admin dashboard
    @GetMapping("/dashboard")
    public DashboardSummary dashboard() {

        LocalDate today = LocalDate.now();

        LocalDateTime start = today.atStartOfDay();
        LocalDateTime end = today.plusDays(1).atStartOfDay();

        long totalPatients = count(
                "SELECT COUNT(p) FROM Patient p"
        );

        long totalDoctors = count(
                "SELECT COUNT(d) FROM Doctor d"
        );

        long activeDoctors = count(
                "SELECT COUNT(d) FROM Doctor d " +
                "WHERE d.active = true"
        );

        long totalStaff = count(
                "SELECT COUNT(s) FROM Staff s"
        );

        long activeStaff = count(
                "SELECT COUNT(s) FROM Staff s " +
                "WHERE s.active = true"
        );

        long totalAppointments = count(
                "SELECT COUNT(a) FROM Appointment a"
        );

        long todayAppointments = entityManager
                .createQuery(
                        "SELECT COUNT(a) FROM Appointment a " +
                        "WHERE a.appointmentTime >= :start " +
                        "AND a.appointmentTime < :end",
                        Long.class
                )
                .setParameter("start", start)
                .setParameter("end", end)
                .getSingleResult();

        long completedAppointments = entityManager
                .createQuery(
                        "SELECT COUNT(a) FROM Appointment a " +
                        "WHERE a.status = :status",
                        Long.class
                )
                .setParameter(
                        "status",
                        Appointment.Status.COMPLETED
                )
                .getSingleResult();

        long pendingAppointments = entityManager
                .createQuery(
                        "SELECT COUNT(a) FROM Appointment a " +
                        "WHERE a.status IN :statuses",
                        Long.class
                )
                .setParameter(
                        "statuses",
                        List.of(
                                Appointment.Status.BOOKED,
                                Appointment.Status.CONFIRMED
                        )
                )
                .getSingleResult();

        long totalPrescriptions = count(
                "SELECT COUNT(p) FROM Prescription p"
        );

        long totalMedicalReports = count(
                "SELECT COUNT(r) FROM MedicalReport r"
        );

        long totalMedicines = count(
                "SELECT COUNT(m) FROM Medicine m"
        );

        long lowStockMedicines = count(
                "SELECT COUNT(m) FROM Medicine m " +
                "WHERE m.active = true " +
                "AND m.stockQuantity <= m.reorderLevel"
        );

        long totalAuditLogs = auditLogs.count();

        BigDecimal paidRevenue = paidRevenueBetween(
                null,
                null
        );

        return new DashboardSummary(
                totalPatients,
                totalDoctors,
                activeDoctors,
                totalStaff,
                activeStaff,
                totalAppointments,
                todayAppointments,
                completedAppointments,
                pendingAppointments,
                totalPrescriptions,
                totalMedicalReports,
                totalMedicines,
                lowStockMedicines,
                totalAuditLogs,
                paidRevenue
        );
    }

    // Get appointment counts grouped by status
    @GetMapping("/appointments")
    public List<StatusCount> appointmentStatistics() {

        List<Object[]> results = entityManager
                .createQuery(
                        "SELECT a.status, COUNT(a) " +
                        "FROM Appointment a " +
                        "GROUP BY a.status",
                        Object[].class
                )
                .getResultList();

        Map<String, Long> counts = new LinkedHashMap<>();

        // Include statuses with zero appointments
        for (Appointment.Status status :
                Appointment.Status.values()) {
            counts.put(status.name(), 0L);
        }

        for (Object[] row : results) {
            String status = ((Appointment.Status) row[0])
                    .name();

            counts.put(
                    status,
                    ((Number) row[1]).longValue()
            );
        }

        return counts.entrySet()
                .stream()
                .map(entry -> new StatusCount(
                        entry.getKey(),
                        entry.getValue()
                ))
                .toList();
    }

    // Get payment counts grouped by status
    @GetMapping("/payments")
    public List<StatusCount> paymentStatistics() {

        List<Object[]> results = entityManager
                .createQuery(
                        "SELECT p.status, COUNT(p) " +
                        "FROM Payment p " +
                        "GROUP BY p.status",
                        Object[].class
                )
                .getResultList();

        Map<String, Long> counts = new LinkedHashMap<>();

        for (Payment.Status status :
                Payment.Status.values()) {
            counts.put(status.name(), 0L);
        }

        for (Object[] row : results) {
            String status = ((Payment.Status) row[0])
                    .name();

            counts.put(
                    status,
                    ((Number) row[1]).longValue()
            );
        }

        return counts.entrySet()
                .stream()
                .map(entry -> new StatusCount(
                        entry.getKey(),
                        entry.getValue()
                ))
                .toList();
    }

    // Get monthly paid revenue for a selected year
    @GetMapping("/revenue")
    public List<MonthlyRevenue> monthlyRevenue(
            @RequestParam(defaultValue = "0") int year
    ) {
        int selectedYear = year == 0
                ? LocalDate.now().getYear()
                : year;

        if (selectedYear < 2000 ||
                selectedYear > 2100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid year"
            );
        }

        List<MonthlyRevenue> result = new ArrayList<>();

        for (int month = 1; month <= 12; month++) {

            LocalDateTime start = LocalDate
                    .of(selectedYear, month, 1)
                    .atStartOfDay();

            LocalDateTime end = start.plusMonths(1);

            BigDecimal revenue = paidRevenueBetween(
                    start,
                    end
            );

            long paymentCount = entityManager
                    .createQuery(
                            "SELECT COUNT(p) FROM Payment p " +
                            "WHERE p.status = :status " +
                            "AND p.currency = :currency " +
                            "AND p.paidAt >= :start " +
                            "AND p.paidAt < :end",
                            Long.class
                    )
                    .setParameter(
                            "status",
                            Payment.Status.PAID
                    )
                    .setParameter("currency", "LKR")
                    .setParameter("start", start)
                    .setParameter("end", end)
                    .getSingleResult();

            result.add(new MonthlyRevenue(
                    start.getMonth().name(),
                    revenue,
                    paymentCount
            ));
        }

        return result;
    }

    // Get medicine stock statistics
    @GetMapping("/pharmacy")
    public StockSummary pharmacyStatistics() {

        long total = count(
                "SELECT COUNT(m) FROM Medicine m"
        );

        long active = count(
                "SELECT COUNT(m) FROM Medicine m " +
                "WHERE m.active = true"
        );

        long lowStock = count(
                "SELECT COUNT(m) FROM Medicine m " +
                "WHERE m.active = true " +
                "AND m.stockQuantity <= m.reorderLevel"
        );

        long outOfStock = count(
                "SELECT COUNT(m) FROM Medicine m " +
                "WHERE m.active = true " +
                "AND m.stockQuantity = 0"
        );

        Long stockUnits = entityManager
                .createQuery(
                        "SELECT SUM(m.stockQuantity) " +
                        "FROM Medicine m " +
                        "WHERE m.active = true",
                        Long.class
                )
                .getSingleResult();

        return new StockSummary(
                total,
                active,
                lowStock,
                outOfStock,
                stockUnits == null ? 0 : stockUnits
        );
    }

    // Get patient journey statistics for each department
    @GetMapping("/departments")
    public List<DepartmentSummary> departmentStatistics() {

        List<DepartmentSummary> results = new ArrayList<>();

        for (PatientJourney.Department department :
                PatientJourney.Department.values()) {

            long total = journeyCount(
                    department,
                    null
            );

            long checkedIn = journeyCount(
                    department,
                    PatientJourney.Status.CHECKED_IN
            );

            long inProgress = journeyCount(
                    department,
                    PatientJourney.Status.IN_PROGRESS
            );

            long completed = journeyCount(
                    department,
                    PatientJourney.Status.COMPLETED
            );

            long cancelled = journeyCount(
                    department,
                    PatientJourney.Status.CANCELLED
            );

            results.add(new DepartmentSummary(
                    department.name(),
                    total,
                    checkedIn,
                    inProgress,
                    completed,
                    cancelled
            ));
        }

        return results;
    }

    // Get recent system activities for the admin dashboard
    @GetMapping("/recent-activity")
    public List<ActivityView> recentActivity(
            @RequestParam(defaultValue = "10") int limit
    ) {
        if (limit < 1 || limit > 50) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Limit must be between 1 and 50"
            );
        }

        return auditLogs.findAll(
                PageRequest.of(
                        0,
                        limit,
                        Sort.by(
                                Sort.Direction.DESC,
                                "createdAt",
                                "id"
                        )
                )
        ).getContent()
                .stream()
                .map(log -> new ActivityView(
                        log.id,
                        log.actorUserId,
                        log.actorRole,
                        log.action,
                        log.module,
                        log.status,
                        log.createdAt
                ))
                .toList();
    }

    // Count database records using JPQL
    private long count(String query) {
        return entityManager
                .createQuery(query, Long.class)
                .getSingleResult();
    }

    // Calculate paid revenue in LKR
    private BigDecimal paidRevenueBetween(
            LocalDateTime start,
            LocalDateTime end
    ) {
        String jpql =
                "SELECT SUM(p.amount) FROM Payment p " +
                "WHERE p.status = :status " +
                "AND p.currency = :currency";

        if (start != null && end != null) {
            jpql +=
                    " AND p.paidAt >= :start " +
                    "AND p.paidAt < :end";
        }

        var query = entityManager.createQuery(
                jpql,
                BigDecimal.class
        );

        query.setParameter(
                "status",
                Payment.Status.PAID
        );

        query.setParameter("currency", "LKR");

        if (start != null && end != null) {
            query.setParameter("start", start);
            query.setParameter("end", end);
        }

        BigDecimal total = query.getSingleResult();

        return total == null
                ? BigDecimal.ZERO
                : total;
    }

    // Count patient journeys by department and status
    private long journeyCount(
            PatientJourney.Department department,
            PatientJourney.Status status
    ) {
        String jpql =
                "SELECT COUNT(j) FROM PatientJourney j " +
                "WHERE j.department = :department";

        if (status != null) {
            jpql += " AND j.status = :status";
        }

        var query = entityManager.createQuery(
                jpql,
                Long.class
        );

        query.setParameter(
                "department",
                department
        );

        if (status != null) {
            query.setParameter("status", status);
        }

        return query.getSingleResult();
    }
}
