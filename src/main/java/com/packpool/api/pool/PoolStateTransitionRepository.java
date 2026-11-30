package com.packpool.api.pool;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PoolStateTransitionRepository extends JpaRepository<PoolStateTransition, UUID> {

    List<PoolStateTransition> findByPoolIdOrderByCreatedAtAsc(UUID poolId);
}
