package com.chroniccare.dto;

import lombok.Data;

@Data
public class MedicalRecordRequest {
    private Long patientId;
    private Long doctorId;
    private String diagnosis, prescription, notes;
}
