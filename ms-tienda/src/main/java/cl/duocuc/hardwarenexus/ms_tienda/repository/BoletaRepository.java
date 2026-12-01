package cl.duocuc.hardwarenexus.ms_tienda.repository;

import cl.duocuc.hardwarenexus.ms_tienda.model.Boleta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BoletaRepository extends JpaRepository<Boleta, Long> {
    List<Boleta> findByUsuarioIdOrderByFechaEmisionDesc(Long usuarioId);
    List<Boleta> findAllByOrderByFechaEmisionDesc();
    Optional<Boleta> findByNumeroBoleta(String numeroBoleta);
}
