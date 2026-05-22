package com.chroniccare.repository;

import com.chroniccare.entity.Prediction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface PredictionRepository extends JpaRepository<Prediction, Long> {

    List<Prediction> findByPatientIdOrderByPredictedAtDesc(Long patientId);

    List<Prediction> findAllByOrderByPredictedAtDesc();

    @Query("SELECT p.predictedDisease AS disease, COUNT(p) AS cnt " +
           "FROM Prediction p GROUP BY p.predictedDisease ORDER BY cnt DESC")
    List<Object[]> findDiseaseDistributionRaw();

    @Query("""
       SELECT MONTH(p.predictedAt) AS mon, COUNT(p) AS cnt
       FROM Prediction p
       WHERE p.predictedAt IS NOT NULL
       GROUP BY MONTH(p.predictedAt)
       ORDER BY MONTH(p.predictedAt) ASC
       """)
    List<Object[]> findMonthlyCountsRaw();

    @Query("SELECT AVG(p.confidence) FROM Prediction p")
    Double findAverageConfidence();

    long countByPatientId(Long patientId);
}
