package cl.duocuc.hardwarenexus.ms_tienda.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Date;
import java.util.function.Function;

@Service
public class JwtService {

    @Value("${jwt.secret:MiClaveSuperSecretaDeDesarrolloBackend2026HardwareNexusDSY1104!}")
    private String secretKey;

    private Key getSigningKey() {
        return Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));
    }

    public Claims extractAllClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getSigningKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        final Claims claims = extractAllClaims(token);
        return claimsResolver.apply(claims);
    }

    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public Long extractUserId(String token) {
        return extractClaim(token, claims -> {
            Object id = claims.get("id");
            if (id == null) {
                id = claims.get("userId");
            }
            if (id instanceof Number num) {
                return num.longValue();
            }
            return null;
        });
    }

    public String extractRol(String token) {
        return extractClaim(token, claims -> (String) claims.get("rol"));
    }

    public String extractNombre(String token) {
        return extractClaim(token, claims -> {
            String nombre = (String) claims.get("nombre");
            String apellido = (String) claims.get("apellido");
            if (nombre != null && apellido != null) {
                return nombre + " " + apellido;
            }
            return nombre != null ? nombre : "";
        });
    }

    public boolean isTokenValid(String token) {
        try {
            return !isTokenExpired(token);
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    private boolean isTokenExpired(String token) {
        return extractClaim(token, Claims::getExpiration).before(new Date());
    }
}
