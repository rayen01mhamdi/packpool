package com.packpool.api.production;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductionSpecRepository extends JpaRepository<ProductionSpec, UUID> {

    Optional<ProductionSpec> findBySpecHash(String specHash);
}
