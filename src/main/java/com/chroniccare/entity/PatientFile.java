package com.chroniccare.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "patient_files")
public class PatientFile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** The patient this file belongs to */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "patient_id", nullable = false)
    @JsonIgnoreProperties({"predictions","medicalRecords","appointments"})
    private Patient patient;

    /**
     * If a doctor uploaded this file, store which doctor.
     * Null when the patient uploaded it themselves.
     */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "uploaded_by_doctor_id")
    @JsonIgnoreProperties({"appointments","medicalRecords"})
    private Doctor uploadedByDoctor;

    /**
     * Who uploaded: "PATIENT" or "DOCTOR"
     * Determines default visibility rules.
     */
    @Column(nullable = false, length = 10)
    private String uploadedByRole = "PATIENT";

    /**
     * Optional link to a medical record.
     * When set, this file is an attachment to that record/encounter.
     */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "medical_record_id")
    @JsonIgnoreProperties({"patient","doctor"})
    private MedicalRecord medicalRecord;

    private String originalName;
    private String storedName;
    private String contentType;
    private Long   fileSize;

    @Column(length = 50)
    private String category; // LAB_REPORT | PRESCRIPTION | SCAN | REPORT | OTHER

    @Column(length = 500)
    private String description;

    /**
     * Visibility rules:
     * - PATIENT-uploaded: patient always sees it; doctor sees it only if sharedWithDoctor = true
     * - DOCTOR-uploaded:  both see it always (sharedWithDoctor is set to true automatically)
     */
    @Column(nullable = false)
    private Boolean sharedWithDoctor = false;

    @Column(updatable = false)
    private LocalDateTime uploadedAt;

    @PrePersist
    protected void onCreate() {
        uploadedAt = LocalDateTime.now();
        // Doctor uploads are always visible to both parties
        if ("DOCTOR".equals(uploadedByRole)) {
            sharedWithDoctor = true;
        }
    }
}

