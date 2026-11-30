package com.packpool.api.brand;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BrandMemberRepository extends JpaRepository<BrandMember, UUID> {

    List<BrandMember> findByUserId(UUID userId);

    List<BrandMember> findByBrandId(UUID brandId);

    boolean existsByBrandIdAndUserId(UUID brandId, UUID userId);
}
