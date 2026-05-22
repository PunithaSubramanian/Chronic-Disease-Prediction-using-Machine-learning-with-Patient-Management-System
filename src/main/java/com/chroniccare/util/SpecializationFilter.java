package com.chroniccare.util;

import java.util.List;

/**
 * Maps a doctor's specialization string to a patient filter.
 * Returns null from {@link #from} if no filter is defined for the specialization.
 */
public class SpecializationFilter {

    private final List<String> diseases;
    private final String kw1;
    private final String kw2;

    public SpecializationFilter(List<String> diseases, String kw1, String kw2) {
        this.diseases = diseases;
        this.kw1      = kw1;
        this.kw2      = kw2;
    }

    public List<String> getDiseases() { return diseases; }
    public String getKw1()            { return kw1; }
    public String getKw2()            { return kw2; }

    /**
     * Returns a SpecializationFilter for known specializations, or null.
     * Caller is responsible for handling the null case.
     */
    public static SpecializationFilter from(String specialization) {
        if (specialization == null) return null;

        String s = specialization.toLowerCase();

        if (s.contains("cardio")) {
            return new SpecializationFilter(
                    List.of("Heart Disease", "Hypertension"),
                    "chest", "heart"
            );
        }
        if (s.contains("diabetes")) {
            return new SpecializationFilter(
                    List.of("Diabetes"),
                    "glucose", "insulin"
            );
        }

        return null; // No filter defined for this specialization
    }
}