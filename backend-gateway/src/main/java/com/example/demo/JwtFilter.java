package com.example.demo;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtFilter extends OncePerRequestFilter {

  private final JwtUtil jwtUtil;
  private final UserRepository userRepository;

  public JwtFilter(JwtUtil jwtUtil, UserRepository userRepository) {
    this.jwtUtil = jwtUtil;
    this.userRepository = userRepository;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request,
      HttpServletResponse response,
      FilterChain filterChain) throws ServletException, IOException {

    String header = request.getHeader("Authorization");
    if (header != null && header.startsWith("Bearer ")
        && SecurityContextHolder.getContext().getAuthentication() == null) {
      String token = header.substring(7).trim();
      try {
        String email = jwtUtil.extractEmail(token);
        userRepository.findByEmailIgnoreCase(email).ifPresent(user -> {
          var auth = new UsernamePasswordAuthenticationToken(
              user.getEmail(),
              null,
              List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole())));
          SecurityContextHolder.getContext().setAuthentication(auth);
        });
      } catch (Exception ignored) {
        // Invalid or expired JWT leaves request unauthenticated
      }
    }

    filterChain.doFilter(request, response);
  }
}