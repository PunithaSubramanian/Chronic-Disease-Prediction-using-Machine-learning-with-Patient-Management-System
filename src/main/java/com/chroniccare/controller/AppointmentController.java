package com.chroniccare.controller;

import com.chroniccare.dto.AppointmentRequest;
import com.chroniccare.entity.*;
import com.chroniccare.repository.*;
import com.chroniccare.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/appointments")
@RequiredArgsConstructor
public class AppointmentController {

    private final AppointmentRepository apptRepo;
    private final PatientRepository     patRepo;
    private final DoctorRepository      docRepo;
    private final JwtUtil               jwtUtil;

    @GetMapping("/all")
    public List<Appointment> getAll() {
        return apptRepo.findAllByOrderByAppointmentTimeDesc();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Appointment> getById(@PathVariable Long id) {
        return apptRepo.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/patient/{patientId}")
    public List<Appointment> byPatient(@PathVariable Long patientId) {
        return apptRepo.findByPatientIdOrderByAppointmentTimeDesc(patientId);
    }

    @GetMapping("/doctor/{doctorId}")
    public List<Appointment> byDoctor(@PathVariable Long doctorId) {
        return apptRepo.findByDoctorIdOrderByAppointmentTimeDesc(doctorId);
    }

    @PostMapping("/book")
    public ResponseEntity<?> book(@RequestBody AppointmentRequest req,
                                  @RequestHeader("Authorization") String auth) {
        Long userId = jwtUtil.extractUserId(auth.substring(7));

        Patient patient;
        if (req.getPatientId() != null) {
            patient = patRepo.findById(req.getPatientId())
                .orElseThrow(() -> new RuntimeException("Patient not found"));
        } else {
            patient = patRepo.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Patient profile not found"));
        }

        Appointment a = Appointment.builder()
            .patient(patient)
            .appointmentTime(req.getAppointmentTime())
            .notes(req.getNotes())
            .status("PENDING")
            .build();

        if (req.getDoctorId() != null) {
            docRepo.findById(req.getDoctorId()).ifPresent(a::setDoctor);
        }

        return ResponseEntity.ok(apptRepo.save(a));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Appointment> updateStatus(
            @PathVariable Long id,
            @RequestParam String status) {
        List<String> valid = List.of("PENDING","CONFIRMED","COMPLETED","CANCELLED");
        if (!valid.contains(status))
            return ResponseEntity.badRequest().build();

        return apptRepo.findById(id).map(a -> {
            a.setStatus(status);
            return ResponseEntity.ok(apptRepo.save(a));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!apptRepo.existsById(id)) return ResponseEntity.notFound().build();
        apptRepo.deleteById(id);
        return ResponseEntity.ok().build();
    }
}
