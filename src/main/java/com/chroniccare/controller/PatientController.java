package com.chroniccare.controller;

import com.chroniccare.dto.*;
import com.chroniccare.entity.*;
import com.chroniccare.repository.*;
import com.chroniccare.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/patients")
@RequiredArgsConstructor
public class PatientController {

    private final PatientRepository     patientRepo;
    private final PredictionRepository  predRepo;
    private final MedicalRecordRepository recordRepo;
    private final AppointmentRepository apptRepo;
    private final JwtUtil jwtUtil;

    @GetMapping
    public List<Patient> getAll() {
        return patientRepo.findAll();
    }

    @GetMapping("/all")
    public List<Patient> getAllAlt() {
        return patientRepo.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Patient> getById(@PathVariable Long id) {
        return patientRepo.findById(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!patientRepo.existsById(id)) return ResponseEntity.notFound().build();
        patientRepo.deleteById(id);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/me")
    public ResponseEntity<Patient> getMyProfile(
            @RequestHeader("Authorization") String auth) {
        Long userId = extractUserId(auth);
        return patientRepo.findByUserId(userId)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/me")
    public ResponseEntity<Patient> updateMyProfile(
            @RequestHeader("Authorization") String auth,
            @RequestBody PatientUpdateRequest req) {
        Long userId = extractUserId(auth);
        return patientRepo.findByUserId(userId).map(p -> {
            if (req.getAge()         != null) p.setAge(req.getAge());
            if (req.getGender()      != null) p.setGender(req.getGender());
            if (req.getPhoneNumber() != null) p.setPhoneNumber(req.getPhoneNumber());
            if (req.getBloodGroup()  != null) p.setBloodGroup(req.getBloodGroup());
            if (req.getAddress()     != null) p.setAddress(req.getAddress());
            return ResponseEntity.ok(patientRepo.save(p));
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/me/predictions")
    public ResponseEntity<?> myPredictions(
            @RequestHeader("Authorization") String auth) {
        Long userId = extractUserId(auth);
        return patientRepo.findByUserId(userId).map(p ->
            ResponseEntity.ok(predRepo.findByPatientIdOrderByPredictedAtDesc(p.getId()))
        ).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/me/records")
    public ResponseEntity<?> myRecords(
            @RequestHeader("Authorization") String auth) {
        Long userId = extractUserId(auth);
        return patientRepo.findByUserId(userId).map(p ->
            ResponseEntity.ok(recordRepo.findByPatientIdOrderByRecordDateDesc(p.getId()))
        ).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/me/appointments")
    public ResponseEntity<?> myAppointments(
            @RequestHeader("Authorization") String auth) {
        Long userId = extractUserId(auth);
        return patientRepo.findByUserId(userId).map(p ->
            ResponseEntity.ok(apptRepo.findByPatientIdOrderByAppointmentTimeDesc(p.getId()))
        ).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/me/summary")
    public ResponseEntity<?> mySummary(
            @RequestHeader("Authorization") String auth) {
        Long userId = extractUserId(auth);
        return patientRepo.findByUserId(userId).map(p -> {
            long predictions  = predRepo.countByPatientId(p.getId());
            long records      = recordRepo.countByPatientId(p.getId());
            long appointments = apptRepo.countByPatientId(p.getId());
            var latest = predRepo.findByPatientIdOrderByPredictedAtDesc(p.getId());
            return ResponseEntity.ok(Map.of(
                "totalPredictions",  predictions,
                "totalRecords",      records,
                "totalAppointments", appointments,
                "latestPrediction",  latest.isEmpty() ? null : latest.get(0)
            ));
        }).orElse(ResponseEntity.notFound().build());
    }

    private Long extractUserId(String authHeader) {
        return jwtUtil.extractUserId(authHeader.substring(7));
    }
}

//
//package com.chroniccare.controller;
//
//import com.chroniccare.dto.*;
//import com.chroniccare.entity.*;
//import com.chroniccare.repository.*;
//import com.chroniccare.security.JwtUtil;
//import com.chroniccare.util.SpecializationFilter;
//import lombok.RequiredArgsConstructor;
//import lombok.extern.slf4j.Slf4j;
//import org.springframework.data.domain.Page;
//import org.springframework.data.domain.PageRequest;
//import org.springframework.data.domain.Sort;
//import org.springframework.http.HttpStatus;
//import org.springframework.http.ResponseEntity;
//import org.springframework.web.bind.annotation.*;
//
//import org.springframework.data.domain.Pageable;
//import java.util.List;
//import java.util.Map;
//
//@RestController
//@RequestMapping("/api/patients")
//@RequiredArgsConstructor
//@Slf4j
//public class PatientController {
//
//    private final PatientRepository     patientRepo;
//    private final PredictionRepository  predRepo;
//    private final MedicalRecordRepository recordRepo;
//    private final AppointmentRepository apptRepo;
//    private final JwtUtil jwtUtil;
//    private final DoctorRepository doctorRepo;
//
//    // ── Doctor: all patients (optionally filtered by doctor's specialization) ──
//    @GetMapping
//    public ResponseEntity<?> getAll(
//            @RequestParam(defaultValue = "0")  int page,
//            @RequestParam(defaultValue = "20") int size,
//            @RequestHeader(value = "Authorization", required = false) String auth) {
//
//        // ✅ Bug 1 fixed: PageRequest.of() instead of pageable.of()
//        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
//
//        if (auth != null) {
//            // ✅ Bug 3 fixed: validate Bearer prefix before substring
//            if (!auth.startsWith("Bearer ")) {
//                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
//            }
//
//            try {
//                String token  = auth.substring(7);
//                String role   = jwtUtil.extractRole(token);
//                Long   userId = jwtUtil.extractUserId(token);
//
//                if ("DOCTOR".equals(role)) {
//                    Doctor doctor = doctorRepo.findByUserId(userId).orElse(null);
//                    if (doctor != null && doctor.getSpecialization() != null) {
//                        SpecializationFilter filter = SpecializationFilter.from(doctor.getSpecialization());
//                        if (filter != null) {
//                            Page<Patient> filtered = patientRepo.findBySpecialization(
//                                    filter.diseases, filter.kw1, filter.kw2, pageable);
//                            return ResponseEntity.ok(pageResponse(filtered));
//                        }
//                    }
//                }
//                // ✅ Bug 2 fixed: log instead of silently ignoring
//            } catch (Exception e) {
//                log.warn("Auth processing failed, falling back to unfiltered results", e);
//            }
//        }
//
//        Page<Patient> all = patientRepo.findAll(pageable);
//        return ResponseEntity.ok(pageResponse(all));
//    }
//
//    @GetMapping("/all-flat")
//    public java.util.List<Patient> getAllFlat() {
//        return patientRepo.findAll();
//    }
//
//    @GetMapping("/{id}")
//    public ResponseEntity<Patient> getById(@PathVariable Long id) {
//        return patientRepo.findById(id)
//                .map(ResponseEntity::ok)
//                .orElse(ResponseEntity.notFound().build());
//    }
//
//    @DeleteMapping("/{id}")
//    public ResponseEntity<Void> delete(@PathVariable Long id) {
//        if (!patientRepo.existsById(id)) return ResponseEntity.notFound().build();
//        patientRepo.deleteById(id);
//        return ResponseEntity.ok().build();
//    }
//
//    // ── Patient: my own profile ──────────────────────────────────────────────
//    @GetMapping("/me")
//    public ResponseEntity<Patient> getMyProfile(
//            @RequestHeader("Authorization") String auth) {
//        Long userId = extractUserId(auth);
//        return patientRepo.findByUserId(userId)
//                .map(ResponseEntity::ok)
//                .orElse(ResponseEntity.notFound().build());
//    }
//
//    @PutMapping("/me")
//    public ResponseEntity<Patient> updateMyProfile(
//            @RequestHeader("Authorization") String auth,
//            @RequestBody PatientUpdateRequest req) {
//        Long userId = extractUserId(auth);
//        return patientRepo.findByUserId(userId).map(p -> {
//            if (req.getAge()         != null) p.setAge(req.getAge());
//            if (req.getGender()      != null) p.setGender(req.getGender());
//            if (req.getPhoneNumber() != null) p.setPhoneNumber(req.getPhoneNumber());
//            if (req.getBloodGroup()  != null) p.setBloodGroup(req.getBloodGroup());
//            if (req.getAddress()     != null) p.setAddress(req.getAddress());
//            return ResponseEntity.ok(patientRepo.save(p));
//        }).orElse(ResponseEntity.notFound().build());
//    }
//
//    // ── Patient: my predictions ──────────────────────────────────────────────
//    @GetMapping("/me/predictions")
//    public ResponseEntity<?> myPredictions(
//            @RequestHeader("Authorization") String auth) {
//        Long userId = extractUserId(auth);
//        return patientRepo.findByUserId(userId).map(p ->
//                ResponseEntity.ok(predRepo.findByPatientIdOrderByPredictedAtDesc(p.getId()))
//        ).orElse(ResponseEntity.notFound().build());
//    }
//
//    // ── Patient: my medical records ──────────────────────────────────────────
//    @GetMapping("/me/records")
//    public ResponseEntity<?> myRecords(
//            @RequestHeader("Authorization") String auth) {
//        Long userId = extractUserId(auth);
//        return patientRepo.findByUserId(userId).map(p ->
//                ResponseEntity.ok(recordRepo.findByPatientIdOrderByRecordDateDesc(p.getId()))
//        ).orElse(ResponseEntity.notFound().build());
//    }
//
//    // ── Patient: my appointments ─────────────────────────────────────────────
//    @GetMapping("/me/appointments")
//    public ResponseEntity<?> myAppointments(
//            @RequestHeader("Authorization") String auth) {
//        Long userId = extractUserId(auth);
//        return patientRepo.findByUserId(userId).map(p ->
//                ResponseEntity.ok(apptRepo.findByPatientIdOrderByAppointmentTimeDesc(p.getId()))
//        ).orElse(ResponseEntity.notFound().build());
//    }
//
//    // ── Patient: my summary stats ─────────────────────────────────────────────
//    @GetMapping("/me/summary")
//    public ResponseEntity<?> mySummary(
//            @RequestHeader("Authorization") String auth) {
//        Long userId = extractUserId(auth);
//        return patientRepo.findByUserId(userId).map(p -> {
//            long predictions  = predRepo.countByPatientId(p.getId());
//            long records      = recordRepo.countByPatientId(p.getId());
//            long appointments = apptRepo.countByPatientId(p.getId());
//            var latest = predRepo.findByPatientIdOrderByPredictedAtDesc(p.getId());
//            return ResponseEntity.ok(Map.of(
//                    "totalPredictions",  predictions,
//                    "totalRecords",      records,
//                    "totalAppointments", appointments,
//                    "latestPrediction",  latest.isEmpty() ? null : latest.get(0)
//            ));
//        }).orElse(ResponseEntity.notFound().build());
//    }
//
//    private Long extractUserId(String authHeader) {
//        return jwtUtil.extractUserId(authHeader.substring(7));
//    }
//}
