package com.maintenex.backend.user;

import jakarta.persistence.*;
import org.hibernate.type.NumericBooleanConverter;

@Entity
@Table(name = "APP_USER")
public class AppUser {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 50)
    private String username;
    @Column(name = "PASSWORD_HASH", nullable = false, length = 100)
    private String passwordHash;
    @Column(name = "FULL_NAME", nullable = false, length = 100)
    private String fullName;
    @Column(nullable = false, unique = true, length = 120)
    private String email;
    @Column(length = 30)
    private String phone;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;
    @Convert(converter = NumericBooleanConverter.class)
    @Column(nullable = false)
    private boolean active = true;

    /** Fiche technicien liée au compte (rôle TECHNICIEN). */
    @Column(name = "TECHNICIEN_ID")
    private Long technicienId;

    public Long getTechnicienId() { return technicienId; }
    public void setTechnicienId(Long v) { technicienId = v; }
    public Long getId() { return id; }
    public String getUsername() { return username; }
    public void setUsername(String v) { username = v; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String v) { passwordHash = v; }
    public String getFullName() { return fullName; }
    public void setFullName(String v) { fullName = v; }
    public String getEmail() { return email; }
    public void setEmail(String v) { email = v; }
    public String getPhone() { return phone; }
    public void setPhone(String v) { phone = v; }
    public Role getRole() { return role; }
    public void setRole(Role v) { role = v; }
    public boolean isActive() { return active; }
    public void setActive(boolean v) { active = v; }
}
