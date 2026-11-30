package com.packpool.api.production;

import com.packpool.api.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Immutable production specification. Normalization and hashing logic arrives in Phase 04;
 * for now the hash is supplied by the caller.
 */
@Entity
@Immutable
@Table(name = "production_specs")
public class ProductionSpec extends BaseEntity {

    @Enumerated(EnumType.STRING)
    @Column(name = "product_type", nullable = false, updatable = false)
    private ProductType productType;

    @Column(name = "material", nullable = false, updatable = false)
    private String material;

    @Column(name = "width_mm", nullable = false, updatable = false)
    private BigDecimal widthMm;

    @Column(name = "height_mm", nullable = false, updatable = false)
    private BigDecimal heightMm;

    @Column(name = "depth_mm", updatable = false)
    private BigDecimal depthMm;

    @Column(name = "thickness_mm", updatable = false)
    private BigDecimal thicknessMm;

    @Column(name = "printing_technology", nullable = false, updatable = false)
    private String printingTechnology;

    @Column(name = "finish", nullable = false, updatable = false)
    private String finish;

    @Column(name = "adhesive_type", updatable = false)
    private String adhesiveType;

    @Column(name = "cutting_type", updatable = false)
    private String cuttingType;

    @Column(name = "color_requirements", updatable = false)
    private String colorRequirements;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "attributes", nullable = false, updatable = false, columnDefinition = "jsonb")
    private Map<String, Object> attributes = new HashMap<>();

    @Column(name = "spec_hash", nullable = false, updatable = false)
    private String specHash;

    protected ProductionSpec() {
    }

    public ProductionSpec(ProductType productType, String material, BigDecimal widthMm, BigDecimal heightMm,
                          BigDecimal depthMm, BigDecimal thicknessMm, String printingTechnology, String finish,
                          String adhesiveType, String cuttingType, String colorRequirements,
                          Map<String, Object> attributes, String specHash) {
        this.productType = productType;
        this.material = material;
        this.widthMm = widthMm;
        this.heightMm = heightMm;
        this.depthMm = depthMm;
        this.thicknessMm = thicknessMm;
        this.printingTechnology = printingTechnology;
        this.finish = finish;
        this.adhesiveType = adhesiveType;
        this.cuttingType = cuttingType;
        this.colorRequirements = colorRequirements;
        this.attributes = attributes == null ? new HashMap<>() : new HashMap<>(attributes);
        this.specHash = specHash;
    }

    public ProductType getProductType() { return productType; }
    public String getMaterial() { return material; }
    public BigDecimal getWidthMm() { return widthMm; }
    public BigDecimal getHeightMm() { return heightMm; }
    public BigDecimal getDepthMm() { return depthMm; }
    public BigDecimal getThicknessMm() { return thicknessMm; }
    public String getPrintingTechnology() { return printingTechnology; }
    public String getFinish() { return finish; }
    public String getAdhesiveType() { return adhesiveType; }
    public String getCuttingType() { return cuttingType; }
    public String getColorRequirements() { return colorRequirements; }
    public Map<String, Object> getAttributes() { return attributes; }
    public String getSpecHash() { return specHash; }
}
