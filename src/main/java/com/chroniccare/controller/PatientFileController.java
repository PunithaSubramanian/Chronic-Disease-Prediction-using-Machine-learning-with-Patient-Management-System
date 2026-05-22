package com.chroniccare.controller;

import com.chroniccare.entity.*;
import com.chroniccare.repository.*;
import com.chroniccare.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.data.domain.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.*;

@RestController
@RequestMapping("/api/files")
@RequiredArgsConstructor
public class PatientFileController {

    private final PatientFileRepository  fileRepo;
    private final PatientRepository      patRepo;
    private final DoctorRepository       docRepo;
    private final MedicalRecordRepository recordRepo;
    private final JwtUtil                jwtUtil;

    @Value("${file.upload.dir:./uploads}")
    private String uploadDir;

    private static final List<String> ALLOWED_TYPES = List.of(
            "image/jpeg","image/png","image/jpg","image/webp",
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    private Path rootPath() throws IOException {
        Path root = Paths.get(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(root);
        return root;
    }

    // ── PATIENT: upload own file ──────────────────────────────────────────────
    @PostMapping("/upload")
    public ResponseEntity<?> patientUpload(
            @RequestParam("file")                                  MultipartFile file,
            @RequestParam(value="category",    defaultValue="OTHER") String category,
            @RequestParam(value="description", defaultValue="")    String description,
            @RequestHeader("Authorization") String auth) {

        ResponseEntity<?> validated = validateFile(file);
        if (validated != null) return validated;

        try {
            Patient patient = resolvePatient(auth);
            PatientFile pf  = storeFile(file, patient, null, category, description, "PATIENT", null, false);
            return ResponseEntity.ok(fileRepo.save(pf));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ── DOCTOR: upload file for a specific patient ───────────────────────────
    @PostMapping("/doctor-upload")
    public ResponseEntity<?> doctorUpload(
            @RequestParam("file")                                  MultipartFile file,
            @RequestParam("patientId")                             Long patientId,
            @RequestParam(value="category",    defaultValue="REPORT") String category,
            @RequestParam(value="description", defaultValue="")    String description,
            @RequestParam(value="recordId",    required=false)     Long recordId,
            @RequestHeader("Authorization") String auth) {

        ResponseEntity<?> validated = validateFile(file);
        if (validated != null) return validated;

        try {
            Long    userId = jwtUtil.extractUserId(auth.substring(7));
            Doctor  doctor = docRepo.findByUserId(userId)
                    .orElseThrow(() -> new RuntimeException("Doctor profile not found"));
            Patient patient = patRepo.findById(patientId)
                    .orElseThrow(() -> new RuntimeException("Patient not found"));

            MedicalRecord record = null;
            if (recordId != null) {
                record = recordRepo.findById(recordId)
                        .filter(r -> r.getPatient().getId().equals(patientId))
                        .orElseThrow(() -> new RuntimeException("Record not found or does not belong to patient"));
            }

            // Doctor uploads are ALWAYS visible to both doctor and patient
            PatientFile pf = storeFile(file, patient, doctor, category, description, "DOCTOR", record, true);
            return ResponseEntity.ok(fileRepo.save(pf));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ── PATIENT: list my files (paginated) ────────────────────────────────────
    @GetMapping("/mine")
    public ResponseEntity<?> myFiles(
            @RequestParam(defaultValue="0")  int page,
            @RequestParam(defaultValue="8")  int size,
            @RequestHeader("Authorization") String auth) {
        try {
            Patient  patient  = resolvePatient(auth);
            Pageable pageable = PageRequest.of(page, size, Sort.by("uploadedAt").descending());
            return ResponseEntity.ok(pageResponse(
                    fileRepo.findVisibleToPatient(patient.getId(), pageable)
            ));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ── DOCTOR: files for a patient (visible to doctor) ───────────────────────
    @GetMapping("/patient/{patientId}/shared")
    public ResponseEntity<?> doctorViewFiles(
            @PathVariable Long patientId,
            @RequestParam(defaultValue="0") int page,
            @RequestParam(defaultValue="8") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("uploadedAt").descending());
        return ResponseEntity.ok(pageResponse(
                fileRepo.findVisibleToDoctor(patientId, pageable)
        ));
    }

    // ── Files attached to a medical record ───────────────────────────────────
    @GetMapping("/record/{recordId}")
    public ResponseEntity<?> recordFiles(@PathVariable Long recordId) {
        return ResponseEntity.ok(fileRepo.findByMedicalRecordIdOrderByUploadedAtDesc(recordId));
    }

    // ── PATIENT: toggle share with doctor ────────────────────────────────────
    @PatchMapping("/{id}/share")
    public ResponseEntity<?> toggleShare(
            @PathVariable Long id,
            @RequestHeader("Authorization") String auth) {
        try {
            Patient patient = resolvePatient(auth);
            return fileRepo.findById(id)
                    .filter(f -> f.getPatient().getId().equals(patient.getId()))
                    .filter(f -> "PATIENT".equals(f.getUploadedByRole())) // only patient-uploaded can be toggled
                    .map(f -> {
                        f.setSharedWithDoctor(!f.getSharedWithDoctor());
                        return ResponseEntity.ok(fileRepo.save(f));
                    })
                    .orElse(ResponseEntity.status(403).<PatientFile>build());
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ── Delete (patient deletes own; doctor deletes doctor-uploaded) ──────────
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(
            @PathVariable Long id,
            @RequestHeader("Authorization") String auth) {
        try {
            String role   = jwtUtil.extractRole(auth.substring(7));
            Long   userId = jwtUtil.extractUserId(auth.substring(7));

            return fileRepo.findById(id).map(f -> {
                boolean canDelete = false;

                if ("PATIENT".equals(role)) {
                    canDelete = patRepo.findByUserId(userId)
                            .map(p -> p.getId().equals(f.getPatient().getId()) && "PATIENT".equals(f.getUploadedByRole()))
                            .orElse(false);
                } else if ("DOCTOR".equals(role)) {
                    canDelete = docRepo.findByUserId(userId)
                            .map(d -> d.getId().equals(f.getUploadedByDoctor() != null ? f.getUploadedByDoctor().getId() : null))
                            .orElse(false);
                }

                if (!canDelete) return ResponseEntity.status(403).body(Map.of("error","Not authorized"));

                try {
                    Files.deleteIfExists(rootPath().resolve(f.getStoredName()));
                } catch (IOException ignored) {}
                fileRepo.delete(f);
                return ResponseEntity.ok(Map.of("message","File deleted"));
            }).orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ── Download / view (with access control) ────────────────────────────────
    @GetMapping("/download/{id}")
    public ResponseEntity<Resource> download(
            @PathVariable Long id,
            @RequestParam(defaultValue="false") boolean inline,
            @RequestHeader("Authorization") String auth) {
        try {
            PatientFile pf     = fileRepo.findById(id).orElseThrow(() -> new RuntimeException("Not found"));
            String role        = jwtUtil.extractRole(auth.substring(7));
            Long   userId      = jwtUtil.extractUserId(auth.substring(7));

            boolean allowed = false;

            if ("PATIENT".equals(role)) {
                // Patient can download any file belonging to them
                allowed = patRepo.findByUserId(userId)
                        .map(p -> p.getId().equals(pf.getPatient().getId()))
                        .orElse(false);
            } else if ("DOCTOR".equals(role)) {
                // Doctor can download files they uploaded OR files the patient shared
                allowed = pf.getSharedWithDoctor() || "DOCTOR".equals(pf.getUploadedByRole());
            }

            if (!allowed) return ResponseEntity.status(403).build();

            Path     filePath = rootPath().resolve(pf.getStoredName()).normalize();
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists()) return ResponseEntity.notFound().build();

            ContentDisposition cd = inline
                    ? ContentDisposition.inline().filename(pf.getOriginalName()).build()
                    : ContentDisposition.attachment().filename(pf.getOriginalName()).build();

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(pf.getContentType()))
                    .header(HttpHeaders.CONTENT_DISPOSITION, cd.toString())
                    .body(resource);

        } catch (MalformedURLException e) {
            return ResponseEntity.status(500).build();
        } catch (Exception e) {
            return ResponseEntity.status(500).build();
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private ResponseEntity<?> validateFile(MultipartFile file) {
        if (file.isEmpty())
            return ResponseEntity.badRequest().body(Map.of("error","File is empty"));
        String ct = file.getContentType();
        if (ct == null || !ALLOWED_TYPES.contains(ct))
            return ResponseEntity.badRequest().body(Map.of("error","Unsupported type. Allowed: JPG, PNG, PDF, DOC, DOCX"));
        if (file.getSize() > 10 * 1024 * 1024)
            return ResponseEntity.badRequest().body(Map.of("error","Max file size is 10 MB"));
        return null;
    }

    private PatientFile storeFile(MultipartFile file, Patient patient, Doctor doctor,
                                  String category, String description,
                                  String role, MedicalRecord record, boolean shared) throws IOException {
        String ext        = getExt(file.getOriginalFilename());
        String stored     = UUID.randomUUID() + ext;
        Files.copy(file.getInputStream(), rootPath().resolve(stored), StandardCopyOption.REPLACE_EXISTING);

        return PatientFile.builder()
                .patient(patient)
                .uploadedByDoctor(doctor)
                .uploadedByRole(role)
                .medicalRecord(record)
                .originalName(file.getOriginalFilename())
                .storedName(stored)
                .contentType(file.getContentType())
                .fileSize(file.getSize())
                .category(category.toUpperCase())
                .description(description)
                .sharedWithDoctor(shared)
                .build();
    }

    private Patient resolvePatient(String authHeader) {
        Long userId = jwtUtil.extractUserId(authHeader.substring(7));
        return patRepo.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Patient profile not found"));
    }

    private String getExt(String filename) {
        if (filename == null || !filename.contains(".")) return "";
        return "." + filename.substring(filename.lastIndexOf('.') + 1).toLowerCase();
    }

    private Map<String,Object> pageResponse(Page<PatientFile> p) {
        Map<String,Object> m = new LinkedHashMap<>();
        m.put("content",       p.getContent());
        m.put("page",          p.getNumber());
        m.put("size",          p.getSize());
        m.put("totalElements", p.getTotalElements());
        m.put("totalPages",    p.getTotalPages());
        m.put("last",          p.isLast());
        m.put("first",         p.isFirst());
        return m;
    }
}
