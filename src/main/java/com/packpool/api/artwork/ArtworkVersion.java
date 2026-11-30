package com.packpool.api.artwork;

import com.packpool.api.common.persistence.AuditedEntity;
import com.packpool.api.order.PoolOrder;
import com.packpool.api.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** One uploaded version of a brand's artwork for a single order. Validation logic arrives in Phase 07. */
@Entity
@Table(name = "artwork_versions")
public class ArtworkVersion extends AuditedEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pool_order_id", nullable = false, updatable = false)
    private PoolOrder poolOrder;

    @Column(name = "version_number", nullable = false, updatable = false)
    private int versionNumber;

    @Column(name = "original_filename", nullable = false, updatable = false)
    private String originalFilename;

    @Column(name = "storage_key", nullable = false, updatable = false)
    private String storageKey;

    @Column(name = "content_type", nullable = false, updatable = false)
    private String contentType;

    @Column(name = "size_bytes", nullable = false, updatable = false)
    private long sizeBytes;

    @Column(name = "sha256", nullable = false, updatable = false)
    private String sha256;

    @Column(name = "width_px")
    private Integer widthPx;

    @Column(name = "height_px")
    private Integer heightPx;

    @Column(name = "dpi")
    private Integer dpi;

    @Column(name = "color_profile")
    private String colorProfile;

    @Enumerated(EnumType.STRING)
    @Column(name = "validation_status", nullable = false)
    private ArtworkCheckStatus validationStatus = ArtworkCheckStatus.PENDING;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "validation_report", columnDefinition = "jsonb")
    private Map<String, Object> validationReport;

    @Enumerated(EnumType.STRING)
    @Column(name = "factory_review_status", nullable = false)
    private ArtworkReviewStatus factoryReviewStatus = ArtworkReviewStatus.PENDING;

    @Column(name = "factory_review_note")
    private String factoryReviewNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by_user_id")
    private User reviewedBy;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "uploaded_by_user_id", nullable = false, updatable = false)
    private User uploadedBy;

    protected ArtworkVersion() {
    }

    public ArtworkVersion(PoolOrder poolOrder, int versionNumber, String originalFilename, String storageKey,
                          String contentType, long sizeBytes, String sha256, User uploadedBy) {
        this.poolOrder = poolOrder;
        this.versionNumber = versionNumber;
        this.originalFilename = originalFilename;
        this.storageKey = storageKey;
        this.contentType = contentType;
        this.sizeBytes = sizeBytes;
        this.sha256 = sha256;
        this.uploadedBy = uploadedBy;
    }

    public PoolOrder getPoolOrder() { return poolOrder; }
    public int getVersionNumber() { return versionNumber; }
    public String getOriginalFilename() { return originalFilename; }
    public String getStorageKey() { return storageKey; }
    public String getContentType() { return contentType; }
    public long getSizeBytes() { return sizeBytes; }
    public String getSha256() { return sha256; }
    public Integer getWidthPx() { return widthPx; }
    public Integer getHeightPx() { return heightPx; }
    public Integer getDpi() { return dpi; }
    public String getColorProfile() { return colorProfile; }
    public ArtworkCheckStatus getValidationStatus() { return validationStatus; }
    public void setValidationStatus(ArtworkCheckStatus s) { this.validationStatus = s; }
    public Map<String, Object> getValidationReport() { return validationReport; }
    public void setValidationReport(Map<String, Object> r) { this.validationReport = r; }
    public ArtworkReviewStatus getFactoryReviewStatus() { return factoryReviewStatus; }
    public void setFactoryReviewStatus(ArtworkReviewStatus s) { this.factoryReviewStatus = s; }
    public String getFactoryReviewNote() { return factoryReviewNote; }
    public void setFactoryReviewNote(String n) { this.factoryReviewNote = n; }
    public User getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(User reviewedBy) { this.reviewedBy = reviewedBy; }
    public Instant getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(Instant reviewedAt) { this.reviewedAt = reviewedAt; }
    public User getUploadedBy() { return uploadedBy; }

    public void setImageMetadata(Integer widthPx, Integer heightPx, Integer dpi, String colorProfile) {
        this.widthPx = widthPx;
        this.heightPx = heightPx;
        this.dpi = dpi;
        this.colorProfile = colorProfile;
    }
}
