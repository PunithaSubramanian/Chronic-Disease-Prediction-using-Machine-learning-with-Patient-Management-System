package com.chroniccare.repository;

import com.chroniccare.entity.Patient;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long> {

    Optional<Patient> findByUserId(Long userId);
    boolean existsByUserId(Long userId);

    /**
     * Patients who have at least one prediction matching any of the given diseases,
     * OR a medical record whose diagnosis contains any of the given keywords.
     * Used for specialization-based filtering (e.g. cardiologist sees cardiac patients).
     */
    @Query("SELECT DISTINCT p FROM Patient p " +
            "WHERE EXISTS (" +
            "  SELECT pr FROM Prediction pr WHERE pr.patient = p " +
            "  AND LOWER(pr.predictedDisease) IN :diseases" +
            ") OR EXISTS (" +
            "  SELECT mr FROM MedicalRecord mr WHERE mr.patient = p " +
            "  AND (LOWER(mr.diagnosis) LIKE %:kw1% OR LOWER(mr.diagnosis) LIKE %:kw2%)" +
            ")")
    Page<Patient> findBySpecialization(
            @Param("diseases") List<String> diseases,
            @Param("kw1")      String kw1,
            @Param("kw2")      String kw2,
            Pageable pageable
    );
}
