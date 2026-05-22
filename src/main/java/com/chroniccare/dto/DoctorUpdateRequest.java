package com.chroniccare.dto;

import lombok.Data;

@Data
public class DoctorUpdateRequest {
    private String specialization, qualification, licenseNumber;
    private String hospitalName, department, phoneNumber;
    private Integer experienceYears;
}
