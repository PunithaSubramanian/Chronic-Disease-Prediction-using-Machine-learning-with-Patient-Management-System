package com.chroniccare.controller;

import com.chroniccare.dto.*;
import com.chroniccare.entity.*;
import com.chroniccare.enums.Role;
import com.chroniccare.repository.*;
import com.chroniccare.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository    userRepo;
    private final DoctorRepository  doctorRepo;
    private final PatientRepository patientRepo;
    private final PasswordEncoder   encoder;
    private final AuthenticationManager authManager;
    private final JwtUtil           jwtUtil;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest req) {
        if (userRepo.existsByEmail(req.getEmail()))
            return ResponseEntity.badRequest().body("Email already registered");

        if (req.getPassword() == null || req.getPassword().length() < 6)
            return ResponseEntity.badRequest().body("Password must be at least 6 characters");

        User user = User.builder()
            .name(req.getName())
            .email(req.getEmail().toLowerCase().trim())
            .password(encoder.encode(req.getPassword()))
            .role(req.getRole() != null ? req.getRole() : Role.PATIENT)
            .build();
        user = userRepo.save(user);

        Long profileId;

        if (user.getRole() == Role.DOCTOR) {
            Doctor doc = Doctor.builder()
                .user(user)
                .specialization(req.getSpecialization())
                .qualification(req.getQualification())
                .licenseNumber(req.getLicenseNumber())
                .hospitalName(req.getHospitalName())
                .department(req.getDepartment())
                .phoneNumber(req.getPhoneNumber())
                .experienceYears(req.getExperienceYears())
                .build();
            profileId = doctorRepo.save(doc).getId();
        } else {
            Patient pat = Patient.builder()
                .user(user)
                .age(req.getAge())
                .gender(req.getGender())
                .phoneNumber(req.getPhoneNumber())
                .bloodGroup(req.getBloodGroup())
                .address(req.getAddress())
                .build();
            profileId = patientRepo.save(pat).getId();
        }

        return ResponseEntity.ok(buildAuthResponse(user, profileId));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req) {
        try {
            authManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                    req.getEmail().toLowerCase().trim(),
                    req.getPassword()
                )
            );
        } catch (BadCredentialsException e) {
            return ResponseEntity.status(401).body("Invalid email or password");
        }

        User user = userRepo.findByEmail(req.getEmail().toLowerCase().trim()).orElseThrow();

        Long profileId = null;
        if (user.getRole() == Role.DOCTOR) {
            profileId = doctorRepo.findByUserId(user.getId()).map(Doctor::getId).orElse(null);
        } else {
            profileId = patientRepo.findByUserId(user.getId()).map(Patient::getId).orElse(null);
        }

        return ResponseEntity.ok(buildAuthResponse(user, profileId));
    }

    private AuthResponse buildAuthResponse(User user, Long profileId) {
        return AuthResponse.builder()
            .token(jwtUtil.generateToken(user))
            .name(user.getName())
            .email(user.getEmail())
            .role(user.getRole().name())
            .userId(user.getId())
            .profileId(profileId)
            .build();
    }
}
