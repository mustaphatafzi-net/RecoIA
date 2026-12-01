package com.recoia.authservice.config;

import com.recoia.authservice.dto.RegisterRequest;
import com.recoia.authservice.mapper.UserMapper;
import com.recoia.authservice.model.User;
import com.recoia.authservice.model.enums.Role;
import com.recoia.authservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Cree 30 comptes etudiants de test.
 * Ils passent APRES l'admin (id 1) : leurs ids sont donc 2 a 31,
 * les memes userId que les profils crees par student-service.
 * Connexion : prenom.nom@recoia.com / Password123
 */
@Slf4j
@Component
@Order(2)   // apres AdminInitializer (@Order(1))
@RequiredArgsConstructor
public class StudentAccountSeeder implements CommandLineRunner {

    private static final String PASSWORD = "Password123";

    // 30 couples { prenom, nom } : l'ordre fixe l'id (le 1er = id 2, le 30e = id 31)
    private static final List<String[]> STUDENTS = List.of(
            new String[]{"Lina", "Benali"}, new String[]{"Yanis", "Khelifi"},
            new String[]{"Amira", "Mansouri"}, new String[]{"Rayan", "Boudiaf"},
            new String[]{"Sara", "Haddad"}, new String[]{"Anis", "Cherif"},
            new String[]{"Nour", "Saidi"}, new String[]{"Walid", "Mebarki"},
            new String[]{"Ines", "Belkacem"}, new String[]{"Karim", "Hamidi"},
            new String[]{"Maya", "Brahimi"}, new String[]{"Samir", "Ziani"},
            new String[]{"Dina", "Ouali"}, new String[]{"Adam", "Bensalem"},
            new String[]{"Rania", "Meziane"}, new String[]{"Oussama", "Taleb"},
            new String[]{"Sofia", "Amrani"}, new String[]{"Ilyes", "Kaci"},
            new String[]{"Meriem", "Zerrouki"}, new String[]{"Hamza", "Djebbar"},
            new String[]{"Yasmine", "Bouzid"}, new String[]{"Nabil", "Rahmani"},
            new String[]{"Celia", "Mokrani"}, new String[]{"Fares", "Lounis"},
            new String[]{"Hana", "Guettaf"}, new String[]{"Riad", "Slimani"},
            new String[]{"Lydia", "Aouadi"}, new String[]{"Bilal", "Messaoud"},
            new String[]{"Aya", "Boukhari"}, new String[]{"Zakaria", "Terki"}
    );

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        String passwordHash = passwordEncoder.encode(PASSWORD);   // calcule une seule fois
        int created = 0;

        for (String[] student : STUDENTS) {
            String email = (student[0] + "." + student[1]).toLowerCase() + "@recoia.com";
            if (userRepository.existsByEmail(email)) {
                continue;   // deja la : on ne duplique pas
            }
            RegisterRequest request = new RegisterRequest(student[0], student[1], email, PASSWORD);
            User user = userMapper.toEntity(request, passwordHash, Role.STUDENT);
            userRepository.save(user);
            created++;
        }
        log.info("{} comptes etudiants de test crees (mot de passe : {})", created, PASSWORD);
    }
}
