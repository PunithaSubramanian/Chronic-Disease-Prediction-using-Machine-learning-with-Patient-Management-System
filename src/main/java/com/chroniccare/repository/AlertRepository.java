package com.chroniccare.repository;

import com.chroniccare.entity.Alert;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AlertRepository extends JpaRepository<Alert, Long> {
    List<Alert> findByReadByDoctorFalseOrderByCreatedAtDesc();
    List<Alert> findByPatientIdOrderByCreatedAtDesc(Long patientId);
    long countByReadByDoctorFalse();
}
