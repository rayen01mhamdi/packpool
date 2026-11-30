package com.packpool.api.auth;

import com.packpool.api.brand.BrandRole;
import com.packpool.api.brand.BrandStatus;
import com.packpool.api.factory.CapabilityOptionType;
import com.packpool.api.factory.VerificationStatus;
import com.packpool.api.pool.FactoryApprovalStatus;
import com.packpool.api.pool.PoolStatus;
import com.packpool.api.production.ProductType;
import com.packpool.api.user.PlatformRole;
import java.math.BigDecimal;
import java.util.List;

public final class GraphqlViews {

    private GraphqlViews() {
    }

    public record AccountView(String id, String email, String fullName, String phone,
                              PlatformRole platformRole, boolean enabled) {
    }

    public record AuthPayload(String token, String expiresAt, AccountView account) {
    }

    public record BrandView(String id, String name, String legalName, String taxId,
                            String contactEmail, String contactPhone, String addressLine,
                            String city, String countryCode, BrandStatus status,
                            List<BrandMemberView> members) {
    }

    public record BrandMemberView(String id, String brandId, String userId, String email,
                                  String fullName, BrandRole role) {
    }

    public record FactoryView(String id, String name, String legalName, String taxId,
                              String contactEmail, String contactPhone, String city,
                              String countryCode, VerificationStatus verificationStatus,
                              String setupConstraints, List<CapabilityView> capabilities) {
    }

    public record CapabilityView(String id, ProductType productType, int minQuantity, int maxQuantity,
                                 BigDecimal minWidthMm, BigDecimal maxWidthMm,
                                 BigDecimal minHeightMm, BigDecimal maxHeightMm, String notes,
                                 List<CapabilityOptionView> options) {
    }

    public record CapabilityOptionView(CapabilityOptionType optionType, String optionValue) {
    }

    public record ProductionSpecView(String id, ProductType productType, String material,
                                     BigDecimal widthMm, BigDecimal heightMm, BigDecimal depthMm,
                                     BigDecimal thicknessMm, String printingTechnology, String finish,
                                     String adhesiveType, String cuttingType, String colorRequirements,
                                     String attributesJson, String specHash) {
    }

    public record PricingTierView(int minQuantity, Integer maxQuantity, BigDecimal factoryUnitCost,
                                  BigDecimal marginRate, BigDecimal customerUnitPrice) {
    }

    public record PoolTransitionView(PoolStatus fromStatus, PoolStatus toStatus, String actorName,
                                     String reason, String createdAt) {
    }

    public record PoolBatchView(String id, PoolStatus status,
                                FactoryApprovalStatus factoryApprovalStatus,
                                ProductionSpecView productionSpec, FactoryView factory,
                                AccountView createdBy, int targetQuantity, int maxQuantity,
                                int currentQuantity, String currency, BigDecimal setupCost,
                                String deadline, List<PricingTierView> pricingTiers,
                                List<PoolTransitionView> transitions) {
    }

    public record AdminDashboardView(long userCount, long brandCount, long factoryCount,
                                     long poolCount, long pendingFactories) {
    }
}
