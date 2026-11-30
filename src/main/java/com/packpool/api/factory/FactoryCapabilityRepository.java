package com.packpool.api.factory;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import com.packpool.api.production.ProductType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FactoryCapabilityRepository extends JpaRepository<FactoryCapability, UUID> {

    List<FactoryCapability> findByFactoryId(UUID factoryId);

    Optional<FactoryCapability> findByFactoryIdAndProductType(UUID factoryId, ProductType productType);
}
