package com.hardwarenexus.auth.controller;

import com.hardwarenexus.auth.dto.RegistroRequest;
import com.hardwarenexus.auth.dto.UsuarioResponse;
import com.hardwarenexus.auth.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/v1/usuarios")
@Tag(name = "Usuarios", description = "Gestión administrativa de usuarios (RBAC)")
@SecurityRequirement(name = "Bearer Authentication")
public class UsuarioController {

    @Autowired
    private AuthService authService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'VENDEDOR')")
    @Operation(summary = "Listar usuarios", description = "Retorna todos los usuarios registrados (requiere ADMIN o VENDEDOR)")
    public ResponseEntity<List<UsuarioResponse>> listarTodos() {
        return ResponseEntity.ok(authService.listarTodos());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'VENDEDOR')")
    @Operation(summary = "Obtener usuario por ID")
    public ResponseEntity<?> obtenerPorId(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(authService.obtenerPorId(id));
        } catch (IllegalArgumentException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Actualizar usuario", description = "Modifica datos de perfil o rol del usuario (exclusivo ADMIN)")
    public ResponseEntity<?> actualizar(@PathVariable Long id, @RequestBody RegistroRequest request) {
        try {
            return ResponseEntity.ok(authService.actualizarUsuario(id, request));
        } catch (IllegalArgumentException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    @PatchMapping("/{id}/desactivar")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Desactivar usuario", description = "Bloquea el acceso al sistema (exclusivo ADMIN)")
    public ResponseEntity<?> desactivar(@PathVariable Long id) {
        try {
            authService.cambiarEstado(id, false);
            Map<String, String> res = new HashMap<>();
            res.put("mensaje", "Usuario desactivado exitosamente");
            return ResponseEntity.ok(res);
        } catch (IllegalArgumentException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    @PatchMapping("/{id}/activar")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Activar usuario", description = "Restaura el acceso al sistema (exclusivo ADMIN)")
    public ResponseEntity<?> activar(@PathVariable Long id) {
        try {
            authService.cambiarEstado(id, true);
            Map<String, String> res = new HashMap<>();
            res.put("mensaje", "Usuario activado exitosamente");
            return ResponseEntity.ok(res);
        } catch (IllegalArgumentException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }
}
