package com.packpool.api.pool;

import com.packpool.api.common.persistence.AuditedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "pool_pricing_tiers")
public class PoolPricingTier extends AuditedEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pool_id", nullable = false)
    private PoolBatch pool;

    @Column(name = "min_quantity", nullable = false)
    private int minQuantity;

    /** Null means open-ended (for example "10,000+"). */
    @Column(name = "max_quantity")
    private Integer maxQuantity;

    @Column(name = "factory_unit_cost", nullable = false)
    private BigDecimal factoryUnitCost;

    @Column(name = "margin_rate", nullable = false)
    private BigDecimal marginRate = BigDecimal.ZERO;

    protected PoolPricingTier() {
    }

    public PoolPricingTier(PoolBatch pool, int minQuantity, Integer maxQuantity,
                           BigDecimal factoryUnitCost, BigDecimal marginRate) {
        this.pool = pool;
        this.minQuantity = minQuantity;
        this.maxQuantity = maxQuantity;
        this.factoryUnitCost = factoryUnitCost;
        this.marginRate = marginRate;
    }

    public PoolBatch getPool() { return pool; }
    public int getMinQuantity() { return minQuantity; }
    public Integer getMaxQuantity() { return maxQuantity; }
    public BigDecimal getFactoryUnitCost() { return factoryUnitCost; }
    public BigDecimal getMarginRate() { return marginRate; }
}
