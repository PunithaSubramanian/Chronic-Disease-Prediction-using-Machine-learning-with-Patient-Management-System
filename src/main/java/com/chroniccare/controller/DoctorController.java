package com.chroniccare.controller;

import com.chroniccare.dto.*;
import com.chroniccare.entity.*;
import com.chroniccare.repository.*;
import com.chroniccare.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/doctors")
@RequiredArgsConstructor
public class DoctorController {

    private final DoctorRepository      doctorRepo;
    private final AppointmentRepository apptRepo;
    private final MedicalRecordRepository recordRepo;
    private final JwtUtil jwtUtil;

    @GetMapping
    public List<Doctor> getAll() {
        return doctorRepo.findAll();
    }

    @GetMapping("/all")
    public List<Doctor> getAllForAdmin() {
        return doctorRepo.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Doctor> getById(@PathVariable Long id) {
        return doctorRepo.findById(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/me")
    public ResponseEntity<Doctor> getMyProfile(
            @RequestHeader("Authorization") String auth) {
        Long userId = extractUserId(auth);
        return doctorRepo.findByUserId(userId)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/me")
    public ResponseEntity<Doctor> updateMyProfile(
            @RequestHeader("Authorization") String auth,
            @RequestBody DoctorUpdateRequest req) {
        Long userId = extractUserId(auth);
        return doctorRepo.findByUserId(userId).map(doc -> {
            if (req.getSpecialization()  != null) doc.setSpecialization(req.getSpecialization());
            if (req.getQualification()   != null) doc.setQualification(req.getQualification());
            if (req.getLicenseNumber()   != null) doc.setLicenseNumber(req.getLicenseNumber());
            if (req.getHospitalName()    != null) doc.setHospitalName(req.getHospitalName());
            if (req.getDepartment()      != null) doc.setDepartment(req.getDepartment());
            if (req.getPhoneNumber()     != null) doc.setPhoneNumber(req.getPhoneNumber());
            if (req.getExperienceYears() != null) doc.setExperienceYears(req.getExperienceYears());
            return ResponseEntity.ok(doctorRepo.save(doc));
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/me/appointments")
    public ResponseEntity<?> myAppointments(
            @RequestHeader("Authorization") String auth) {
        Long userId = extractUserId(auth);
        return doctorRepo.findByUserId(userId).map(doc ->
            ResponseEntity.ok(apptRepo.findByDoctorIdOrderByAppointmentTimeDesc(doc.getId()))
        ).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/me/records")
    public ResponseEntity<?> myRecords(
            @RequestHeader("Authorization") String auth) {
        Long userId = extractUserId(auth);
        return doctorRepo.findByUserId(userId).map(doc ->
            ResponseEntity.ok(recordRepo.findByDoctorIdOrderByRecordDateDesc(doc.getId()))
        ).orElse(ResponseEntity.notFound().build());
    }

    private Long extractUserId(String authHeader) {
        return jwtUtil.extractUserId(authHeader.substring(7));
    }
}
