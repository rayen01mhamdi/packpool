package com.packpool.api.pool;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PoolPricingTierRepository extends JpaRepository<PoolPricingTier, UUID> {

    List<PoolPricingTier> findByPoolIdOrderByMinQuantityAsc(UUID poolId);
}
