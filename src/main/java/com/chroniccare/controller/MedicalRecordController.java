package com.chroniccare.controller;

import com.chroniccare.dto.*;
import com.chroniccare.entity.*;
import com.chroniccare.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/medical-records")
@RequiredArgsConstructor
public class MedicalRecordController {

    private final MedicalRecordRepository repo;
    private final PatientRepository       patRepo;
    private final DoctorRepository        docRepo;

    @GetMapping
    public List<MedicalRecord> getAll() {
        return repo.findAllByOrderByRecordDateDesc();
    }

    @GetMapping("/patient/{id}")
    public List<MedicalRecord> byPatient(@PathVariable Long id) {
        return repo.findByPatientIdOrderByRecordDateDesc(id);
    }

    @GetMapping("/doctor/{id}")
    public List<MedicalRecord> byDoctor(@PathVariable Long id) {
        return repo.findByDoctorIdOrderByRecordDateDesc(id);
    }

    @GetMapping("/{id}")
    public ResponseEntity<MedicalRecord> getById(@PathVariable Long id) {
        return repo.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody MedicalRecordRequest req) {
        Patient p = patRepo.findById(req.getPatientId())
            .orElseThrow(() -> new RuntimeException("Patient not found"));

        MedicalRecord r = MedicalRecord.builder()
            .patient(p)
            .diagnosis(req.getDiagnosis())
            .prescription(req.getPrescription())
            .notes(req.getNotes())
            .build();

        if (req.getDoctorId() != null) {
            docRepo.findById(req.getDoctorId()).ifPresent(r::setDoctor);
        }

        return ResponseEntity.ok(repo.save(r));
    }

    @PutMapping("/{id}")
    public ResponseEntity<MedicalRecord> update(
            @PathVariable Long id,
            @RequestBody MedicalRecordRequest req) {
        return repo.findById(id).map(r -> {
            if (req.getDiagnosis()    != null) r.setDiagnosis(req.getDiagnosis());
            if (req.getPrescription() != null) r.setPrescription(req.getPrescription());
            if (req.getNotes()        != null) r.setNotes(req.getNotes());
            return ResponseEntity.ok(repo.save(r));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repo.existsById(id)) return ResponseEntity.notFound().build();
        repo.deleteById(id);
        return ResponseEntity.ok().build();
    }
}
