package com.packpool.api.auth;

import com.packpool.api.brand.BrandRole;
import com.packpool.api.brand.BrandStatus;
import com.packpool.api.factory.CapabilityOptionType;
import com.packpool.api.factory.VerificationStatus;
import com.packpool.api.pool.PoolStatus;
import com.packpool.api.production.ProductType;
import java.math.BigDecimal;
import java.util.List;

public final class MarketplaceInputs {

    private MarketplaceInputs() {
    }

    public record BrandInput(String name, String legalName, String taxId, String contactEmail,
                             String contactPhone, String addressLine, String city, String countryCode) {
    }

    public record BrandMemberInput(String brandId, String email, BrandRole role) {
    }

    public record FactoryInput(String name, String legalName, String taxId, String contactEmail,
                               String contactPhone, String addressLine, String city,
                               String countryCode, String setupConstraints) {
    }

    public record CapabilityOptionInput(CapabilityOptionType optionType, String optionValue) {
    }

    public record CapabilityInput(String factoryId, ProductType productType, int minQuantity,
                                  int maxQuantity, BigDecimal minWidthMm, BigDecimal maxWidthMm,
                                  BigDecimal minHeightMm, BigDecimal maxHeightMm, String notes,
                                  List<CapabilityOptionInput> options) {
    }

    public record ProductionSpecInput(ProductType productType, String material, BigDecimal widthMm,
                                      BigDecimal heightMm, BigDecimal depthMm, BigDecimal thicknessMm,
                                      String printingTechnology, String finish, String adhesiveType,
                                      String cuttingType, String colorRequirements, String attributesJson) {
    }

    public record PricingTierInput(int minQuantity, Integer maxQuantity,
                                   BigDecimal factoryUnitCost, BigDecimal marginRate) {
    }

    public record PoolBatchInput(String productionSpecId, String factoryId, int targetQuantity,
                                 int maxQuantity, String deadline, BigDecimal setupCost,
                                 List<PricingTierInput> pricingTiers) {
    }

    public record PoolTransitionInput(String poolId, PoolStatus status, String reason) {
    }

    public record AdminBrandStatusInput(String brandId, BrandStatus status) {
    }

    public record AdminFactoryVerificationInput(String factoryId, VerificationStatus status) {
    }

    public record AdminUserEnabledInput(String userId, boolean enabled) {
    }
}
