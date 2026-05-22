package com.chroniccare.security;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.*;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(c -> c.disable())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth


                // ── Public ───────────────────────────────────────────────
                .requestMatchers("/api/auth/**").permitAll()

                // ── Doctor only ──────────────────────────────────────────
                .requestMatchers("/api/analytics/**").hasRole("DOCTOR")
                .requestMatchers(HttpMethod.GET,  "/api/patients").hasRole("DOCTOR")
                .requestMatchers(HttpMethod.GET,  "/api/patients/all").hasRole("DOCTOR")
                .requestMatchers(HttpMethod.DELETE,"/api/patients/**").hasRole("DOCTOR")
                .requestMatchers(HttpMethod.POST, "/api/medical-records").hasRole("DOCTOR")
                .requestMatchers(HttpMethod.DELETE,"/api/medical-records/**").hasRole("DOCTOR")
                .requestMatchers(HttpMethod.PATCH, "/api/appointments/**").hasRole("DOCTOR")
                .requestMatchers(HttpMethod.GET,  "/api/appointments/all").hasRole("DOCTOR")
                .requestMatchers(HttpMethod.GET,  "/api/predictions/all").hasRole("DOCTOR")
                .requestMatchers(HttpMethod.GET,  "/api/doctors/all").hasRole("DOCTOR")

                // ── Both authenticated ────────────────────────────────────
                .requestMatchers("/api/doctors/me").authenticated()
                .requestMatchers("/api/doctors/*/public").authenticated()
                .requestMatchers("/api/patients/me/**").authenticated()
                .requestMatchers("/api/predictions/**").authenticated()
                .requestMatchers(HttpMethod.POST, "/api/predict/**").authenticated()
                .requestMatchers(HttpMethod.POST, "/api/appointments/book").authenticated()
                .requestMatchers("/api/appointments/mine").authenticated()
                .requestMatchers("/api/medical-records/**").authenticated()
                    .requestMatchers(HttpMethod.POST,  "/api/files/upload").hasRole("PATIENT")
                    .requestMatchers(HttpMethod.GET,   "/api/files/mine").hasRole("PATIENT")
                    .requestMatchers(HttpMethod.PATCH, "/api/files/*/share").hasRole("PATIENT")
                    .requestMatchers(HttpMethod.DELETE,"/api/files/*").hasRole("PATIENT")
                    .requestMatchers(HttpMethod.GET,   "/api/files/patient/*/shared").hasRole("DOCTOR")
                    .requestMatchers(HttpMethod.GET,   "/api/files/download/*").authenticated()
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authManager(AuthenticationConfiguration cfg) throws Exception {
        return cfg.getAuthenticationManager();
    }
}
