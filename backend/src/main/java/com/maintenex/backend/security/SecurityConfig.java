package com.maintenex.backend.security;

import com.maintenex.backend.user.AppUserRepository;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import java.util.List;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http, AppUserRepository repo) throws Exception {
        String[] metier = {"/api/equipements/**", "/api/techniciens/**", "/api/interventions/**", "/api/stats/**"};
        String[] gestion = {"ADMIN", "RESPONSABLE"};
        return http
                .csrf(c -> c.disable()) // jeton envoyé dans l'en-tête, pas de cookie de session
                .cors(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/api/auth/login", "/error").permitAll()
                        .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()
                        .requestMatchers("/api/users/**").hasRole("ADMIN")
                        .requestMatchers("/api/profile/**").authenticated()
                        // RG-14 : le technicien ne voit ni la liste du personnel ni les indicateurs de gestion
                        // plans préventifs : gestion uniquement ; pièces d'une intervention : contrôle fin dans le contrôleur
                        .requestMatchers("/api/plans/**").hasAnyRole(gestion)
                        // couche IA : affectation intelligente et compétences, gestion uniquement
                        .requestMatchers("/api/ia/**").hasAnyRole(gestion)
                        .requestMatchers("/api/interventions/*/pieces", "/api/interventions/*/pieces/*")
                            .hasAnyRole("ADMIN", "RESPONSABLE", "TECHNICIEN")
                        .requestMatchers(HttpMethod.GET, "/api/pieces/**").authenticated()
                        .requestMatchers("/api/pieces/**").hasAnyRole(gestion)
                        .requestMatchers(HttpMethod.GET, "/api/techniciens/**", "/api/stats/**").hasAnyRole(gestion)
                        .requestMatchers(HttpMethod.GET, metier).authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/interventions/*/demarrer", "/api/interventions/*/terminer")
                            .hasAnyRole("ADMIN", "RESPONSABLE", "TECHNICIEN")
                        .requestMatchers(metier).hasAnyRole(gestion)
                        .anyRequest().denyAll())
                .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(jwtConverter(repo))))
                .build();
    }

    @Bean
    PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }

    @Bean
    UserDetailsService userDetailsService(AppUserRepository repo) {
        return username -> repo.findByUsername(username)
                .map(u -> User.withUsername(u.getUsername()).password(u.getPasswordHash())
                        .roles(u.getRole().name()).disabled(!u.isActive()).build())
                .orElseThrow(() -> new UsernameNotFoundException("Utilisateur inconnu"));
    }

    /** Rôle et statut relus en base : un compte désactivé est bloqué immédiatement. */
    // pas un @Bean : Spring MVC essaierait d'enregistrer ce lambda comme convertisseur web
    private Converter<Jwt, AbstractAuthenticationToken> jwtConverter(AppUserRepository repo) {
        return jwt -> repo.findByUsername(jwt.getSubject())
                .filter(u -> u.isActive())
                .map(u -> new JwtAuthenticationToken(jwt,
                        List.of(new SimpleGrantedAuthority("ROLE_" + u.getRole().name())), u.getUsername()))
                .orElseThrow(() -> new BadCredentialsException("Compte inactif ou supprimé"));
    }

    @Bean
    AuthenticationManager authenticationManager(AuthenticationConfiguration c) throws Exception {
        return c.getAuthenticationManager();
    }

    @Bean
    SecretKey jwtKey(@Value("${app.jwt.secret}") String secret) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) throw new IllegalStateException("app.jwt.secret : 32 caractères minimum");
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    JwtEncoder jwtEncoder(SecretKey key) { return new NimbusJwtEncoder(new ImmutableSecret<>(key)); }

    @Bean
    JwtDecoder jwtDecoder(SecretKey key) {
        return NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(@Value("${app.cors.origin:http://localhost:4200}") String origin) {
        CorsConfiguration c = new CorsConfiguration();
        c.setAllowedOrigins(List.of(origin));
        c.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        c.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", c);
        return source;
    }
}
