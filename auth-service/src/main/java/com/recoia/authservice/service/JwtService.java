package com.recoia.authservice.service;

import com.recoia.authservice.model.User;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;

//l'usine à tokens

@Service
public class JwtService {

    private final SecretKey key;
    private final long expirationMs;

    // venus du Config Server
    // jwt.secret et jwt.expiration-ms viennent du config-server (application.yml)
    public JwtService(@Value("${jwt.secret}") String secret,
                      @Value("${jwt.expiration-ms}") long expirationMs) {
        this.key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret)); //clé de signature
        this.expirationMs = expirationMs;
    }

    //Partie 2 : la fabrication d'un token, ligne par ligne
    public String generateToken(User user) {
        Date now = new Date();
        return Jwts.builder()
                .subject(String.valueOf(user.getId())) //2
                .claim("email", user.getEmail()) //lina@recoia.com
                .claim("role", user.getRole().name()) //STUDENT
                .issuedAt(now) //l'heure de fabrication
                .expiration(new Date(now.getTime() + expirationMs)) //l'heure d'expiration : maintenant
                .signWith(key) //la signature
                .compact(); //eyJhbGciOi...
    }

}
