package com.example.demo;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class ResumeAnalysisController {

    private final RestClient restClient;
    private final String nlpServiceUrl;
    private final String nlpServiceBaseUrl;
    private final UserRepository userRepository;
    private final ScanHistoryRepository scanHistoryRepository;
    private final ObjectMapper objectMapper;

    public ResumeAnalysisController(
            RestClient.Builder restClientBuilder,
            @Value("${nlp.service.url}") String nlpServiceUrl,
            @Value("${nlp.service.base-url:http://localhost:8000}") String nlpServiceBaseUrl,
            UserRepository userRepository,
            ScanHistoryRepository scanHistoryRepository,
            ObjectMapper objectMapper) {
        this.restClient = restClientBuilder.build();
        this.nlpServiceUrl = nlpServiceUrl;
        this.nlpServiceBaseUrl = nlpServiceBaseUrl.replaceAll("/+$", "");
        this.userRepository = userRepository;
        this.scanHistoryRepository = scanHistoryRepository;
        this.objectMapper = objectMapper;
    }

    public record ScanHistoryItem(
            Long id,
            String resumeFilename,
            String jobDescription,
            int matchScore,
            List<String> matchedSkills,
            List<String> missingSkills,
            List<String> suggestions,
            String createdAt) {
    }

    @PostMapping(value = "/analyze", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> analyzeResume(
            @RequestParam("file") MultipartFile file,
            @RequestParam("jobDescription") String jobDescription,
            Authentication authentication) {

        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Please upload a non-empty PDF resume."));
        }

        String filename = file.getOriginalFilename();
        if (filename == null || !filename.toLowerCase().endsWith(".pdf")) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Only PDF files are supported."));
        }

        if (jobDescription == null || jobDescription.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Job description cannot be empty."));
        }

        try {
            ByteArrayResource fileResource = new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return filename;
                }
            };

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("file", fileResource);
            body.add("job_description", jobDescription);

            AnalysisResponse response = restClient.post()
                    .uri(nlpServiceUrl)
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(AnalysisResponse.class);

            if (response != null && authentication != null) {
                userRepository.findByEmailIgnoreCase(authentication.getName()).ifPresent(user -> {
                    try {
                        ScanHistoryEntity record = new ScanHistoryEntity();
                        record.setUser(user);
                        record.setResumeFilename(filename);
                        record.setJobDescription(jobDescription);
                        record.setMatchScore(response.matchScore());
                        record.setMatchedSkillsJson(objectMapper.writeValueAsString(response.matchedSkills()));
                        record.setMissingSkillsJson(objectMapper.writeValueAsString(response.missingSkills()));
                        record.setSuggestionsJson(objectMapper.writeValueAsString(response.suggestions()));
                        scanHistoryRepository.save(record);
                    } catch (Exception ignored) {
                        // Keep analysis response intact even if history persistence fails
                    }
                });
            }

            return ResponseEntity.ok(response);

        } catch (RestClientResponseException ex) {
            HttpStatus status = HttpStatus.resolve(ex.getStatusCode().value());
            return ResponseEntity.status(status != null ? status : HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "NLP service error: " + ex.getResponseBodyAsString()));
        } catch (IOException ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to read uploaded file."));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Unable to reach NLP service: " + ex.getMessage()));
        }
    }

    @PostMapping("/roadmap")
    public ResponseEntity<?> generateRoadmap(@RequestBody RoadmapRequest request) {
        try {
            Map<?, ?> response = restClient.post()
                    .uri(nlpServiceBaseUrl + "/nlp/roadmap")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request != null ? request : new RoadmapRequest(List.of(), "Software Engineer", ""))
                    .retrieve()
                    .body(Map.class);
            return ResponseEntity.ok(response);
        } catch (RestClientResponseException ex) {
            HttpStatus status = HttpStatus.resolve(ex.getStatusCode().value());
            return ResponseEntity.status(status != null ? status : HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Roadmap generation error: " + ex.getResponseBodyAsString()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Unable to reach NLP roadmap endpoint: " + ex.getMessage()));
        }
    }

    @PostMapping("/rewrite")
    public ResponseEntity<?> rewriteBullets(@RequestBody RewriteRequest request) {
        if (request == null || request.resumeBullets() == null || request.resumeBullets().isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Please provide at least one resume bullet to rewrite."));
        }
        try {
            Map<?, ?> response = restClient.post()
                    .uri(nlpServiceBaseUrl + "/nlp/rewrite")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(Map.class);
            return ResponseEntity.ok(response);
        } catch (RestClientResponseException ex) {
            HttpStatus status = HttpStatus.resolve(ex.getStatusCode().value());
            return ResponseEntity.status(status != null ? status : HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Bullet rewrite error: " + ex.getResponseBodyAsString()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Unable to reach NLP rewrite endpoint: " + ex.getMessage()));
        }
    }

    @PostMapping(value = "/extract-resume", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> extractResume(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please upload a PDF resume."));
        }
        try {
            String filename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "resume.pdf";
            ByteArrayResource fileResource = new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return filename;
                }
            };

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("file", fileResource);

            Map<?, ?> response = restClient.post()
                    .uri(nlpServiceBaseUrl + "/nlp/extract-resume")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(Map.class);

            return ResponseEntity.ok(response);
        } catch (RestClientResponseException ex) {
            HttpStatus status = HttpStatus.resolve(ex.getStatusCode().value());
            return ResponseEntity.status(status != null ? status : HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Extraction error: " + ex.getResponseBodyAsString()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Unable to extract resume text: " + ex.getMessage()));
        }
    }

    @GetMapping("/history")
    public ResponseEntity<?> getHistory(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }
        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .<ResponseEntity<?>>map(user -> {
                    List<ScanHistoryItem> items = scanHistoryRepository
                            .findByUserIdOrderByCreatedAtDesc(user.getId())
                            .stream()
                            .map(row -> new ScanHistoryItem(
                                    row.getId(),
                                    row.getResumeFilename(),
                                    row.getJobDescription(),
                                    row.getMatchScore(),
                                    readList(row.getMatchedSkillsJson()),
                                    readList(row.getMissingSkillsJson()),
                                    readList(row.getSuggestionsJson()),
                                    row.getCreatedAt().toString()))
                            .toList();
                    return ResponseEntity.ok(items);
                })
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found")));
    }

    @DeleteMapping("/history/{id}")
    public ResponseEntity<?> deleteHistoryItem(@PathVariable Long id, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }
        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .<ResponseEntity<?>>map(user -> scanHistoryRepository.findByIdAndUserId(id, user.getId())
                        .<ResponseEntity<?>>map(record -> {
                            scanHistoryRepository.delete(record);
                            return ResponseEntity.noContent().build();
                        })
                        .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                                .body(Map.of("error", "Scan history item not found."))))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found")));
    }

    private List<String> readList(String json) {
        if (json == null || json.isBlank())
            return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {
            });
        } catch (Exception e) {
            return List.of();
        }
    }
}