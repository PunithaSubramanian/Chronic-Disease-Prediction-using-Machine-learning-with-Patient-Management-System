package com.chroniccare.controller;

import com.chroniccare.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final PatientRepository     patRepo;
    private final DoctorRepository      docRepo;
    private final PredictionRepository  predRepo;
    private final AppointmentRepository apptRepo;
    private final MedicalRecordRepository recordRepo;

    @GetMapping("/dashboard-summary")
    public Map<String,Object> summary() {
        Double avgConf = predRepo.findAverageConfidence();
        Map<String,Object> m = new LinkedHashMap<>();
        m.put("totalPatients",      patRepo.count());
        m.put("totalDoctors",       docRepo.count());
        m.put("totalPredictions",   predRepo.count());
        m.put("totalAppointments",  apptRepo.count());
        m.put("totalRecords",       recordRepo.count());
        m.put("pendingAppointments",apptRepo.countByStatus("PENDING"));
        m.put("averageConfidence",  avgConf != null ? Math.round(avgConf * 10000.0) / 10000.0 : 0.0);
        return m;
    }

    @GetMapping("/disease-distribution")
    public List<Map<String,Object>> diseaseDistribution() {
        List<Object[]> rows = predRepo.findDiseaseDistributionRaw();
        List<Map<String,Object>> result = new ArrayList<>();
        for (Object[] row : rows) {
            Map<String,Object> m = new LinkedHashMap<>();
            m.put("disease", row[0]);
            m.put("count",   ((Number) row[1]).intValue());
            result.add(m);
        }
        return result;
    }

    @GetMapping("/monthly-predictions")
    public List<Map<String, Object>> monthlyPredictions() {
        String[] months = {"Jan","Feb","Mar","Apr","May","Jun",
                "Jul","Aug","Sep","Oct","Nov","Dec"};

        List<Object[]> rows = predRepo.findMonthlyCountsRaw();
        List<Map<String, Object>> result = new ArrayList<>();

        for (Object[] row : rows) {
            if (row[0] == null || row[1] == null) {
                continue;
            }

            int mn = ((Number) row[0]).intValue();

            if (mn < 1 || mn > 12) {
                continue;
            }

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("month", months[mn - 1]);
            m.put("count", ((Number) row[1]).intValue());
            result.add(m);
        }

        return result;
    }

    @GetMapping("/appointment-status")
    public Map<String,Long> appointmentStatus() {
        Map<String,Long> m = new LinkedHashMap<>();
        for (String s : List.of("PENDING","CONFIRMED","COMPLETED","CANCELLED")) {
            m.put(s, apptRepo.countByStatus(s));
        }
        return m;
    }
}
