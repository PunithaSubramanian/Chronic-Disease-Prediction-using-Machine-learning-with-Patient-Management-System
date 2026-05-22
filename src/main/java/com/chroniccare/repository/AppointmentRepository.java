package com.chroniccare.repository;

import com.chroniccare.entity.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByPatientIdOrderByAppointmentTimeDesc(Long patientId);
    List<Appointment> findByDoctorIdOrderByAppointmentTimeDesc(Long doctorId);
    List<Appointment> findAllByOrderByAppointmentTimeDesc();
    long countByPatientId(Long patientId);
    long countByDoctorId(Long doctorId);
    long countByStatus(String status);
}
