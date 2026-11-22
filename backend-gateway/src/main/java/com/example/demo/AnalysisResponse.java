
package com.example.demo;

import java.util.List;

public record AnalysisResponse(
                int matchScore,
                List<String> matchedSkills,
                List<String> missingSkills,
                List<String> suggestions) {
}
