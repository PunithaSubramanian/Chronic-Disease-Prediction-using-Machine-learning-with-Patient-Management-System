package com.chroniccare.controller;

import com.chroniccare.entity.Alert;
import com.chroniccare.repository.AlertRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/alerts")
@RequiredArgsConstructor
public class AlertController {

    private final AlertRepository alertRepo;

    /** All unread alerts — doctor dashboard */
    @GetMapping("/unread")
    public List<Alert> unread() {
        return alertRepo.findByReadByDoctorFalseOrderByCreatedAtDesc();
    }

    /** All alerts (read + unread) */
    @GetMapping
    public List<Alert> all() {
        return alertRepo.findAll();
    }

    /** Count of unread alerts — badge in sidebar */
    @GetMapping("/count")
    public Map<String,Long> count() {
        return Map.of("unread", alertRepo.countByReadByDoctorFalse());
    }

    /** Mark a single alert as read */
    @PatchMapping("/{id}/read")
    public ResponseEntity<Alert> markRead(@PathVariable Long id) {
        return alertRepo.findById(id).map(a -> {
            a.setReadByDoctor(true);
            return ResponseEntity.ok(alertRepo.save(a));
        }).orElse(ResponseEntity.notFound().build());
    }

    /** Mark all alerts as read */
    @PostMapping("/mark-all-read")
    public Map<String,String> markAllRead() {
        List<Alert> unread = alertRepo.findByReadByDoctorFalseOrderByCreatedAtDesc();
        unread.forEach(a -> a.setReadByDoctor(true));
        alertRepo.saveAll(unread);
        return Map.of("message", "All alerts marked as read");
    }

    /** Alerts for a specific patient */
    @GetMapping("/patient/{patientId}")
    public List<Alert> forPatient(@PathVariable Long patientId) {
        return alertRepo.findByPatientIdOrderByCreatedAtDesc(patientId);
    }
}
