package com.packpool.api.factory;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FactoryRepository extends JpaRepository<Factory, UUID> {

    java.util.List<Factory> findByVerificationStatus(VerificationStatus verificationStatus);
}
