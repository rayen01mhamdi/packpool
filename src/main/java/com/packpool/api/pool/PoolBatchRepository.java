package com.packpool.api.pool;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PoolBatchRepository extends JpaRepository<PoolBatch, UUID> {

    List<PoolBatch> findByStatus(PoolStatus status);
}
