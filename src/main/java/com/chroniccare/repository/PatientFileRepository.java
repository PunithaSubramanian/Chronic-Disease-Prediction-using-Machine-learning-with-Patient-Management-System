package com.chroniccare.repository;

import com.chroniccare.entity.PatientFile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PatientFileRepository extends JpaRepository<PatientFile, Long> {

    /** All files for a patient (both patient-uploaded and doctor-uploaded) — paginated */
    Page<PatientFile> findByPatientIdOrderByUploadedAtDesc(Long patientId, Pageable pageable);

    /**
     * Files a doctor can see for a patient:
     * - Doctor-uploaded files (uploadedByRole = DOCTOR)
     * - Patient-uploaded files the patient has shared (sharedWithDoctor = true)
     */
    @Query("SELECT f FROM PatientFile f WHERE f.patient.id = :patientId " +
            "AND (f.uploadedByRole = 'DOCTOR' OR f.sharedWithDoctor = true) " +
            "ORDER BY f.uploadedAt DESC")
    Page<PatientFile> findVisibleToDoctor(@Param("patientId") Long patientId, Pageable pageable);

    /**
     * All files visible to a patient:
     * - Files they uploaded themselves
     * - Files a doctor uploaded for them
     */
    @Query("SELECT f FROM PatientFile f WHERE f.patient.id = :patientId " +
            "ORDER BY f.uploadedAt DESC")
    Page<PatientFile> findVisibleToPatient(@Param("patientId") Long patientId, Pageable pageable);

    /** Files attached to a specific medical record */
    List<PatientFile> findByMedicalRecordIdOrderByUploadedAtDesc(Long medicalRecordId);

    /** Count files for a patient */
    long countByPatientId(Long patientId);
}

