package com.chroniccare.repository;

import com.chroniccare.entity.MedicalRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MedicalRecordRepository extends JpaRepository<MedicalRecord, Long> {
    List<MedicalRecord> findByPatientIdOrderByRecordDateDesc(Long patientId);
    List<MedicalRecord> findByDoctorIdOrderByRecordDateDesc(Long doctorId);
    List<MedicalRecord> findAllByOrderByRecordDateDesc();
    long countByPatientId(Long patientId);
}
