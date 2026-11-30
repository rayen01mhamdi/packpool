package com.packpool.api.factory;

import com.packpool.api.common.persistence.AuditedEntity;
import com.packpool.api.production.ProductType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "factory_capabilities")
public class FactoryCapability extends AuditedEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "factory_id", nullable = false)
    private Factory factory;

    @Enumerated(EnumType.STRING)
    @Column(name = "product_type", nullable = false)
    private ProductType productType;

    @Column(name = "min_quantity", nullable = false)
    private int minQuantity;

    @Column(name = "max_quantity", nullable = false)
    private int maxQuantity;

    @Column(name = "min_width_mm")
    private BigDecimal minWidthMm;

    @Column(name = "max_width_mm")
    private BigDecimal maxWidthMm;

    @Column(name = "min_height_mm")
    private BigDecimal minHeightMm;

    @Column(name = "max_height_mm")
    private BigDecimal maxHeightMm;

    @Column(name = "notes")
    private String notes;

    protected FactoryCapability() {
    }

    public FactoryCapability(Factory factory, ProductType productType, int minQuantity, int maxQuantity) {
        this.factory = factory;
        this.productType = productType;
        this.minQuantity = minQuantity;
        this.maxQuantity = maxQuantity;
    }

    public Factory getFactory() { return factory; }
    public ProductType getProductType() { return productType; }
    public int getMinQuantity() { return minQuantity; }
    public int getMaxQuantity() { return maxQuantity; }
    public BigDecimal getMinWidthMm() { return minWidthMm; }
    public BigDecimal getMaxWidthMm() { return maxWidthMm; }
    public BigDecimal getMinHeightMm() { return minHeightMm; }
    public BigDecimal getMaxHeightMm() { return maxHeightMm; }
    public String getNotes() { return notes; }

    public void setWidthRangeMm(BigDecimal min, BigDecimal max) {
        this.minWidthMm = min;
        this.maxWidthMm = max;
    }

    public void setHeightRangeMm(BigDecimal min, BigDecimal max) {
        this.minHeightMm = min;
        this.maxHeightMm = max;
    }

    public void setNotes(String notes) { this.notes = notes; }
}
