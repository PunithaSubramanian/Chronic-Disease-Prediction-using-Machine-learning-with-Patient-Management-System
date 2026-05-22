package com.chroniccare.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity @Data @Builder @NoArgsConstructor @AllArgsConstructor
@Table(name = "alerts")
public class Alert {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "patient_id", nullable = false)
    @JsonIgnoreProperties({"predictions","medicalRecords","appointments"})
    private Patient patient;

    /** The prediction that triggered this alert */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "prediction_id")
    private Prediction prediction;

    private String disease;
    private Double confidence;

    @Column(length = 30)
    private String severity;   // HIGH | CRITICAL

    @Column(length = 500)
    private String message;

    private Boolean readByDoctor = false;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() { createdAt = LocalDateTime.now(); }
}
