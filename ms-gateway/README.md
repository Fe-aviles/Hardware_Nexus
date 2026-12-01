# 🚪 MS-Gateway — Hardware Nexus EV3

API Gateway Centralizado y Enrutador Reactivo implementado con **Spring Cloud Gateway**.

## 📌 Funcionalidades Principales
* **Puerto:** `8080` (punto de entrada único para el frontend React en `http://localhost:5173`).
* **Descubrimiento y Balanceo:** Registro en `eureka-server` (`:8761`) y enrutamiento con balanceo dinámico `lb://ms-auth` y `lb://ms-tienda`.
* **CORS Centralizado:** Permite peticiones seguras (`credentials: true`, headers de autorización y métodos REST completos) desde `http://localhost:5173`.
* **Mapeo de Rutas:**
  * `/v1/auth/**` -> `ms-auth`
  * `/v1/usuarios/**` -> `ms-auth`
  * `/v1/productos/**` -> `ms-tienda`
  * `/v1/pedidos/**` -> `ms-tienda`

## 🚀 Ejecución

```bash
./mvnw clean spring-boot:run
```

O en Windows:
```cmd
mvnw.cmd clean spring-boot:run
```
