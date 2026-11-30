package com.packpool.api.factory;

import com.packpool.api.common.persistence.AuditedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "factories")
public class Factory extends AuditedEntity {

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "legal_name")
    private String legalName;

    @Column(name = "tax_id")
    private String taxId;

    @Column(name = "contact_email", nullable = false)
    private String contactEmail;

    @Column(name = "contact_phone")
    private String contactPhone;

    @Column(name = "address_line")
    private String addressLine;

    @Column(name = "city")
    private String city;

    @Column(name = "country_code", nullable = false)
    private String countryCode = "TN";

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false)
    private VerificationStatus verificationStatus = VerificationStatus.PENDING;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @Column(name = "supports_multiple_artworks", nullable = false)
    private boolean supportsMultipleArtworks;

    @Column(name = "max_artworks_per_batch")
    private Integer maxArtworksPerBatch;

    @Column(name = "setup_constraints")
    private String setupConstraints;

    protected Factory() {
    }

    public Factory(String name, String contactEmail) {
        this.name = name;
        this.contactEmail = contactEmail;
    }

    public String getName() { return name; }
    public String getLegalName() { return legalName; }
    public void setLegalName(String legalName) { this.legalName = legalName; }
    public String getTaxId() { return taxId; }
    public void setTaxId(String taxId) { this.taxId = taxId; }
    public String getContactEmail() { return contactEmail; }
    public String getContactPhone() { return contactPhone; }
    public void setContactPhone(String contactPhone) { this.contactPhone = contactPhone; }
    public String getAddressLine() { return addressLine; }
    public void setAddressLine(String addressLine) { this.addressLine = addressLine; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getCountryCode() { return countryCode; }
    public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
    public VerificationStatus getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(VerificationStatus verificationStatus) { this.verificationStatus = verificationStatus; }
    public Instant getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(Instant verifiedAt) { this.verifiedAt = verifiedAt; }
    public boolean isSupportsMultipleArtworks() { return supportsMultipleArtworks; }
    public void setSupportsMultipleArtworks(boolean supportsMultipleArtworks) { this.supportsMultipleArtworks = supportsMultipleArtworks; }
    public Integer getMaxArtworksPerBatch() { return maxArtworksPerBatch; }
    public void setMaxArtworksPerBatch(Integer maxArtworksPerBatch) { this.maxArtworksPerBatch = maxArtworksPerBatch; }
    public String getSetupConstraints() { return setupConstraints; }
    public void setSetupConstraints(String setupConstraints) { this.setupConstraints = setupConstraints; }
}
