/**
 * hardwareNexus.spec.jsx
 * SUITE DE PRUEBAS UNITARIAS E INTEGRACIÓN - HARDWARE NEXUS
 * ============================================================================
 * Cobertura integral sobre:
 * - Servicios de persistencia (storageService.js)
 * - Contextos de estado global (CartContext.jsx, AuthContext.jsx)
 * - Componentes UI reutilizables (ProductCard.jsx, Navbar.jsx)
 * - Vistas y flujos críticos (LoginView, RegisterView, CheckoutView, AdminPortalView)
 * ============================================================================
 */

import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup, waitFor, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";

// Servicios y Helpers
import {
  getProductos,
  createProducto,
  updateProducto,
  deleteProducto,
  getProductoById,
  saveCarrito,
  getCarrito,
  clearCarritoStorage,
  getUsuarios,
  saveUsuario,
  updateUsuario,
  deleteUsuario,
  getSesionActual,
  setSesionActual,
  clearSesionActual,
  getOrdenes,
  saveOrden,
  updateOrden,
  deleteOrden,
  descontarStockDeOrden,
  getCategorias,
  createCategoria,
  deleteCategoria,
  SEED_ADMIN,
  SEED_PRODUCTOS,
  SEED_CATEGORIAS
} from "../services/storageService";
import { authApi, orderApi } from "../services/apiService";

// Contextos
import { AuthProvider, useAuth } from "../context/AuthContext";
import { CartProvider, useCart } from "../context/CartContext";

// Componentes y Vistas
import { ProductCard, formatPrice } from "../components/ProductCard";
import { Navbar } from "../components/Navbar";
import { LoginView } from "../views/LoginView";
import { RegisterView } from "../views/RegisterView";
import { CheckoutView } from "../views/CheckoutView";
import { AdminPortalView } from "../views/AdminPortalView";

describe("Suite Integral de Pruebas - Hardware Nexus (15 Tests)", () => {
  let mockStorage = {};

  beforeEach(() => {
    mockStorage = {};
    const storageMock = {
      getItem: vi.fn((key) => (key in mockStorage ? mockStorage[key] : null)),
      setItem: vi.fn((key, value) => {
        mockStorage[key] = String(value);
      }),
      removeItem: vi.fn((key) => {
        delete mockStorage[key];
      }),
      clear: vi.fn(() => {
        mockStorage = {};
      })
    };

    vi.stubGlobal("localStorage", storageMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.restoreAllMocks();
  });

  // Helper para poblar sesión administrativa en localStorage y mockear validación de perfil
  const seedAdminSession = () => {
    const adminUser = {
      id: "admin-1",
      nombre: "Admin",
      apellidos: "Nexus",
      correo: "admin@hardwarenexus.cl",
      rol: "ADMIN",
      direccion: "Av. Providencia 100",
      region: "Región Metropolitana de Santiago",
      comuna: "Providencia"
    };
    mockStorage["token"] = "fake-jwt-admin-token";
    mockStorage["hardware_nexus_session"] = JSON.stringify(adminUser);

    vi.spyOn(authApi, "getPerfil").mockResolvedValue({
      nombre: adminUser.nombre,
      apellido: adminUser.apellidos,
      email: adminUser.correo,
      rol: adminUser.rol
    });

    return adminUser;
  };

  // ==========================================================================
  // BLOQUE 1: SERVICIO DE PERSISTENCIA (storageService.js)
  // ==========================================================================

  it("Test 1: [storageService] Inicializa catálogo por defecto, categorías, usuarios y órdenes cuando localStorage está vacío", () => {
    expect(localStorage.getItem("nexus_productos")).toBeNull();

    const productos = getProductos();
    const categorias = getCategorias();
    const usuarios = getUsuarios();
    const ordenes = getOrdenes();

    expect(Array.isArray(productos)).toBe(true);
    expect(productos.length).toBeGreaterThanOrEqual(40);
    expect(productos[0].id).toBe(SEED_PRODUCTOS[0].id);

    SEED_CATEGORIAS.forEach((cat) => {
      expect(categorias).toContain(cat);
    });

    expect(usuarios.some((u) => u.correo === SEED_ADMIN.correo)).toBe(true);
    expect(ordenes.length).toBeGreaterThanOrEqual(2);
  });

  it("Test 2: [storageService] Ejecuta operaciones CRUD completas sobre productos, categorías, usuarios, órdenes y sesión", () => {
    // Productos
    const nuevoProd = createProducto({
      id: "PROD-CRUD-01",
      nombre: "Fuente Corsair RM850x",
      categoria: "Fuentes de Poder",
      precio: 129990,
      stock: 8,
      stock_critico: 2
    });
    expect(nuevoProd.id).toBe("PROD-CRUD-01");
    expect(updateProducto("PROD-CRUD-01", { precio: 119990, stock: 12 }).precio).toBe(119990);
    expect(updateProducto("PROD-INEXISTENTE", { precio: 1000 })).toBeNull();
    deleteProducto("PROD-CRUD-01");
    expect(getProductoById("PROD-CRUD-01")).toBeNull();

    // Categorías
    createCategoria("Periféricos Pro");
    expect(getCategorias()).toContain("Periféricos Pro");
    expect(createCategoria("   ")).toBeNull();
    deleteCategoria("Periféricos Pro");
    expect(getCategorias()).not.toContain("Periféricos Pro");

    // Usuarios y sesión
    saveUsuario({ id: "usr-test-1", nombre: "Ana", apellidos: "López", correo: "ana@test.cl", rol: "Cliente" });
    expect(updateUsuario("usr-test-1", { rol: "Administrador" }).rol).toBe("Administrador");
    expect(updateUsuario("usr-no-existe", { rol: "Cliente" })).toBeNull();
    deleteUsuario("usr-test-1");
    expect(getUsuarios().some((u) => u.id === "usr-test-1")).toBe(false);

    setSesionActual({ id: "usr-1", correo: "ana@test.cl" });
    expect(getSesionActual().correo).toBe("ana@test.cl");
    clearSesionActual();
    expect(getSesionActual()).toBeNull();

    // Órdenes
    saveOrden({ codigoOrden: "ORD-CRUD-1", numeroBoleta: 999001, total: 50000, items: [] });
    const actualizada = updateOrden("ORD-CRUD-1", { estado: "Enviado" });
    expect(actualizada.estado).toBe("Enviado");
    expect(updateOrden("ORD-NO-EXISTE", { estado: "Cancelado" })).toBeNull();
    deleteOrden("ORD-CRUD-1");
    expect(getOrdenes().some((o) => o.codigoOrden === "ORD-CRUD-1")).toBe(false);
  });

  it("Test 3: [storageService] Descuenta stock de órdenes correctamente sin permitir valores negativos", () => {
    createProducto({ id: "PROD-STOCK-OK", nombre: "RAM 16GB", precio: 45000, stock: 10, categoria: "Memorias RAM" });
    createProducto({ id: "PROD-STOCK-LOW", nombre: "SSD 1TB", precio: 60000, stock: 2, categoria: "Almacenamiento SSD" });

    descontarStockDeOrden([
      { id: "PROD-STOCK-OK", cantidad: 3 },
      { id: "PROD-STOCK-LOW", cantidad: 5 },
      { id: "PROD-INEXISTENTE", cantidad: 2 }
    ]);

    expect(getProductoById("PROD-STOCK-OK").stock).toBe(7);
    expect(getProductoById("PROD-STOCK-LOW").stock).toBe(0);
  });

  // ==========================================================================
  // BLOQUE 2: COMPONENTES UI (ProductCard.jsx y Navbar.jsx)
  // ==========================================================================

  it("Test 4: [ProductCard] Renderiza título, precio oferta/normal, stock bajo, fallback de imagen y dispara onAddToCart", () => {
    const handleAddToCart = vi.fn();
    const productoOferta = {
      id: "PROD-CARD-1",
      nombre: "ASUS Dual RTX 5060 OC",
      precio: 440000,
      precioOferta: 399990,
      enOferta: true,
      stock: 2,
      stock_critico: 3,
      categoria: "Tarjetas Gráficas",
      imagenUrl: "/assets/images/gpu/inexistente.jpg"
    };

    render(
      <MemoryRouter>
        <ProductCard product={productoOferta} onAddToCart={handleAddToCart} />
      </MemoryRouter>
    );

    expect(screen.getByText("ASUS Dual RTX 5060 OC")).toBeDefined();
    expect(screen.getByText("OFERTA")).toBeDefined();
    expect(screen.getByText(formatPrice(399990))).toBeDefined();
    expect(screen.getByText(formatPrice(440000))).toBeDefined();
    expect(screen.getByTestId("stock-status").textContent).toContain("¡Últimas 2 unidades!");

    // Verificar fallback onError de la imagen
    const img = screen.getByAltText("ASUS Dual RTX 5060 OC");
    fireEvent.error(img);
    expect(img.getAttribute("src")).toContain("placehold.co");

    const btnAgregar = screen.getByTestId("btn-add-cart-PROD-CARD-1");
    expect(btnAgregar.disabled).toBe(false);
    fireEvent.click(btnAgregar);
    expect(handleAddToCart).toHaveBeenCalledTimes(1);
    expect(handleAddToCart).toHaveBeenCalledWith(productoOferta);
  });

  it("Test 5: [ProductCard] Muestra estado 'Agotado' y deshabilita el botón cuando stock es 0", () => {
    const handleAddToCart = vi.fn();
    const productoAgotado = {
      id: "PROD-ZERO",
      nombre: "RTX 5090 Founders",
      precio: 1899990,
      stock: 0,
      categoria: "Tarjetas Gráficas",
      imagenUrl: "/assets/images/gpu/test.png"
    };

    render(
      <MemoryRouter>
        <ProductCard product={productoAgotado} onAddToCart={handleAddToCart} />
      </MemoryRouter>
    );

    expect(screen.getByTestId("stock-status").textContent).toContain("Agotado");
    const boton = screen.getByTestId("btn-add-cart-PROD-ZERO");
    expect(boton.disabled).toBe(true);
    expect(boton.textContent).toContain("Sin Stock");

    fireEvent.click(boton);
    expect(handleAddToCart).not.toHaveBeenCalled();
  });

  it("Test 6: [CartContext] Agrega productos, aplica precio oferta, limita al stock disponible, actualiza cantidades y limpia carrito", () => {
    const CartHarness = () => {
      const { cartItems, addToCart, updateQuantity, removeFromCart, clearCart, totalCount, totalPrice, notification } =
        useCart();
      return (
        <div>
          <span data-testid="cart-count">{totalCount}</span>
          <span data-testid="cart-total">{totalPrice}</span>
          <span data-testid="cart-items-len">{cartItems.length}</span>
          {notification && <span data-testid="cart-notif">{notification.message}</span>}
          <button
            data-testid="btn-add-cpu"
            onClick={() =>
              addToCart({ id: "CPU-1", nombre: "Ryzen 5", precio: 110000, precioOferta: 90000, enOferta: true, stock: 3, categoria: "CPU", imagenUrl: "" }, 2)
            }
          >
            Add CPU
          </button>
          <button
            data-testid="btn-add-ram"
            onClick={() =>
              addToCart({ id: "RAM-1", nombre: "RAM 16GB", precio: 50000, enOferta: false, stock: 5, categoria: "RAM", imagenUrl: "" }, 1)
            }
          >
            Add RAM
          </button>
          <button data-testid="btn-qty-over" onClick={() => updateQuantity("CPU-1", 10)}>
            Qty Over
          </button>
          <button data-testid="btn-qty-zero" onClick={() => updateQuantity("CPU-1", 0)}>
            Qty Zero
          </button>
          <button data-testid="btn-remove-ram" onClick={() => removeFromCart("RAM-1")}>
            Remove RAM
          </button>
          <button data-testid="btn-clear" onClick={clearCart}>
            Clear
          </button>
        </div>
      );
    };

    render(
      <CartProvider>
        <CartHarness />
      </CartProvider>
    );

    fireEvent.click(screen.getByTestId("btn-add-cpu"));
    expect(screen.getByTestId("cart-count").textContent).toBe("2");
    expect(screen.getByTestId("cart-total").textContent).toBe("180000");
    expect(screen.getByTestId("cart-notif").textContent).toContain("Ryzen 5");

    // Agregar el mismo producto supera stock (3), debe limitarse a 3
    fireEvent.click(screen.getByTestId("btn-add-cpu"));
    expect(screen.getByTestId("cart-count").textContent).toBe("3");
    expect(screen.getByTestId("cart-total").textContent).toBe("270000");

    // Agregar RAM y actualizar cantidad CPU por encima de stock
    fireEvent.click(screen.getByTestId("btn-add-ram"));
    fireEvent.click(screen.getByTestId("btn-qty-over"));
    expect(screen.getByTestId("cart-count").textContent).toBe("4");
    expect(screen.getByTestId("cart-total").textContent).toBe("320000");

    // Cantidad <= 0 elimina el ítem
    fireEvent.click(screen.getByTestId("btn-qty-zero"));
    expect(screen.getByTestId("cart-items-len").textContent).toBe("1");
    expect(screen.getByTestId("cart-total").textContent).toBe("50000");

    // Limpiar carrito
    fireEvent.click(screen.getByTestId("btn-clear"));
    expect(screen.getByTestId("cart-count").textContent).toBe("0");
    expect(getCarrito()).toEqual([]);
  });

  it("Test 7: [Navbar] Renderiza accesos clave, ejecuta búsqueda y muestra opciones admin según sesión", async () => {
    const onSearchChange = vi.fn();

    // 1. Usuario visitante
    const { unmount } = render(
      <MemoryRouter initialEntries={["/"]}>
        <AuthProvider>
          <CartProvider>
            <Navbar onSearchChange={onSearchChange} />
            <Routes>
              <Route path="/" element={<div data-testid="route-home">Contenido Principal</div>} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText("Home")).toBeDefined();
    expect(screen.getByText("Categorías")).toBeDefined();
    expect(screen.getByText("Ofertas")).toBeDefined();
    expect(screen.getByText("Contacto")).toBeDefined();
    expect(screen.getByText("Iniciar Sesión")).toBeDefined();
    expect(screen.getByText("Crear Cuenta")).toBeDefined();
    expect(screen.getByTestId("navbar-cart-btn").getAttribute("href")).toBe("/carrito");

    // Búsqueda
    const inputBuscar = screen.getByLabelText("Buscar");
    fireEvent.change(inputBuscar, { target: { value: "Ryzen" } });
    fireEvent.submit(inputBuscar.closest("form"));
    expect(onSearchChange).toHaveBeenCalledWith("Ryzen");
    unmount();

    // 2. Usuario Administrador autenticado
    seedAdminSession();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <AuthProvider>
          <CartProvider>
            <Navbar />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Panel Admin")).toBeDefined();
    });
    expect(screen.getByText("Admin")).toBeDefined();

    fireEvent.click(screen.getByText("Cerrar Sesión"));
    await waitFor(() => {
      expect(screen.getByText("Iniciar Sesión")).toBeDefined();
    });
  });

  // ==========================================================================
  // BLOQUE 3: AUTENTICACIÓN, LOGIN Y REGISTRO (AuthContext, LoginView, RegisterView)
  // ==========================================================================

  it("Test 8: [AuthContext] Maneja login, register, roles y limpieza automática ante token expirado", async () => {
    const AuthHarness = () => {
      const { currentUser, isAdmin, isVendedor, isStaff, login, register, logout } = useAuth();
      return (
        <div>
          <span data-testid="auth-user">{currentUser ? currentUser.correo : "anon"}</span>
          <span data-testid="auth-flags">{`${isAdmin}-${isVendedor}-${isStaff}`}</span>
          <button data-testid="btn-do-login" onClick={() => login("vendedor@hardwarenexus.cl", "Pass123!")}>
            Login
          </button>
          <button
            data-testid="btn-do-register"
            onClick={() =>
              register({ nombre: "Lucas", apellidos: "Rojas", correo: "lucas@test.cl", password: "Password123!" })
            }
          >
            Register
          </button>
          <button data-testid="btn-do-logout" onClick={logout}>
            Logout
          </button>
        </div>
      );
    };

    // Simular token guardado pero expirado en getPerfil
    mockStorage["token"] = "expired-token";
    mockStorage["hardware_nexus_session"] = JSON.stringify({ id: 9, correo: "old@test.cl", rol: "CLIENTE" });
    vi.spyOn(authApi, "getPerfil").mockRejectedValueOnce(new Error("Token expirado"));
    vi.spyOn(authApi, "login").mockResolvedValueOnce({
      token: "jwt-vendedor",
      id: 2,
      nombre: "Sofía",
      apellido: "Ventas",
      email: "vendedor@hardwarenexus.cl",
      rol: "VENDEDOR"
    });
    vi.spyOn(authApi, "register").mockResolvedValueOnce({
      token: "jwt-cliente",
      id: 3,
      nombre: "Lucas",
      apellido: "Rojas",
      email: "lucas@test.cl",
      rol: "CLIENTE"
    });

    render(
      <AuthProvider>
        <AuthHarness />
      </AuthProvider>
    );

    // El token expirado debe provocar logout automático
    await waitFor(() => {
      expect(screen.getByTestId("auth-user").textContent).toBe("anon");
    });
    expect(localStorage.getItem("token")).toBeNull();

    // Login como VENDEDOR
    await act(async () => {
      fireEvent.click(screen.getByTestId("btn-do-login"));
    });
    expect(screen.getByTestId("auth-user").textContent).toBe("vendedor@hardwarenexus.cl");
    expect(screen.getByTestId("auth-flags").textContent).toBe("false-true-true");

    // Registro como CLIENTE
    await act(async () => {
      fireEvent.click(screen.getByTestId("btn-do-register"));
    });
    expect(screen.getByTestId("auth-user").textContent).toBe("lucas@test.cl");
    expect(screen.getByTestId("auth-flags").textContent).toBe("false-false-false");

    // Logout
    fireEvent.click(screen.getByTestId("btn-do-logout"));
    expect(screen.getByTestId("auth-user").textContent).toBe("anon");
  });

  it("Test 9: [LoginView] Valida campos vacíos/inválidos, botones demo y maneja credenciales incorrectas y login exitoso", async () => {
    const loginSpy = vi
      .spyOn(authApi, "login")
      .mockRejectedValueOnce(new Error("Credenciales incorrectas"))
      .mockResolvedValueOnce({
        token: "jwt-admin",
        id: 1,
        nombre: "Admin",
        apellido: "Nexus",
        email: "admin@hardwarenexus.cl",
        rol: "ADMIN"
      });

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginView />} />
            <Route path="/admin" element={<div data-testid="admin-dest">Panel Admin Destino</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    // 1. Campos vacíos
    fireEvent.click(screen.getByTestId("login-submit"));
    expect(screen.getByTestId("login-error-alert").textContent).toContain("completa todos los campos requeridos");

    // 2. Formato de correo inválido
    fireEvent.change(screen.getByTestId("login-email"), { target: { value: "correo-invalido" } });
    fireEvent.change(screen.getByTestId("login-password"), { target: { value: "123456" } });
    fireEvent.click(screen.getByTestId("login-submit"));
    expect(screen.getByTestId("login-error-alert").textContent).toContain("correo electrónico válido");

    // 3. Credenciales incorrectas contra backend
    fireEvent.change(screen.getByTestId("login-email"), { target: { value: "cliente@hardwarenexus.cl" } });
    fireEvent.change(screen.getByTestId("login-password"), { target: { value: "wrongpass" } });
    await act(async () => {
      fireEvent.click(screen.getByTestId("login-submit"));
    });
    expect(screen.getByTestId("login-error-alert").textContent).toContain("Credenciales incorrectas");

    // 4. Botón demo Admin y login exitoso con redirección a /admin
    fireEvent.click(screen.getByTestId("btn-demo-admin"));
    expect(screen.getByTestId("login-email").value).toBe("admin@hardwarenexus.cl");
    await act(async () => {
      fireEvent.click(screen.getByTestId("login-submit"));
    });

    expect(loginSpy).toHaveBeenCalledTimes(2);
    await waitFor(() => {
      expect(screen.getByTestId("admin-dest")).toBeDefined();
    });
  });

  it("Test 10: [RegisterView] Valida campos vacíos, email inválido, contraseña corta, confirmación y registra usuario", async () => {
    const registerSpy = vi.spyOn(authApi, "register").mockResolvedValueOnce({
      token: "jwt-reg",
      id: 10,
      nombre: "Nicolás",
      apellido: "González",
      email: "nico@hardwarenexus.cl",
      rol: "CLIENTE"
    });

    render(
      <MemoryRouter initialEntries={["/registro"]}>
        <AuthProvider>
          <Routes>
            <Route path="/registro" element={<RegisterView />} />
            <Route path="/perfil" element={<div data-testid="perfil-dest">Mi Perfil</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    // 1. Campos vacíos
    fireEvent.click(screen.getByTestId("register-submit"));
    expect(screen.getByTestId("register-error-alert").textContent).toContain("completa todos los campos");

    // 2. Completar campos con email inválido
    fireEvent.change(screen.getByTestId("register-run"), { target: { value: "19876543-2" } });
    fireEvent.change(screen.getByTestId("register-nombre"), { target: { value: "Nicolás" } });
    fireEvent.change(screen.getByTestId("register-apellidos"), { target: { value: "González" } });
    fireEvent.change(screen.getByTestId("register-email"), { target: { value: "invalido" } });
    fireEvent.change(screen.getByTestId("register-password"), { target: { value: "123" } });
    fireEvent.change(screen.getByTestId("register-confirm-password"), { target: { value: "123" } });
    fireEvent.change(screen.getByTestId("register-direccion"), { target: { value: "Av. Los Leones 123" } });
    fireEvent.click(screen.getByTestId("register-submit"));
    expect(screen.getByTestId("register-error-alert").textContent).toContain("formato válido");

    // 3. Contraseña corta (< 6 caracteres)
    fireEvent.change(screen.getByTestId("register-email"), { target: { value: "nico@hardwarenexus.cl" } });
    fireEvent.click(screen.getByTestId("register-submit"));
    expect(screen.getByTestId("register-error-alert").textContent).toContain("al menos 6 caracteres");

    // 4. Contraseñas no coinciden
    fireEvent.change(screen.getByTestId("register-password"), { target: { value: "Secret123" } });
    fireEvent.change(screen.getByTestId("register-confirm-password"), { target: { value: "Diferente123" } });
    fireEvent.click(screen.getByTestId("register-submit"));
    expect(screen.getByTestId("register-error-alert").textContent).toContain("no coinciden");

    // 5. Registro exitoso
    fireEvent.change(screen.getByTestId("register-confirm-password"), { target: { value: "Secret123" } });
    await act(async () => {
      fireEvent.click(screen.getByTestId("register-submit"));
    });

    expect(registerSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("register-success-alert").textContent).toContain("Cuenta creada exitosamente");
  });

  // ==========================================================================
  // BLOQUE 4: FLUJO DE CHECKOUT Y PAGOS (CheckoutView.jsx)
  // ==========================================================================

  it("Test 11: [CheckoutView] Muestra alerta con carrito vacío, autorrellena usuario autenticado y valida campos obligatorios", async () => {
    // 1. Carrito vacío
    const { unmount } = render(
      <MemoryRouter initialEntries={["/checkout"]}>
        <AuthProvider>
          <CartProvider>
            <CheckoutView />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByTestId("checkout-empty-cart")).toBeDefined();
    unmount();

    // 2. Carrito con producto + usuario autenticado
    saveCarrito([{ id: "PROD-001", nombre: "Ryzen 5 5500", precio: 110000, cantidad: 2, imagenUrl: "/assets/images/cpu/test.jpg" }]);
    const adminUser = seedAdminSession();

    render(
      <MemoryRouter initialEntries={["/checkout"]}>
        <AuthProvider>
          <CartProvider>
            <CheckoutView />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    // Esperar a que AuthContext complete getPerfil() y CheckoutView autorrellene los datos
    await waitFor(() => {
      expect(authApi.getPerfil).toHaveBeenCalled();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByTestId("checkout-nombre").value).toBe(adminUser.nombre);
    expect(screen.getByTestId("checkout-comuna").value).toBe("Providencia");
    expect(screen.getByTestId("checkout-total-badge").textContent).toContain(formatPrice(220000));

    // Cambio de región actualiza comunas
    fireEvent.change(screen.getByTestId("checkout-region"), { target: { value: "Región de Valparaíso" } });
    expect(screen.getByTestId("checkout-comuna").value).toBe("Valparaíso");

    // Validación de campo obligatorio vacío
    fireEvent.change(screen.getByTestId("checkout-calle"), { target: { value: "" } });
    fireEvent.click(screen.getByTestId("btn-pagar-ahora"));
    expect(screen.getByTestId("checkout-error-alert").textContent).toContain("completa todos los campos obligatorios");

    // Validación de correo inválido
    fireEvent.change(screen.getByTestId("checkout-calle"), { target: { value: "Av. España 500" } });
    fireEvent.change(screen.getByTestId("checkout-correo"), { target: { value: "correo-malo" } });
    fireEvent.click(screen.getByTestId("btn-pagar-ahora"));
    expect(screen.getByTestId("checkout-error-alert").textContent).toContain("correo electrónico de contacto válido");
  });

  it("Test 12: [CheckoutView] Procesa pago exitoso (crea orden, descuenta stock, vacía carrito) y simula fallo bancario", async () => {
    vi.spyOn(orderApi, "crearPedido").mockRejectedValue(new Error("Offline fallback"));

    createProducto({ id: "PROD-CHK-1", nombre: "RTX 5060", precio: 400000, stock: 5, categoria: "GPUs" });
    saveCarrito([{ id: "PROD-CHK-1", nombre: "RTX 5060", precio: 400000, cantidad: 2, imagenUrl: "/assets/images/gpu/test.jpg" }]);

    // 1. Pago exitoso
    const { unmount } = render(
      <MemoryRouter initialEntries={["/checkout"]}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/checkout" element={<CheckoutView />} />
              <Route path="/pago-exitoso" element={<div data-testid="pago-exitoso-page">Éxito</div>} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("checkout-nombre"), { target: { value: "Pedro" } });
    fireEvent.change(screen.getByTestId("checkout-apellidos"), { target: { value: "Pérez" } });
    fireEvent.change(screen.getByTestId("checkout-correo"), { target: { value: "pedro@test.cl" } });
    fireEvent.change(screen.getByTestId("checkout-calle"), { target: { value: "Alameda 101" } });

    vi.useFakeTimers();
    fireEvent.click(screen.getByTestId("btn-pagar-ahora"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(900);
    });
    vi.useRealTimers();

    await waitFor(() => {
      expect(screen.getByTestId("pago-exitoso-page")).toBeDefined();
    });
    expect(getProductoById("PROD-CHK-1").stock).toBe(3);
    expect(getCarrito()).toEqual([]);
    expect(getOrdenes().some((o) => o.cliente?.correo === "pedro@test.cl")).toBe(true);
    unmount();

    // 2. Simulación de fallo bancario preserva el carrito
    saveCarrito([{ id: "PROD-CHK-1", nombre: "RTX 5060", precio: 400000, cantidad: 1, imagenUrl: "/assets/images/gpu/test.jpg" }]);
    render(
      <MemoryRouter initialEntries={["/checkout"]}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/checkout" element={<CheckoutView />} />
              <Route path="/pago-fallido" element={<div data-testid="pago-fallido-page">Fallido</div>} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId("checkout-nombre"), { target: { value: "Pedro" } });
    fireEvent.change(screen.getByTestId("checkout-apellidos"), { target: { value: "Pérez" } });
    fireEvent.change(screen.getByTestId("checkout-correo"), { target: { value: "pedro@test.cl" } });
    fireEvent.change(screen.getByTestId("checkout-calle"), { target: { value: "Alameda 101" } });
    fireEvent.click(screen.getByTestId("toggle-simular-fallo"));

    vi.useFakeTimers();
    fireEvent.click(screen.getByTestId("btn-pagar-ahora"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(900);
    });
    vi.useRealTimers();

    await waitFor(() => {
      expect(screen.getByTestId("pago-fallido-page")).toBeDefined();
    });
    expect(getCarrito().length).toBe(1);
  });

  // ==========================================================================
  // BLOQUE 5: PORTAL ADMINISTRATIVO (AdminPortalView.jsx)
  // ==========================================================================

  it("Test 13: [AdminPortalView] Protege acceso a no-staff y renderiza Dashboard KPIs con reposición rápida de stock crítico", async () => {
    // 1. Acceso restringido sin sesión
    const { unmount } = render(
      <MemoryRouter>
        <AuthProvider>
          <AdminPortalView />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByTestId("admin-access-denied")).toBeDefined();
    unmount();

    // 2. Dashboard con sesión ADMIN y producto en stock crítico
    seedAdminSession();
    createProducto({
      id: "PROD-CRITICO-1",
      nombre: "Fuente Crítica 750W",
      categoria: "Fuentes de Poder",
      precio: 89990,
      stock: 1,
      stock_critico: 3
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <AdminPortalView />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId("admin-dashboard-content")).toBeDefined();
    });

    expect(screen.getByText("Ventas Totales")).toBeDefined();
    expect(screen.getByText("Catálogo Activo")).toBeDefined();
    expect(screen.getByText("Stock Crítico")).toBeDefined();
    expect(screen.getByText("Fuente Crítica 750W")).toBeDefined();

    // Reposición rápida +5
    fireEvent.click(screen.getByTitle("Añadir +5 unidades"));
    expect(getProductoById("PROD-CRITICO-1").stock).toBe(6);
  });

  it("Test 14: [AdminPortalView] Permite crear, editar, buscar y eliminar productos y categorías desde el panel", async () => {
    seedAdminSession();
    vi.spyOn(window, "confirm").mockReturnValue(true);

    render(
      <MemoryRouter>
        <AuthProvider>
          <AdminPortalView />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId("tab-productos")).toBeDefined();
    });

    // Ir a pestaña Productos y crear nuevo producto
    fireEvent.click(screen.getByTestId("tab-productos"));
    fireEvent.click(screen.getByTestId("btn-create-product"));
    expect(screen.getByTestId("modal-product")).toBeDefined();

    fireEvent.change(screen.getByTestId("input-prod-nombre"), { target: { value: "SSD NVMe Test 2TB" } });
    fireEvent.change(screen.getByTestId("input-prod-precio"), { target: { value: "149990" } });
    fireEvent.change(screen.getByTestId("input-prod-stock"), { target: { value: "12" } });
    fireEvent.click(screen.getByTestId("btn-save-product"));

    const creado = getProductos().find((p) => p.nombre === "SSD NVMe Test 2TB");
    expect(creado).toBeDefined();

    // Filtrar por búsqueda y editar
    fireEvent.change(screen.getByTestId("input-search-products"), { target: { value: "SSD NVMe Test 2TB" } });
    fireEvent.click(screen.getByTestId(`btn-edit-prod-${creado.id}`));
    fireEvent.change(screen.getByTestId("input-prod-precio"), { target: { value: "139990" } });
    fireEvent.click(screen.getByTestId("btn-save-product"));
    expect(getProductoById(creado.id).precio).toBe(139990);

    // Eliminar producto
    fireEvent.click(screen.getByTestId(`btn-delete-prod-${creado.id}`));
    expect(getProductoById(creado.id)).toBeNull();

    // Ir a pestaña Categorías, crear y eliminar categoría
    fireEvent.click(screen.getByTestId("tab-categorias"));
    fireEvent.change(screen.getByTestId("input-new-category"), { target: { value: "Monitores Gaming" } });
    fireEvent.click(screen.getByTestId("btn-add-category"));
    expect(getCategorias()).toContain("Monitores Gaming");

    const deleteButtons = screen.getAllByTitle("Eliminar categoría");
    fireEvent.click(deleteButtons[deleteButtons.length - 1]);
    expect(getCategorias()).not.toContain("Monitores Gaming");
  });

  it("Test 15: [AdminPortalView] Gestiona estado/detalle de órdenes y creación/cambio de rol de usuarios", async () => {
    seedAdminSession();
    vi.spyOn(window, "confirm").mockReturnValue(true);

    render(
      <MemoryRouter>
        <AuthProvider>
          <AdminPortalView />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId("tab-ordenes")).toBeDefined();
    });

    // Pestaña Órdenes
    fireEvent.click(screen.getByTestId("tab-ordenes"));
    fireEvent.change(screen.getByTestId("select-status-ORD-94821"), { target: { value: "Entregado" } });
    expect(getOrdenes().find((o) => o.codigoOrden === "ORD-94821").estado).toBe("Entregado");

    fireEvent.click(screen.getByTestId("btn-view-order-ORD-94821"));
    expect(screen.getByTestId("modal-order-detail")).toBeDefined();
    fireEvent.click(screen.getByText("Cerrar"));

    // Pestaña Usuarios
    fireEvent.click(screen.getByTestId("tab-usuarios"));
    fireEvent.click(screen.getByTestId("btn-create-user"));
    expect(screen.getByTestId("modal-user")).toBeDefined();

    fireEvent.change(screen.getByTestId("input-user-nombre"), { target: { value: "Camila" } });
    fireEvent.change(screen.getByTestId("input-user-apellidos"), { target: { value: "Paz" } });
    fireEvent.change(screen.getByTestId("input-user-correo"), { target: { value: "camila@nexus.cl" } });
    fireEvent.change(screen.getByTestId("input-user-run"), { target: { value: "18765432-1" } });
    fireEvent.change(screen.getByTestId("input-user-password"), { target: { value: "Clave123" } });
    fireEvent.click(screen.getByTestId("btn-save-user"));

    const camila = getUsuarios().find((u) => u.correo === "camila@nexus.cl");
    expect(camila).toBeDefined();
    expect(camila.rol).toBe("Cliente");

    fireEvent.click(screen.getByTestId(`btn-toggle-role-${camila.id}`));
    expect(getUsuarios().find((u) => u.id === camila.id).rol).toBe("Administrador");

    fireEvent.click(screen.getByTestId(`btn-delete-user-${camila.id}`));
    expect(getUsuarios().some((u) => u.id === camila.id)).toBe(false);
  });
});
