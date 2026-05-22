package com.chroniccare.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity @Data @Builder @NoArgsConstructor @AllArgsConstructor
@Table(name = "predictions")
public class Prediction {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    private String predictedDisease;
    private Double confidence;

    @Column(length = 20)
    private String predictionType; // FORM | VOICE | IMAGE
    @Column(columnDefinition = "TEXT")
    private String transcript;

    @Column(columnDefinition = "TEXT")
    private String allProbabilitiesJson;

    private Double bmi, glucose, bloodPressure, cholesterol;
    private Double hemoglobin, creatinine, alt, oxygenSaturation;

    private Integer fever, fatigue, weightLoss, frequentUrination;
    private Integer chestPain, shortnessOfBreath, wheezing, nausea, jaundice, swelling;

    private Integer smoking, alcohol, familyHistory;

    @Column(updatable = false)
    private LocalDateTime predictedAt;

    @PrePersist
    protected void onCreate() { predictedAt = LocalDateTime.now(); }
}
