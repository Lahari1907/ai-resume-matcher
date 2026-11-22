package com.example.demo;

import java.util.List;

public record RoadmapRequest(
    List<String> missingSkills,
    String jobRole,
    String jobDescription) {
}
