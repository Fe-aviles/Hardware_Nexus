package cl.duocuc.hardwarenexus.ms_tienda.service;

import cl.duocuc.hardwarenexus.ms_tienda.dto.request.CrearPedidoRequestDTO;
import cl.duocuc.hardwarenexus.ms_tienda.dto.response.BoletaResponseDTO;
import cl.duocuc.hardwarenexus.ms_tienda.model.Boleta;
import cl.duocuc.hardwarenexus.ms_tienda.model.DetalleBoleta;
import cl.duocuc.hardwarenexus.ms_tienda.model.Producto;
import cl.duocuc.hardwarenexus.ms_tienda.repository.BoletaRepository;
import cl.duocuc.hardwarenexus.ms_tienda.repository.ProductoRepository;
import cl.duocuc.hardwarenexus.ms_tienda.security.AuthenticatedUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PedidoService {

    private final BoletaRepository boletaRepository;
    private final ProductoRepository productoRepository;

    @Transactional
    public BoletaResponseDTO crearPedido(AuthenticatedUser usuario, CrearPedidoRequestDTO request) {
        if (usuario == null || usuario.userId() == null) {
            throw new IllegalArgumentException("No se pudo identificar al usuario autenticado para la compra");
        }

        BigDecimal subtotalAcumulado = BigDecimal.ZERO;
        List<DetalleBoleta> detalles = new ArrayList<>();

        for (CrearPedidoRequestDTO.ItemPedidoRequestDTO itemDto : request.getItems()) {
            Producto producto = productoRepository.findById(itemDto.getProductoId())
                    .orElseThrow(() -> new IllegalArgumentException("Producto no encontrado con ID: " + itemDto.getProductoId()));

            if (!Boolean.TRUE.equals(producto.getActivo())) {
                throw new IllegalArgumentException("El producto '" + producto.getNombre() + "' no se encuentra disponible");
            }

            if (producto.getStock() < itemDto.getCantidad()) {
                throw new IllegalArgumentException("Stock insuficiente para '" + producto.getNombre() +
                        "'. Disponible: " + producto.getStock() + ", Solicitado: " + itemDto.getCantidad());
            }

            producto.setStock(producto.getStock() - itemDto.getCantidad());
            productoRepository.save(producto);

            BigDecimal itemSubtotal = producto.getPrecio().multiply(BigDecimal.valueOf(itemDto.getCantidad()));
            subtotalAcumulado = subtotalAcumulado.add(itemSubtotal);

            DetalleBoleta detalle = DetalleBoleta.builder()
                    .producto(producto)
                    .cantidad(itemDto.getCantidad())
                    .precioUnitario(producto.getPrecio())
                    .subtotal(itemSubtotal)
                    .build();

            detalles.add(detalle);
        }

        BigDecimal iva = subtotalAcumulado.multiply(BigDecimal.valueOf(0.19)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = subtotalAcumulado.add(iva).setScale(2, RoundingMode.HALF_UP);

        String fechaStr = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        int randomCode = ThreadLocalRandom.current().nextInt(1000, 9999);
        String numeroBoleta = "BOL-" + fechaStr + "-" + randomCode;

        Boleta boleta = Boleta.builder()
                .numeroBoleta(numeroBoleta)
                .usuarioId(usuario.userId())
                .clienteEmail(usuario.email())
                .clienteNombre(usuario.nombre() != null && !usuario.nombre().isBlank() ? usuario.nombre() : usuario.email())
                .subtotal(subtotalAcumulado.setScale(2, RoundingMode.HALF_UP))
                .iva(iva)
                .total(total)
                .estado("COMPLETADO")
                .build();

        for (DetalleBoleta det : detalles) {
            det.setBoleta(boleta);
        }
        boleta.setDetalles(detalles);

        Boleta guardada = boletaRepository.save(boleta);
        return BoletaResponseDTO.fromEntity(guardada);
    }

    @Transactional(readOnly = true)
    public List<BoletaResponseDTO> listarMisPedidos(Long usuarioId) {
        if (usuarioId == null) {
            return List.of();
        }
        return boletaRepository.findByUsuarioIdOrderByFechaEmisionDesc(usuarioId).stream()
                .map(BoletaResponseDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<BoletaResponseDTO> listarTodasLasBoletas() {
        return boletaRepository.findAllByOrderByFechaEmisionDesc().stream()
                .map(BoletaResponseDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public BoletaResponseDTO obtenerPorId(Long id, Long usuarioId, boolean isAdminOrVendedor) {
        Boleta boleta = boletaRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Boleta no encontrada con ID: " + id));

        if (!isAdminOrVendedor && (usuarioId == null || !boleta.getUsuarioId().equals(usuarioId))) {
            throw new org.springframework.security.access.AccessDeniedException("No tiene permisos para ver esta boleta");
        }

        return BoletaResponseDTO.fromEntity(boleta);
    }
}
