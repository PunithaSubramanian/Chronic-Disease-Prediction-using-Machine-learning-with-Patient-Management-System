//package com.chroniccare.controller;
//
//import com.chroniccare.dto.PredictionRequest;
//import com.chroniccare.entity.*;
//import com.chroniccare.repository.*;
//import com.chroniccare.security.JwtUtil;
//import com.fasterxml.jackson.databind.ObjectMapper;
//import lombok.RequiredArgsConstructor;
//import org.springframework.beans.factory.annotation.Value;
//import org.springframework.core.io.ByteArrayResource;
//import org.springframework.http.*;
//import org.springframework.util.LinkedMultiValueMap;
//import org.springframework.util.MultiValueMap;
//import org.springframework.web.bind.annotation.*;
//import org.springframework.web.client.RestTemplate;
//import org.springframework.web.multipart.MultipartFile;
//
//import java.util.*;
//
//@RestController
//@RequestMapping("/api")
//@RequiredArgsConstructor
//public class PredictionController {
//
//    private final PredictionRepository predRepo;
//    private final PatientRepository    patRepo;
//    private final JwtUtil              jwtUtil;
//    private final RestTemplate         restTemplate;
//    private final ObjectMapper         objectMapper;
//
//    @Value("${ml.service.url}")
//    private String mlUrl;
//
//    @GetMapping("/predictions/all")
//    public List<Prediction> getAll() {
//        return predRepo.findAllByOrderByPredictedAtDesc();
//    }
//
//    @GetMapping("/predictions/{id}")
//    public ResponseEntity<Prediction> getById(@PathVariable Long id) {
//        return predRepo.findById(id)
//            .map(ResponseEntity::ok)
//            .orElse(ResponseEntity.notFound().build());
//    }
//
//    @GetMapping("/predictions/patient/{patientId}")
//    public List<Prediction> byPatient(@PathVariable Long patientId) {
//        return predRepo.findByPatientIdOrderByPredictedAtDesc(patientId);
//    }
//
//    @PostMapping("/predict")
//    public ResponseEntity<?> predict(
//            @RequestBody PredictionRequest req,
//            @RequestHeader("Authorization") String auth) {
//        try {
//            Patient patient = resolvePatient(req.getPatientId(), auth);
//            Map<String,Object> payload = buildPayload(req, patient);
//            Map<?,?> result = callMlPost("/predict", payload);
//            savePrediction(patient, result, req, "FORM", null);
//            return ResponseEntity.ok(result);
//        } catch (Exception e) {
//            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
//        }
//    }
//
//    @PostMapping("/predict/voice")
//    public ResponseEntity<?> predictVoice(
//            @RequestBody Map<String,Object> body,
//            @RequestHeader("Authorization") String auth) {
//        try {
//            String transcript = (String) body.getOrDefault("transcript", "");
//            if (transcript.isBlank())
//                return ResponseEntity.badRequest().body(Map.of("error","transcript is required"));
//
//            Long pid = body.containsKey("patientId") ?
//                ((Number) body.get("patientId")).longValue() : null;
//            Patient patient = resolvePatient(pid, auth);
//
//            Map<String,Object> mlBody = new HashMap<>();
//            mlBody.put("transcript", transcript);
//            Map<?,?> result = callMlPost("/predict/voice", mlBody);
//            savePrediction(patient, result, null, "VOICE", transcript);
//            return ResponseEntity.ok(result);
//        } catch (Exception e) {
//            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
//        }
//    }
//
//    @PostMapping("/predict/image")
//    public ResponseEntity<?> predictImage(
//            @RequestParam("image") MultipartFile file,
//            @RequestParam(value = "patientId", required = false) Long patientId,
//            @RequestHeader("Authorization") String auth) {
//        try {
//            Patient patient = resolvePatient(patientId, auth);
//
//            HttpHeaders headers = new HttpHeaders();
//            headers.setContentType(MediaType.MULTIPART_FORM_DATA);
//            MultiValueMap<String,Object> form = new LinkedMultiValueMap<>();
//            form.add("image", new ByteArrayResource(file.getBytes()) {
//                @Override public String getFilename() { return file.getOriginalFilename(); }
//            });
//            Map<?,?> result = restTemplate.postForEntity(
//                mlUrl + "/predict/image",
//                new HttpEntity<>(form, headers),
//                Map.class
//            ).getBody();
//
//            savePrediction(patient, result, null, "IMAGE", null);
//            return ResponseEntity.ok(result);
//        } catch (Exception e) {
//            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
//        }
//    }
//
//    private Patient resolvePatient(Long patientId, String authHeader) {
//        if (patientId != null) {
//            return patRepo.findById(patientId)
//                .orElseThrow(() -> new RuntimeException("Patient not found: " + patientId));
//        }
//        Long userId = jwtUtil.extractUserId(authHeader.substring(7));
//        return patRepo.findByUserId(userId)
//            .orElseThrow(() -> new RuntimeException("Patient profile not found for this user"));
//    }
//
//    private Map<String,Object> buildPayload(PredictionRequest r, Patient p) {
//        Map<String,Object> m = new LinkedHashMap<>();
//        m.put("age",                 p.getAge() != null ? p.getAge() : 30);
//        m.put("bmi",                 r.getBmi()               != null ? r.getBmi()               : 22.0);
//        m.put("glucose",             r.getGlucose()           != null ? r.getGlucose()           : 90.0);
//        m.put("blood_pressure",      r.getBloodPressure()     != null ? r.getBloodPressure()     : 75.0);
//        m.put("cholesterol",         r.getCholesterol()       != null ? r.getCholesterol()       : 170.0);
//        m.put("hemoglobin",          r.getHemoglobin()        != null ? r.getHemoglobin()        : 14.0);
//        m.put("creatinine",          r.getCreatinine()        != null ? r.getCreatinine()        : 0.9);
//        m.put("alt",                 r.getAlt()               != null ? r.getAlt()               : 25.0);
//        m.put("oxygen_saturation",   r.getOxygenSaturation()  != null ? r.getOxygenSaturation()  : 98.0);
//        m.put("fever",               orZ(r.getFever()));
//        m.put("fatigue",             orZ(r.getFatigue()));
//        m.put("weight_loss",         orZ(r.getWeightLoss()));
//        m.put("frequent_urination",  orZ(r.getFrequentUrination()));
//        m.put("chest_pain",          orZ(r.getChestPain()));
//        m.put("shortness_of_breath", orZ(r.getShortnessOfBreath()));
//        m.put("wheezing",            orZ(r.getWheezing()));
//        m.put("nausea",              orZ(r.getNausea()));
//        m.put("jaundice",            orZ(r.getJaundice()));
//        m.put("swelling",            orZ(r.getSwelling()));
//        m.put("smoking",             orZ(r.getSmoking()));
//        m.put("alcohol",             orZ(r.getAlcohol()));
//        m.put("family_history",      orZ(r.getFamilyHistory()));
//        m.put("gender",              "Male".equalsIgnoreCase(p.getGender()) ? 1 : 0);
//        return m;
//    }
//
//    private Map<?,?> callMlPost(String path, Object body) {
//        HttpHeaders h = new HttpHeaders();
//        h.setContentType(MediaType.APPLICATION_JSON);
//        return restTemplate.postForEntity(mlUrl + path, new HttpEntity<>(body, h), Map.class).getBody();
//    }
//
//    private void savePrediction(Patient patient, Map<?,?> result,
//                                 PredictionRequest req, String type, String transcript) {
//        try {
//            String disease    = (String) result.get("predicted_disease");
//            double confidence = ((Number) result.get("confidence")).doubleValue();
//            String probJson   = objectMapper.writeValueAsString(result.get("all_probabilities"));
//
//            Prediction p = Prediction.builder()
//                .patient(patient)
//                .predictedDisease(disease)
//                .confidence(confidence)
//                .predictionType(type)
//                .transcript(transcript)
//                .allProbabilitiesJson(probJson)
//                .bmi(req != null ? req.getBmi() : null)
//                .glucose(req != null ? req.getGlucose() : null)
//                .bloodPressure(req != null ? req.getBloodPressure() : null)
//                .cholesterol(req != null ? req.getCholesterol() : null)
//                .hemoglobin(req != null ? req.getHemoglobin() : null)
//                .creatinine(req != null ? req.getCreatinine() : null)
//                .alt(req != null ? req.getAlt() : null)
//                .oxygenSaturation(req != null ? req.getOxygenSaturation() : null)
//                .fever(req != null ? req.getFever() : null)
//                .fatigue(req != null ? req.getFatigue() : null)
//                .weightLoss(req != null ? req.getWeightLoss() : null)
//                .frequentUrination(req != null ? req.getFrequentUrination() : null)
//                .chestPain(req != null ? req.getChestPain() : null)
//                .shortnessOfBreath(req != null ? req.getShortnessOfBreath() : null)
//                .wheezing(req != null ? req.getWheezing() : null)
//                .nausea(req != null ? req.getNausea() : null)
//                .jaundice(req != null ? req.getJaundice() : null)
//                .swelling(req != null ? req.getSwelling() : null)
//                .smoking(req != null ? req.getSmoking() : null)
//                .alcohol(req != null ? req.getAlcohol() : null)
//                .familyHistory(req != null ? req.getFamilyHistory() : null)
//                .build();
//            predRepo.save(p);
//        } catch (Exception e) {
//            System.err.println("Warning: could not save prediction to DB: " + e.getMessage());
//        }
//    }
//
//    private int orZ(Integer v) { return v != null ? v : 0; }
//}


package com.chroniccare.controller;

import com.chroniccare.dto.PredictionRequest;
import com.chroniccare.entity.*;
import com.chroniccare.repository.*;
import com.chroniccare.security.JwtUtil;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PredictionController {

    private final PredictionRepository predRepo;
    private final PatientRepository    patRepo;
    private final AlertRepository      alertRepo;
    private final JwtUtil              jwtUtil;
    private final RestTemplate         restTemplate;
    private final ObjectMapper         objectMapper;

    @Value("${ml.service.url}")
    private String mlUrl;

    // ── Fetch all (doctor) ───────────────────────────────────────────────────
    @GetMapping("/predictions/all")
    public List<Prediction> getAll() {
        return predRepo.findAllByOrderByPredictedAtDesc();
    }

    @GetMapping("/predictions/{id}")
    public ResponseEntity<Prediction> getById(@PathVariable Long id) {
        return predRepo.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/predictions/patient/{patientId}")
    public List<Prediction> byPatient(@PathVariable Long patientId) {
        return predRepo.findByPatientIdOrderByPredictedAtDesc(patientId);
    }

    // ── FORM prediction ──────────────────────────────────────────────────────
    @PostMapping("/predict")
    public ResponseEntity<?> predict(
            @RequestBody PredictionRequest req,
            @RequestHeader("Authorization") String auth) {
        try {
            Patient patient = resolvePatient(req.getPatientId(), auth);
            Map<String,Object> payload = buildPayload(req, patient);
            Map<?,?> result = callMlPost("/predict", payload);
            savePrediction(patient, result, req, "FORM", null);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ── VOICE prediction ─────────────────────────────────────────────────────
    @PostMapping("/predict/voice")
    public ResponseEntity<?> predictVoice(
            @RequestBody Map<String,Object> body,
            @RequestHeader("Authorization") String auth) {
        try {
            String transcript = (String) body.getOrDefault("transcript", "");
            if (transcript.isBlank())
                return ResponseEntity.badRequest().body(Map.of("error","transcript is required"));

            Long pid = body.containsKey("patientId") ?
                    ((Number) body.get("patientId")).longValue() : null;
            Patient patient = resolvePatient(pid, auth);

            Map<String,Object> mlBody = new HashMap<>();
            mlBody.put("transcript", transcript);
            Map<?,?> result = callMlPost("/predict/voice", mlBody);
            savePrediction(patient, result, null, "VOICE", transcript);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ── IMAGE prediction ─────────────────────────────────────────────────────
    @PostMapping("/predict/image")
    public ResponseEntity<?> predictImage(
            @RequestParam("image") MultipartFile file,
            @RequestParam(value = "patientId", required = false) Long patientId,
            @RequestHeader("Authorization") String auth) {
        try {
            Patient patient = resolvePatient(patientId, auth);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);
            MultiValueMap<String,Object> form = new LinkedMultiValueMap<>();
            form.add("image", new ByteArrayResource(file.getBytes()) {
                @Override public String getFilename() { return file.getOriginalFilename(); }
            });
            Map<?,?> result = restTemplate.postForEntity(
                    mlUrl + "/predict/image",
                    new HttpEntity<>(form, headers),
                    Map.class
            ).getBody();

            savePrediction(patient, result, null, "IMAGE", null);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────────
    private Patient resolvePatient(Long patientId, String authHeader) {
        if (patientId != null) {
            return patRepo.findById(patientId)
                    .orElseThrow(() -> new RuntimeException("Patient not found: " + patientId));
        }
        Long userId = jwtUtil.extractUserId(authHeader.substring(7));
        return patRepo.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Patient profile not found for this user"));
    }

    private Map<String,Object> buildPayload(PredictionRequest r, Patient p) {
        Map<String,Object> m = new LinkedHashMap<>();
        m.put("age",                 p.getAge() != null ? p.getAge() : 30);
        m.put("bmi",                 r.getBmi()               != null ? r.getBmi()               : 22.0);
        m.put("glucose",             r.getGlucose()           != null ? r.getGlucose()           : 90.0);
        m.put("blood_pressure",      r.getBloodPressure()     != null ? r.getBloodPressure()     : 75.0);
        m.put("cholesterol",         r.getCholesterol()       != null ? r.getCholesterol()       : 170.0);
        m.put("hemoglobin",          r.getHemoglobin()        != null ? r.getHemoglobin()        : 14.0);
        m.put("creatinine",          r.getCreatinine()        != null ? r.getCreatinine()        : 0.9);
        m.put("alt",                 r.getAlt()               != null ? r.getAlt()               : 25.0);
        m.put("oxygen_saturation",   r.getOxygenSaturation()  != null ? r.getOxygenSaturation()  : 98.0);
        m.put("fever",               orZ(r.getFever()));
        m.put("fatigue",             orZ(r.getFatigue()));
        m.put("weight_loss",         orZ(r.getWeightLoss()));
        m.put("frequent_urination",  orZ(r.getFrequentUrination()));
        m.put("chest_pain",          orZ(r.getChestPain()));
        m.put("shortness_of_breath", orZ(r.getShortnessOfBreath()));
        m.put("wheezing",            orZ(r.getWheezing()));
        m.put("nausea",              orZ(r.getNausea()));
        m.put("jaundice",            orZ(r.getJaundice()));
        m.put("swelling",            orZ(r.getSwelling()));
        m.put("smoking",             orZ(r.getSmoking()));
        m.put("alcohol",             orZ(r.getAlcohol()));
        m.put("family_history",      orZ(r.getFamilyHistory()));
        m.put("gender",              "Male".equalsIgnoreCase(p.getGender()) ? 1 : 0);
        return m;
    }

    private Map<?,?> callMlPost(String path, Object body) {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        return restTemplate.postForEntity(mlUrl + path, new HttpEntity<>(body, h), Map.class).getBody();
    }

    private void savePrediction(Patient patient, Map<?,?> result,
                                PredictionRequest req, String type, String transcript) {
        try {
            String disease    = (String) result.get("predicted_disease");
            double confidence = ((Number) result.get("confidence")).doubleValue();
            String probJson   = objectMapper.writeValueAsString(result.get("all_probabilities"));

            Prediction p = Prediction.builder()
                    .patient(patient)
                    .predictedDisease(disease)
                    .confidence(confidence)
                    .predictionType(type)
                    .transcript(transcript)
                    .allProbabilitiesJson(probJson)
                    .bmi(req != null ? req.getBmi() : null)
                    .glucose(req != null ? req.getGlucose() : null)
                    .bloodPressure(req != null ? req.getBloodPressure() : null)
                    .cholesterol(req != null ? req.getCholesterol() : null)
                    .hemoglobin(req != null ? req.getHemoglobin() : null)
                    .creatinine(req != null ? req.getCreatinine() : null)
                    .alt(req != null ? req.getAlt() : null)
                    .oxygenSaturation(req != null ? req.getOxygenSaturation() : null)
                    .fever(req != null ? req.getFever() : null)
                    .fatigue(req != null ? req.getFatigue() : null)
                    .weightLoss(req != null ? req.getWeightLoss() : null)
                    .frequentUrination(req != null ? req.getFrequentUrination() : null)
                    .chestPain(req != null ? req.getChestPain() : null)
                    .shortnessOfBreath(req != null ? req.getShortnessOfBreath() : null)
                    .wheezing(req != null ? req.getWheezing() : null)
                    .nausea(req != null ? req.getNausea() : null)
                    .jaundice(req != null ? req.getJaundice() : null)
                    .swelling(req != null ? req.getSwelling() : null)
                    .smoking(req != null ? req.getSmoking() : null)
                    .alcohol(req != null ? req.getAlcohol() : null)
                    .familyHistory(req != null ? req.getFamilyHistory() : null)
                    .build();
            Prediction saved = predRepo.save(p);

            // Auto-generate alert for high-confidence serious disease predictions
            generateAlertIfNeeded(patient, saved, disease, confidence);

        } catch (Exception e) {
            System.err.println("Warning: could not save prediction to DB: " + e.getMessage());
        }
    }

    private static final Set<String> SERIOUS_DISEASES = Set.of(
            "heart disease", "chronic kidney disease", "liver disease", "diabetes"
    );
    private static final double HIGH_THRESHOLD    = 0.80;
    private static final double CRITICAL_THRESHOLD= 0.90;

    private void generateAlertIfNeeded(Patient patient, Prediction prediction,
                                       String disease, double confidence) {
        if (disease == null || "Healthy".equalsIgnoreCase(disease)) return;
        if (!SERIOUS_DISEASES.contains(disease.toLowerCase())) return;
        if (confidence < HIGH_THRESHOLD) return;

        String severity = confidence >= CRITICAL_THRESHOLD ? "CRITICAL" : "HIGH";
        String msg = String.format(
                "Patient %s has a %s-confidence (%.0f%%) prediction of %s. Immediate review recommended.",
                patient.getUser() != null ? patient.getUser().getName() : "ID:" + patient.getId(),
                severity, confidence * 100, disease
        );

        Alert alert = Alert.builder()
                .patient(patient)
                .prediction(prediction)
                .disease(disease)
                .confidence(confidence)
                .severity(severity)
                .message(msg)
                .readByDoctor(false)
                .build();
        alertRepo.save(alert);
    }

    private int orZ(Integer v) { return v != null ? v : 0; }
}
