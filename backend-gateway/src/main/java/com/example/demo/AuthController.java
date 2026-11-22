package com.example.demo;

import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

  private final UserRepository userRepository;
  private final PasswordEncoder passwordEncoder;
  private final JwtUtil jwtUtil;

  public AuthController(
      UserRepository userRepository,
      PasswordEncoder passwordEncoder,
      JwtUtil jwtUtil) {
    this.userRepository = userRepository;
    this.passwordEncoder = passwordEncoder;
    this.jwtUtil = jwtUtil;
  }

  public record AuthRequest(String email, String password) {
  }

  @PostMapping("/register")
  public ResponseEntity<?> register(@RequestBody AuthRequest req) {
    if (req == null || req.email() == null || req.email().isBlank()
        || req.password() == null || req.password().length() < 6) {
      return ResponseEntity.badRequest()
          .body(Map.of("error", "Valid email and password (at least 6 characters) are required."));
    }
    String normalizedEmail = req.email().trim().toLowerCase();
    if (userRepository.findByEmailIgnoreCase(normalizedEmail).isPresent()) {
      return ResponseEntity.status(HttpStatus.CONFLICT)
          .body(Map.of("error", "An account with this email already exists."));
    }
    UserEntity user = userRepository.save(
        new UserEntity(normalizedEmail, passwordEncoder.encode(req.password()), "USER"));
    return ResponseEntity.status(HttpStatus.CREATED)
        .body(Map.of(
            "token", jwtUtil.generateToken(user.getEmail()),
            "email", user.getEmail(),
            "isGuest", false));
  }

  @PostMapping("/login")
  public ResponseEntity<?> login(@RequestBody AuthRequest req) {
    if (req == null || req.email() == null || req.email().isBlank()
        || req.password() == null || req.password().isBlank()) {
      return ResponseEntity.badRequest()
          .body(Map.of("error", "Email and password are required."));
    }
    return userRepository.findByEmailIgnoreCase(req.email().trim().toLowerCase())
        .filter(u -> passwordEncoder.matches(req.password(), u.getPasswordHash()))
        .<ResponseEntity<?>>map(u -> ResponseEntity.ok(Map.of(
            "token", jwtUtil.generateToken(u.getEmail()),
            "email", u.getEmail(),
            "isGuest", "guest@demo.local".equalsIgnoreCase(u.getEmail()))))
        .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED)
            .body(Map.of("error", "Invalid email or password.")));
  }

  @PostMapping("/guest")
  public ResponseEntity<?> guestLogin() {
    String guestEmail = "guest@demo.local";
    UserEntity guest = userRepository.findByEmailIgnoreCase(guestEmail)
        .orElseGet(() -> userRepository.save(new UserEntity(
            guestEmail,
            passwordEncoder.encode(UUID.randomUUID().toString()),
            "USER")));
    return ResponseEntity.ok(Map.of(
        "token", jwtUtil.generateToken(guest.getEmail()),
        "email", guest.getEmail(),
        "isGuest", true));
  }
}