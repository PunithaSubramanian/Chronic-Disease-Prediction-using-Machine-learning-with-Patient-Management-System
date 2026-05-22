package com.chroniccare.dto;

import com.chroniccare.enums.Role;
import lombok.Data;

@Data
public class RegisterRequest {
    private String name, email, password;
    private Role role;
    private String specialization, qualification, licenseNumber;
    private String hospitalName, department, phoneNumber;
    private Integer experienceYears;
    private Integer age;
    private String gender, bloodGroup, address;
}
