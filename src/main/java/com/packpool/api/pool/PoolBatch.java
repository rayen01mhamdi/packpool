package com.packpool.api.pool;

import com.packpool.api.common.persistence.AuditedEntity;
import com.packpool.api.factory.Factory;
import com.packpool.api.production.ProductionSpec;
import com.packpool.api.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;

/**
 * A collective production batch. Lifecycle rules (state machine, locking, concurrency)
 * are implemented in Phase 06; this class only maps the persisted state.
 */
@Entity
@Table(name = "pool_batches")
public class PoolBatch extends AuditedEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "production_spec_id", nullable = false, updatable = false)
    private ProductionSpec productionSpec;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "factory_id", nullable = false, updatable = false)
    private Factory factory;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by_user_id", nullable = false, updatable = false)
    private User createdBy;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private PoolStatus status = PoolStatus.OPEN;

    @Enumerated(EnumType.STRING)
    @Column(name = "factory_approval_status", nullable = false)
    private FactoryApprovalStatus factoryApprovalStatus = FactoryApprovalStatus.PENDING;

    @Column(name = "target_quantity", nullable = false)
    private int targetQuantity;

    @Column(name = "max_quantity", nullable = false)
    private int maxQuantity;

    @Column(name = "current_quantity", nullable = false)
    private int currentQuantity;

    @Column(name = "currency", nullable = false)
    private String currency = "TND";

    @Column(name = "setup_cost", nullable = false)
    private BigDecimal setupCost = BigDecimal.ZERO;

    @Column(name = "deadline", nullable = false)
    private Instant deadline;

    @Column(name = "locked_at")
    private Instant lockedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Version
    @Column(name = "version", nullable = false)
    private long version;

    protected PoolBatch() {
    }

    public PoolBatch(ProductionSpec productionSpec, Factory factory, User createdBy,
                     int targetQuantity, int maxQuantity, Instant deadline) {
        this.productionSpec = productionSpec;
        this.factory = factory;
        this.createdBy = createdBy;
        this.targetQuantity = targetQuantity;
        this.maxQuantity = maxQuantity;
        this.deadline = deadline;
    }

    public ProductionSpec getProductionSpec() { return productionSpec; }
    public Factory getFactory() { return factory; }
    public User getCreatedBy() { return createdBy; }
    public PoolStatus getStatus() { return status; }
    public void setStatus(PoolStatus status) { this.status = status; }
    public FactoryApprovalStatus getFactoryApprovalStatus() { return factoryApprovalStatus; }
    public void setFactoryApprovalStatus(FactoryApprovalStatus s) { this.factoryApprovalStatus = s; }
    public int getTargetQuantity() { return targetQuantity; }
    public int getMaxQuantity() { return maxQuantity; }
    public int getCurrentQuantity() { return currentQuantity; }
    public void setCurrentQuantity(int currentQuantity) { this.currentQuantity = currentQuantity; }
    public String getCurrency() { return currency; }
    public BigDecimal getSetupCost() { return setupCost; }
    public void setSetupCost(BigDecimal setupCost) { this.setupCost = setupCost; }
    public Instant getDeadline() { return deadline; }
    public Instant getLockedAt() { return lockedAt; }
    public void setLockedAt(Instant lockedAt) { this.lockedAt = lockedAt; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
    public long getVersion() { return version; }
}
