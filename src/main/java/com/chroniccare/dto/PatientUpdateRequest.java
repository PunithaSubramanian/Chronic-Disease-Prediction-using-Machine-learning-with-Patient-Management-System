package com.chroniccare.dto;

import com.chroniccare.enums.Role;
import lombok.*;
import java.time.LocalDateTime;

@Data
public class PatientUpdateRequest {
    private Integer age;
    private String gender, phoneNumber, bloodGroup, address;
}
