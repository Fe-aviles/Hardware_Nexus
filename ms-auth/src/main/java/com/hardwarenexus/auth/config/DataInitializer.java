package com.hardwarenexus.auth.config;

import com.hardwarenexus.auth.model.Rol;
import com.hardwarenexus.auth.model.Usuario;
import com.hardwarenexus.auth.repository.RolRepository;
import com.hardwarenexus.auth.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializer {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    @Bean
    CommandLineRunner initData(RolRepository rolRepository,
                              UsuarioRepository usuarioRepository,
                              PasswordEncoder passwordEncoder) {
        return args -> {
            log.info("Inicializando datos base en hardware_nexus_auth_db...");

            // 1. Roles
            Rol rolAdmin = rolRepository.findByNombre("ADMIN")
                    .orElseGet(() -> rolRepository.save(new Rol("ADMIN")));
            Rol rolVendedor = rolRepository.findByNombre("VENDEDOR")
                    .orElseGet(() -> rolRepository.save(new Rol("VENDEDOR")));
            Rol rolCliente = rolRepository.findByNombre("CLIENTE")
                    .orElseGet(() -> rolRepository.save(new Rol("CLIENTE")));

            log.info("Roles verificados: ADMIN, VENDEDOR, CLIENTE");

            // 2. Usuario Administrador
            if (!usuarioRepository.existsByEmail("admin@hardwarenexus.cl")) {
                Usuario admin = new Usuario();
                admin.setNombre("Administrador");
                admin.setApellido("Sistema");
                admin.setEmail("admin@hardwarenexus.cl");
                admin.setPassword(passwordEncoder.encode("Admin1234!"));
                admin.setTelefono("+56911112222");
                admin.setDireccion("Casa Matriz Central 100");
                admin.setRol(rolAdmin);
                admin.setActivo(true);
                usuarioRepository.save(admin);
                log.info("Usuario Administrador creado: admin@hardwarenexus.cl / Admin1234!");
            }

            // 3. Usuario Vendedor
            if (!usuarioRepository.existsByEmail("vendedor@hardwarenexus.cl")) {
                Usuario vendedor = new Usuario();
                vendedor.setNombre("Vendedor");
                vendedor.setApellido("Tienda");
                vendedor.setEmail("vendedor@hardwarenexus.cl");
                vendedor.setPassword(passwordEncoder.encode("Vendedor1234!"));
                vendedor.setTelefono("+56933334444");
                vendedor.setDireccion("Sucursal Hardware Nexus 200");
                vendedor.setRol(rolVendedor);
                vendedor.setActivo(true);
                usuarioRepository.save(vendedor);
                log.info("Usuario Vendedor creado: vendedor@hardwarenexus.cl / Vendedor1234!");
            }

            // 4. Usuario Cliente
            if (!usuarioRepository.existsByEmail("cliente@hardwarenexus.cl")) {
                Usuario cliente = new Usuario();
                cliente.setNombre("Cliente");
                cliente.setApellido("Frecuente");
                cliente.setEmail("cliente@hardwarenexus.cl");
                cliente.setPassword(passwordEncoder.encode("Cliente1234!"));
                cliente.setTelefono("+56955556666");
                cliente.setDireccion("Avenida Siempre Viva 742");
                cliente.setRol(rolCliente);
                cliente.setActivo(true);
                usuarioRepository.save(cliente);
                log.info("Usuario Cliente creado: cliente@hardwarenexus.cl / Cliente1234!");
            }

            log.info("Inicialización de datos completada exitosamente.");
        };
    }
}
