package com.packpool.api.artwork;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ArtworkVersionRepository extends JpaRepository<ArtworkVersion, UUID> {

    List<ArtworkVersion> findByPoolOrderIdOrderByVersionNumberDesc(UUID poolOrderId);
}
