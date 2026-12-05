package com.maintenex.backend.security;

import com.maintenex.backend.user.UserDtos.UserResponse;
import com.maintenex.backend.user.UserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.time.Duration;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    public record LoginRequest(@NotBlank String username, @NotBlank String password) {}
    public record LoginResponse(String token, UserResponse user) {}

    private final AuthenticationManager manager;
    private final JwtEncoder encoder;
    private final UserService users;

    public AuthController(AuthenticationManager manager, JwtEncoder encoder, UserService users) {
        this.manager = manager;
        this.encoder = encoder;
        this.users = users;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest r) {
        try {
            manager.authenticate(new UsernamePasswordAuthenticationToken(r.username(), r.password()));
        } catch (AuthenticationException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiants incorrects");
        }
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(r.username())
                .issuedAt(now)
                .expiresAt(now.plus(Duration.ofHours(8)))
                .build();
        String token = encoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new LoginResponse(token, users.me(r.username()));
    }
}
