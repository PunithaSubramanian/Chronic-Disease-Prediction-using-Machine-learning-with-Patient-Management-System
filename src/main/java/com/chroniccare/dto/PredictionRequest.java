package com.chroniccare.dto;

import lombok.Data;

@Data
public class PredictionRequest {
    private Long patientId;
    private String predictionType;
    private String transcript;
    private Double bmi, glucose, bloodPressure, cholesterol;
    private Double hemoglobin, creatinine, alt, oxygenSaturation;
    private Integer fever, fatigue, weightLoss, frequentUrination;
    private Integer chestPain, shortnessOfBreath, wheezing, nausea, jaundice, swelling;
    private Integer smoking, alcohol, familyHistory;
}
