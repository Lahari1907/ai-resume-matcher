package com.example.demo;

import java.util.List;

public record RewriteRequest(
    List<String> resumeBullets,
    String jobDescription,
    String targetRole) {
}