package com.packpool.api.order;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PoolOrderRepository extends JpaRepository<PoolOrder, UUID> {

    List<PoolOrder> findByPoolId(UUID poolId);

    List<PoolOrder> findByBrandId(UUID brandId);
}
