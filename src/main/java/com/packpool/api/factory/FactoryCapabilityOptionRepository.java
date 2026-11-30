package com.packpool.api.factory;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FactoryCapabilityOptionRepository extends JpaRepository<FactoryCapabilityOption, UUID> {

    List<FactoryCapabilityOption> findByCapabilityId(UUID capabilityId);
}
