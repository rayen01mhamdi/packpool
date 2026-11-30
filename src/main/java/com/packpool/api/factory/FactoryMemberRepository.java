package com.packpool.api.factory;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FactoryMemberRepository extends JpaRepository<FactoryMember, UUID> {

    List<FactoryMember> findByUserId(UUID userId);

    boolean existsByFactoryIdAndUserId(UUID factoryId, UUID userId);
}
