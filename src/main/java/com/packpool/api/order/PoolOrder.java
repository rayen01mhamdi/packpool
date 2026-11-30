package com.packpool.api.order;

import com.packpool.api.artwork.ArtworkVersion;
import com.packpool.api.brand.Brand;
import com.packpool.api.common.persistence.AuditedEntity;
import com.packpool.api.pool.PoolBatch;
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

/** One brand's participation in a pool. Business rules arrive in Phase 06. */
@Entity
@Table(name = "pool_orders")
public class PoolOrder extends AuditedEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pool_id", nullable = false, updatable = false)
    private PoolBatch pool;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "brand_id", nullable = false, updatable = false)
    private Brand brand;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "placed_by_user_id", nullable = false, updatable = false)
    private User placedBy;

    @Column(name = "quantity", nullable = false)
    private int quantity;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private OrderStatus status = OrderStatus.PLACED;

    @Enumerated(EnumType.STRING)
    @Column(name = "artwork_validation_status", nullable = false)
    private ArtworkValidationStatus artworkValidationStatus = ArtworkValidationStatus.NOT_SUBMITTED;

    @Column(name = "approved_unit_price")
    private BigDecimal approvedUnitPrice;

    @Column(name = "line_total")
    private BigDecimal lineTotal;

    @Column(name = "currency", nullable = false)
    private String currency = "TND";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "locked_artwork_version_id")
    private ArtworkVersion lockedArtworkVersion;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    @Version
    @Column(name = "version", nullable = false)
    private long version;

    protected PoolOrder() {
    }

    public PoolOrder(PoolBatch pool, Brand brand, User placedBy, int quantity) {
        this.pool = pool;
        this.brand = brand;
        this.placedBy = placedBy;
        this.quantity = quantity;
    }

    public PoolBatch getPool() { return pool; }
    public Brand getBrand() { return brand; }
    public User getPlacedBy() { return placedBy; }
    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }
    public OrderStatus getStatus() { return status; }
    public void setStatus(OrderStatus status) { this.status = status; }
    public ArtworkValidationStatus getArtworkValidationStatus() { return artworkValidationStatus; }
    public void setArtworkValidationStatus(ArtworkValidationStatus s) { this.artworkValidationStatus = s; }
    public BigDecimal getApprovedUnitPrice() { return approvedUnitPrice; }
    public BigDecimal getLineTotal() { return lineTotal; }
    public void setPriceSnapshot(BigDecimal approvedUnitPrice, BigDecimal lineTotal) {
        this.approvedUnitPrice = approvedUnitPrice;
        this.lineTotal = lineTotal;
    }
    public String getCurrency() { return currency; }
    public ArtworkVersion getLockedArtworkVersion() { return lockedArtworkVersion; }
    public void setLockedArtworkVersion(ArtworkVersion v) { this.lockedArtworkVersion = v; }
    public Instant getCancelledAt() { return cancelledAt; }
    public void setCancelledAt(Instant cancelledAt) { this.cancelledAt = cancelledAt; }
    public long getVersion() { return version; }
}
