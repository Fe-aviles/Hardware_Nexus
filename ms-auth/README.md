# 🔐 MS-Auth — Hardware Nexus EV3

Microservicio de **Autenticación, JWT, Gestión de Usuarios y Roles (RBAC)** de la plataforma Hardware Nexus.

## 📌 Datos Técnicos
* **Puerto:** `8081`
* **Base de Datos:** MySQL `hardware_nexus_auth_db`
* **Servidor de Descubrimiento:** Eureka (`http://localhost:8761`)
* **Swagger UI:** `http://localhost:8081/swagger-ui/index.html`
* **Docs OpenAPI:** `http://localhost:8081/v1/auth-docs`

## 👥 Roles del Sistema
1. **`ADMIN`:** Acceso total (CRUD de usuarios, roles, métricas).
2. **`VENDEDOR`:** Visualización de usuarios y lectura.
3. **`CLIENTE`:** Perfil cliente por defecto para compras.

## 🚀 Endpoints Principales (`/v1/...`)
* `POST /v1/auth/registro`: Registro de nuevos usuarios.
* `POST /v1/auth/login`: Autenticación y retorno de token JWT.
* `GET /v1/usuarios`: Listar usuarios (ADMIN, VENDEDOR).
* `GET /v1/usuarios/{id}`: Obtener usuario específico.
* `PUT /v1/usuarios/{id}`: Modificar usuario (ADMIN).
* `PATCH /v1/usuarios/{id}/desactivar`: Desactivar cuenta (ADMIN).
* `PATCH /v1/usuarios/{id}/activar`: Activar cuenta (ADMIN).

## 💻 Ejecución

```bash
./mvnw clean spring-boot:run
```

O en Windows:
```cmd
mvnw.cmd clean spring-boot:run
```
