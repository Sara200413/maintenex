package com.maintenex.backend.security;

import com.maintenex.backend.user.AppUserRepository;
import com.maintenex.backend.user.Role;
import com.maintenex.backend.user.UserDtos.CreateUserRequest;
import com.maintenex.backend.user.UserService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/** Crée le premier administrateur si la table est vide. */
@Component
public class AdminInitializer implements CommandLineRunner {
    private final AppUserRepository repo;
    private final UserService users;
    private final String password;

    public AdminInitializer(AppUserRepository repo, UserService users,
                            @Value("${app.admin.password:}") String password) {
        this.repo = repo;
        this.users = users;
        this.password = password;
    }

    @Override
    public void run(String... args) {
        if (repo.count() == 0 && password.length() >= 8) {
            users.create(new CreateUserRequest("admin", password, "Administrateur",
                    "admin@maintenex.local", null, Role.ADMIN, null));
        }
    }
}
