package com.recoia.authservice.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;

//dire à Spring Security de nous laisser tranquilles
@Configuration
public class SecurityConfig {

    // La gateway verifie le JWT : ici on laisse passer les requetes.
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable) //on désactive la protection CSRF.
                //toute requête est autorisée
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll());
        return http.build(); //construit et rend la règle
    }
}
