package com.packpool.api.auth;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.packpool.api.brand.Brand;
import com.packpool.api.brand.BrandMember;
import com.packpool.api.brand.BrandMemberRepository;
import com.packpool.api.brand.BrandRepository;
import com.packpool.api.brand.BrandRole;
import com.packpool.api.brand.BrandStatus;
import com.packpool.api.common.api.ApiException;
import com.packpool.api.factory.CapabilityOptionType;
import com.packpool.api.factory.Factory;
import com.packpool.api.factory.FactoryCapability;
import com.packpool.api.factory.FactoryCapabilityOption;
import com.packpool.api.factory.FactoryCapabilityOptionRepository;
import com.packpool.api.factory.FactoryCapabilityRepository;
import com.packpool.api.factory.FactoryMember;
import com.packpool.api.factory.FactoryMemberRepository;
import com.packpool.api.factory.FactoryRepository;
import com.packpool.api.factory.VerificationStatus;
import com.packpool.api.pool.FactoryApprovalStatus;
import com.packpool.api.pool.PoolBatch;
import com.packpool.api.pool.PoolBatchRepository;
import com.packpool.api.pool.PoolPricingTier;
import com.packpool.api.pool.PoolPricingTierRepository;
import com.packpool.api.pool.PoolStateTransition;
import com.packpool.api.pool.PoolStateTransitionRepository;
import com.packpool.api.pool.PoolStatus;
import com.packpool.api.production.ProductionSpec;
import com.packpool.api.production.ProductionSpecRepository;
import com.packpool.api.production.ProductType;
import com.packpool.api.user.PlatformRole;
import com.packpool.api.user.User;
import com.packpool.api.user.UserRepository;
import java.math.BigDecimal;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;

@Controller
@Transactional
public class MarketplaceGraphQlController {

    private final UserRepository users;
    private final BrandRepository brands;
    private final BrandMemberRepository brandMembers;
    private final FactoryRepository factories;
    private final FactoryMemberRepository factoryMembers;
    private final FactoryCapabilityRepository capabilities;
    private final FactoryCapabilityOptionRepository capabilityOptions;
    private final ProductionSpecRepository productionSpecs;
    private final PoolBatchRepository pools;
    private final PoolPricingTierRepository pricingTiers;
    private final PoolStateTransitionRepository transitions;
    private final AuthService authService;
    private final ObjectMapper objectMapper;

    public MarketplaceGraphQlController(
            UserRepository users,
            BrandRepository brands,
            BrandMemberRepository brandMembers,
            FactoryRepository factories,
            FactoryMemberRepository factoryMembers,
            FactoryCapabilityRepository capabilities,
            FactoryCapabilityOptionRepository capabilityOptions,
            ProductionSpecRepository productionSpecs,
            PoolBatchRepository pools,
            PoolPricingTierRepository pricingTiers,
            PoolStateTransitionRepository transitions,
            AuthService authService,
            ObjectMapper objectMapper) {
        this.users = users;
        this.brands = brands;
        this.brandMembers = brandMembers;
        this.factories = factories;
        this.factoryMembers = factoryMembers;
        this.capabilities = capabilities;
        this.capabilityOptions = capabilityOptions;
        this.productionSpecs = productionSpecs;
        this.pools = pools;
        this.pricingTiers = pricingTiers;
        this.transitions = transitions;
        this.authService = authService;
        this.objectMapper = objectMapper;
    }

    private static boolean validRange(BigDecimal minimum, BigDecimal maximum) {
        return (minimum == null || minimum.signum() > 0)
                && (maximum == null || (maximum.signum() > 0
                    && (minimum == null || maximum.compareTo(minimum) >= 0)));
    }

    @QueryMapping
    @PreAuthorize("isAuthenticated()")
    public GraphqlViews.AccountView me(@AuthenticationPrincipal Jwt jwt) {
        return authService.accountView(currentUser(jwt));
    }

    @QueryMapping
    @PreAuthorize("isAuthenticated()")
    public List<GraphqlViews.BrandView> myBrands(@AuthenticationPrincipal Jwt jwt) {
        User user = currentUser(jwt);
        List<Brand> visible = user.getPlatformRole() == PlatformRole.ADMIN
                ? brands.findAll()
                : brandMembers.findByUserId(user.getId()).stream().map(BrandMember::getBrand).toList();
        return visible.stream().distinct().map(this::brandView).toList();
    }

    @QueryMapping
    @PreAuthorize("isAuthenticated()")
    public List<GraphqlViews.FactoryView> factories(@AuthenticationPrincipal Jwt jwt) {
        User user = currentUser(jwt);
        List<Factory> visible;
        if (user.getPlatformRole() == PlatformRole.ADMIN) {
            visible = factories.findAll();
        } else if (user.getPlatformRole() == PlatformRole.FACTORY_MANAGER) {
            visible = factoryMembers.findByUserId(user.getId()).stream()
                    .map(FactoryMember::getFactory).toList();
        } else {
            visible = factories.findByVerificationStatus(VerificationStatus.VERIFIED);
        }
        return visible.stream().distinct().map(this::factoryView).toList();
    }

    @QueryMapping
    @PreAuthorize("isAuthenticated()")
    public List<GraphqlViews.ProductionSpecView> productionSpecs() {
        return productionSpecs.findAll().stream().map(this::specView).toList();
    }

    @QueryMapping
    @PreAuthorize("isAuthenticated()")
    public List<GraphqlViews.PoolBatchView> poolBatches(@Argument PoolStatus status,
                                                        @AuthenticationPrincipal Jwt jwt) {
        User user = currentUser(jwt);
        List<PoolBatch> visible = pools.findAll().stream()
                .filter(pool -> canViewPool(user, pool))
                .filter(pool -> status == null || pool.getStatus() == status)
                .sorted(Comparator.comparing(PoolBatch::getCreatedAt).reversed())
                .toList();
        return visible.stream().map(this::poolView).toList();
    }

    @QueryMapping
    @PreAuthorize("hasRole('ADMIN')")
    public GraphqlViews.AdminDashboardView adminDashboard() {
        return new GraphqlViews.AdminDashboardView(
                users.count(), brands.count(), factories.count(), pools.count(),
                factories.findByVerificationStatus(VerificationStatus.PENDING).size());
    }

    @QueryMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<GraphqlViews.AccountView> adminUsers() {
        return users.findAll().stream().map(authService::accountView).toList();
    }

    @MutationMapping
    @PreAuthorize("hasRole('BUSINESS_USER')")
    public GraphqlViews.BrandView createBrand(@Argument MarketplaceInputs.BrandInput input,
                                              @AuthenticationPrincipal Jwt jwt) {
        User user = currentUser(jwt);
        requireText(input.name(), "Brand name");
        String contactEmail = normalizeEmail(input.contactEmail());
        Brand brand = new Brand(input.name().trim(), contactEmail);
        brand.setLegalName(cleanOptional(input.legalName()));
        brand.setTaxId(cleanOptional(input.taxId()));
        brand.setContactPhone(cleanOptional(input.contactPhone()));
        brand.setAddressLine(cleanOptional(input.addressLine()));
        brand.setCity(cleanOptional(input.city()));
        Brand saved = brands.save(brandWithCountry(brand, input.countryCode()));
        brandMembers.save(new BrandMember(saved, user, BrandRole.BUSINESS_OWNER));
        return brandView(saved);
    }

    @MutationMapping
    @PreAuthorize("isAuthenticated()")
    public GraphqlViews.BrandMemberView addBrandMember(@Argument MarketplaceInputs.BrandMemberInput input,
                                                       @AuthenticationPrincipal Jwt jwt) {
        User user = currentUser(jwt);
        Brand brand = brands.findById(parseId(input.brandId(), "Brand"))
                .orElseThrow(() -> ApiException.notFound("Brand"));
        if (user.getPlatformRole() != PlatformRole.ADMIN
                && !brandMembers.findByBrandId(brand.getId()).stream()
                        .anyMatch(member -> member.getUser().getId().equals(user.getId())
                                && member.getRole() == BrandRole.BUSINESS_OWNER)) {
            throw ApiException.forbidden("Only a brand owner can add members");
        }
        if (input.role() == null) {
            throw ApiException.badRequest("Member role is required");
        }
        User member = users.findByEmail(normalizeEmail(input.email()))
                .orElseThrow(() -> ApiException.notFound("User"));
        if (brandMembers.existsByBrandIdAndUserId(brand.getId(), member.getId())) {
            throw ApiException.badRequest("This user is already a member of the brand");
        }
        BrandMember saved = brandMembers.save(new BrandMember(brand, member, input.role()));
        return brandMemberView(saved);
    }

    @MutationMapping
    @PreAuthorize("hasAnyRole('FACTORY_MANAGER','ADMIN')")
    public GraphqlViews.FactoryView createFactory(@Argument MarketplaceInputs.FactoryInput input,
                                                  @AuthenticationPrincipal Jwt jwt) {
        User user = currentUser(jwt);
        requireText(input.name(), "Factory name");
        Factory factory = new Factory(input.name().trim(), normalizeEmail(input.contactEmail()));
        factory.setLegalName(cleanOptional(input.legalName()));
        factory.setTaxId(cleanOptional(input.taxId()));
        factory.setContactPhone(cleanOptional(input.contactPhone()));
        factory.setAddressLine(cleanOptional(input.addressLine()));
        factory.setCity(cleanOptional(input.city()));
        factory.setSetupConstraints(cleanOptional(input.setupConstraints()));
        factory = factories.save(factory);
        if (input.countryCode() != null && !input.countryCode().isBlank()) {
            factory.setCountryCode(normalizeCountry(input.countryCode()));
        }
        if (user.getPlatformRole() == PlatformRole.FACTORY_MANAGER) {
            factoryMembers.save(new FactoryMember(factory, user));
        }
        return factoryView(factory);
    }

    @MutationMapping
    @PreAuthorize("hasAnyRole('FACTORY_MANAGER','ADMIN')")
    public GraphqlViews.CapabilityView addFactoryCapability(
            @Argument MarketplaceInputs.CapabilityInput input,
            @AuthenticationPrincipal Jwt jwt) {
        User user = currentUser(jwt);
        Factory factory = factories.findById(parseId(input.factoryId(), "Factory"))
                .orElseThrow(() -> ApiException.notFound("Factory"));
        requireFactoryManager(user, factory);
        if (input.productType() == null || input.minQuantity() < 1
                || input.maxQuantity() < input.minQuantity()
                || !validRange(input.minWidthMm(), input.maxWidthMm())
                || !validRange(input.minHeightMm(), input.maxHeightMm())) {
            throw ApiException.badRequest("Capability product type and valid quantity range are required");
        }
        FactoryCapability capability = new FactoryCapability(factory, input.productType(),
                input.minQuantity(), input.maxQuantity());
        capability.setWidthRangeMm(input.minWidthMm(), input.maxWidthMm());
        capability.setHeightRangeMm(input.minHeightMm(), input.maxHeightMm());
        capability.setNotes(cleanOptional(input.notes()));
        capability = capabilities.save(capability);
        if (input.options() != null) {
            for (MarketplaceInputs.CapabilityOptionInput option : input.options()) {
                if (option.optionType() == null) {
                    throw ApiException.badRequest("Capability option type is required");
                }
                requireText(option.optionValue(), "Capability option value");
                capabilityOptions.save(new FactoryCapabilityOption(
                        capability, option.optionType(), option.optionValue()));
            }
        }
        return capabilityView(capability);
    }

    @MutationMapping
    @PreAuthorize("isAuthenticated()")
    public GraphqlViews.ProductionSpecView createProductionSpec(
            @Argument MarketplaceInputs.ProductionSpecInput input) {
        if (input.productType() == null) {
            throw ApiException.badRequest("Product type is required");
        }
        String material = normalizedRequired(input.material(), "Material");
        String printing = normalizedRequired(input.printingTechnology(), "Printing technology");
        String finish = normalizedRequired(input.finish(), "Finish");
        requirePositive(input.widthMm(), "Width");
        requirePositive(input.heightMm(), "Height");
        requirePositiveIfSet(input.depthMm(), "Depth");
        requirePositiveIfSet(input.thicknessMm(), "Thickness");

        Map<String, Object> attributes = parseAttributes(input.attributesJson());
        String adhesive = normalizeOptional(input.adhesiveType());
        String cutting = normalizeOptional(input.cuttingType());
        String color = normalizeOptional(input.colorRequirements());
        BigDecimal width = normalizeDecimal(input.widthMm());
        BigDecimal height = normalizeDecimal(input.heightMm());
        BigDecimal depth = normalizeDecimal(input.depthMm());
        BigDecimal thickness = normalizeDecimal(input.thicknessMm());
        String hash = specHash(input.productType(), material, width, height, depth, thickness,
                printing, finish, adhesive, cutting, color, attributes);
        ProductionSpec spec = productionSpecs.findBySpecHash(hash).orElseGet(() ->
                productionSpecs.save(new ProductionSpec(input.productType(), material, width, height,
                        depth, thickness, printing, finish, adhesive, cutting, color, attributes, hash)));
        return specView(spec);
    }

    @MutationMapping
    @PreAuthorize("hasAnyRole('BUSINESS_USER','ADMIN')")
    public GraphqlViews.PoolBatchView createPoolBatch(@Argument MarketplaceInputs.PoolBatchInput input,
                                                      @AuthenticationPrincipal Jwt jwt) {
        User user = currentUser(jwt);
        ProductionSpec spec = productionSpecs.findById(parseId(input.productionSpecId(), "Production specification"))
                .orElseThrow(() -> ApiException.notFound("Production specification"));
        Factory factory = factories.findById(parseId(input.factoryId(), "Factory"))
                .orElseThrow(() -> ApiException.notFound("Factory"));
        if (factory.getVerificationStatus() != VerificationStatus.VERIFIED) {
            throw ApiException.badRequest("Pools can only be created with verified factories");
        }
        if (input.targetQuantity() < 1 || input.maxQuantity() < input.targetQuantity()) {
            throw ApiException.badRequest("Maximum quantity must be at least the positive target quantity");
        }
        Instant deadline = parseInstant(input.deadline());
        if (!deadline.isAfter(Instant.now())) {
            throw ApiException.badRequest("Pool deadline must be in the future");
        }
        BigDecimal setupCost = input.setupCost() == null ? BigDecimal.ZERO : input.setupCost();
        if (setupCost.signum() < 0) {
            throw ApiException.badRequest("Setup cost cannot be negative");
        }
        validateCapability(factory, spec, input.targetQuantity(), input.maxQuantity());
        List<MarketplaceInputs.PricingTierInput> requestedTiers = input.pricingTiers();
        validatePricingTiers(requestedTiers, input.maxQuantity());

        PoolBatch pool = new PoolBatch(spec, factory, user, input.targetQuantity(), input.maxQuantity(), deadline);
        pool.setSetupCost(setupCost);
        pool = pools.save(pool);
        transitions.save(new PoolStateTransition(pool, null, PoolStatus.OPEN, user, "Pool created"));
        for (MarketplaceInputs.PricingTierInput tier : requestedTiers) {
            pricingTiers.save(new PoolPricingTier(pool, tier.minQuantity(), tier.maxQuantity(),
                    tier.factoryUnitCost(), tier.marginRate()));
        }
        return poolView(pool);
    }

    @MutationMapping
    @PreAuthorize("hasAnyRole('FACTORY_MANAGER','ADMIN')")
    public GraphqlViews.PoolBatchView approvePoolFactory(@Argument String poolId,
                                                         @Argument boolean approved,
                                                         @Argument String reason,
                                                         @AuthenticationPrincipal Jwt jwt) {
        User user = currentUser(jwt);
        PoolBatch pool = pools.findById(parseId(poolId, "Pool"))
                .orElseThrow(() -> ApiException.notFound("Pool"));
        requireFactoryManager(user, pool.getFactory());
        if (pool.getFactoryApprovalStatus() != FactoryApprovalStatus.PENDING
                || (pool.getStatus() != PoolStatus.OPEN
                    && pool.getStatus() != PoolStatus.PENDING_FACTORY_APPROVAL)) {
            throw ApiException.badRequest("Only open pools awaiting factory approval can be reviewed");
        }
        PoolStatus previous = pool.getStatus();
        pool.setFactoryApprovalStatus(approved ? FactoryApprovalStatus.APPROVED : FactoryApprovalStatus.REJECTED);
        if (!approved) {
            pool.setStatus(PoolStatus.CANCELLED);
        } else if (pool.getCurrentQuantity() >= pool.getTargetQuantity()) {
            pool.setStatus(PoolStatus.READY_TO_LOCK);
        } else {
            pool.setStatus(PoolStatus.OPEN);
        }
        if (previous != pool.getStatus()) {
            recordTransition(pool, previous, user, cleanOptional(reason));
        }
        return poolView(pool);
    }

    @MutationMapping
    @PreAuthorize("hasRole('ADMIN')")
    public GraphqlViews.PoolBatchView transitionPool(@Argument String poolId,
                                                     @Argument PoolStatus status,
                                                     @Argument String reason,
                                                     @AuthenticationPrincipal Jwt jwt) {
        User actor = currentUser(jwt);
        PoolBatch pool = pools.findById(parseId(poolId, "Pool"))
                .orElseThrow(() -> ApiException.notFound("Pool"));
        PoolStatus previous = pool.getStatus();
        if (!isAllowedTransition(previous, status)) {
            throw ApiException.badRequest("The requested pool state transition is not allowed");
        }
        if (status == PoolStatus.READY_TO_LOCK || status == PoolStatus.LOCKED) {
            if (pool.getFactoryApprovalStatus() != FactoryApprovalStatus.APPROVED
                    || pool.getCurrentQuantity() < pool.getTargetQuantity()) {
                throw ApiException.badRequest("Factory approval and target quantity are required before locking");
            }
        }
        pool.setStatus(status);
        if (status == PoolStatus.LOCKED) {
            pool.setLockedAt(Instant.now());
        }
        if (status == PoolStatus.COMPLETED) {
            pool.setCompletedAt(Instant.now());
        }
        recordTransition(pool, previous, actor, cleanOptional(reason));
        return poolView(pool);
    }

    @MutationMapping
    @PreAuthorize("hasRole('ADMIN')")
    public GraphqlViews.PoolBatchView setPoolQuantity(@Argument String poolId,
                                                      @Argument int quantity,
                                                      @AuthenticationPrincipal Jwt jwt) {
        User actor = currentUser(jwt);
        PoolBatch pool = pools.findById(parseId(poolId, "Pool"))
                .orElseThrow(() -> ApiException.notFound("Pool"));
        if (quantity < 0 || quantity > pool.getMaxQuantity()) {
            throw ApiException.badRequest("Quantity must be between zero and the pool maximum");
        }
        if (pool.getStatus() != PoolStatus.OPEN && pool.getStatus() != PoolStatus.PENDING_FACTORY_APPROVAL
                && quantity < pool.getTargetQuantity()) {
            throw ApiException.badRequest("The target quantity cannot be lowered after a pool is ready to lock");
        }
        pool.setCurrentQuantity(quantity);
        PoolStatus previous = pool.getStatus();
        if (pool.getFactoryApprovalStatus() == FactoryApprovalStatus.APPROVED
                && quantity >= pool.getTargetQuantity() && previous == PoolStatus.OPEN) {
            pool.setStatus(PoolStatus.READY_TO_LOCK);
            recordTransition(pool, previous, actor, "Target quantity recorded by administrator");
        }
        return poolView(pool);
    }

    @MutationMapping
    @PreAuthorize("hasRole('ADMIN')")
    public GraphqlViews.BrandView setBrandStatus(@Argument String brandId,
                                                 @Argument BrandStatus status) {
        Brand brand = brands.findById(parseId(brandId, "Brand"))
                .orElseThrow(() -> ApiException.notFound("Brand"));
        if (status == null) {
            throw ApiException.badRequest("Brand status is required");
        }
        brand.setStatus(status);
        return brandView(brand);
    }

    @MutationMapping
    @PreAuthorize("hasRole('ADMIN')")
    public GraphqlViews.FactoryView setFactoryVerification(@Argument String factoryId,
                                                           @Argument VerificationStatus status) {
        Factory factory = factories.findById(parseId(factoryId, "Factory"))
                .orElseThrow(() -> ApiException.notFound("Factory"));
        if (status == null) {
            throw ApiException.badRequest("Factory verification status is required");
        }
        factory.setVerificationStatus(status);
        factory.setVerifiedAt(status == VerificationStatus.VERIFIED ? Instant.now() : null);
        return factoryView(factory);
    }

    @MutationMapping
    @PreAuthorize("hasRole('ADMIN')")
    public GraphqlViews.AccountView setUserEnabled(@Argument String userId,
                                                   @Argument boolean enabled,
                                                   @AuthenticationPrincipal Jwt jwt) {
        User actor = currentUser(jwt);
        User target = users.findById(parseId(userId, "User"))
                .orElseThrow(() -> ApiException.notFound("User"));
        if (!enabled && actor.getId().equals(target.getId())) {
            throw ApiException.badRequest("You cannot disable your own administrator account");
        }
        target.setEnabled(enabled);
        return authService.accountView(target);
    }

    private User currentUser(Jwt jwt) {
        if (jwt == null || jwt.getSubject() == null) {
            throw new ApiException("UNAUTHENTICATED", "Sign in to continue");
        }
        UUID userId = parseId(jwt.getSubject(), "User");
        return users.findById(userId).filter(User::isEnabled)
                .orElseThrow(() -> new ApiException("UNAUTHENTICATED", "Account is disabled or no longer exists"));
    }

    private boolean canViewPool(User user, PoolBatch pool) {
        if (user.getPlatformRole() == PlatformRole.ADMIN) {
            return true;
        }
        if (user.getPlatformRole() == PlatformRole.FACTORY_MANAGER) {
            return factoryMembers.existsByFactoryIdAndUserId(pool.getFactory().getId(), user.getId());
        }
        return pool.getStatus() != PoolStatus.CANCELLED && pool.getStatus() != PoolStatus.EXPIRED;
    }

    private void requireFactoryManager(User user, Factory factory) {
        if (user.getPlatformRole() != PlatformRole.ADMIN
                && !factoryMembers.existsByFactoryIdAndUserId(factory.getId(), user.getId())) {
            throw ApiException.forbidden("You are not a member of this factory");
        }
    }

    private void validateCapability(Factory factory, ProductionSpec spec, int target, int maximum) {
        FactoryCapability capability = capabilities
                .findByFactoryIdAndProductType(factory.getId(), spec.getProductType())
                .orElseThrow(() -> ApiException.badRequest("The factory does not support this product type"));
        if (target < capability.getMinQuantity() || maximum > capability.getMaxQuantity()) {
            throw ApiException.badRequest("Pool quantity is outside the factory's supported range");
        }
        if (!within(spec.getWidthMm(), capability.getMinWidthMm(), capability.getMaxWidthMm())
                || !within(spec.getHeightMm(), capability.getMinHeightMm(), capability.getMaxHeightMm())) {
            throw ApiException.badRequest("Product dimensions are outside the factory's supported range");
        }
    }

    private static boolean within(BigDecimal value, BigDecimal minimum, BigDecimal maximum) {
        return (minimum == null || value.compareTo(minimum) >= 0)
                && (maximum == null || value.compareTo(maximum) <= 0);
    }

    private static void validatePricingTiers(List<MarketplaceInputs.PricingTierInput> tiers, int poolMaximum) {
        if (tiers == null || tiers.isEmpty()) {
            throw ApiException.badRequest("At least one pricing tier is required");
        }
        List<MarketplaceInputs.PricingTierInput> sorted = tiers.stream()
                .sorted(Comparator.comparingInt(MarketplaceInputs.PricingTierInput::minQuantity)).toList();
        MarketplaceInputs.PricingTierInput previous = null;
        for (MarketplaceInputs.PricingTierInput tier : sorted) {
            if (tier.minQuantity() < 1 || tier.minQuantity() > poolMaximum
                    || (tier.maxQuantity() != null
                        && (tier.maxQuantity() < tier.minQuantity() || tier.maxQuantity() > poolMaximum))
                    || tier.factoryUnitCost() == null || tier.factoryUnitCost().signum() <= 0
                    || tier.marginRate() == null || tier.marginRate().signum() < 0) {
                throw ApiException.badRequest("Pricing tiers must contain valid, positive ranges and amounts");
            }
            if (previous != null && (previous.maxQuantity() == null
                    || tier.minQuantity() <= previous.maxQuantity())) {
                throw ApiException.badRequest("Pricing tier ranges cannot overlap");
            }
            previous = tier;
        }
    }

    private static boolean isAllowedTransition(PoolStatus from, PoolStatus to) {
        if (from == null || to == null || from == to) {
            return false;
        }
        return switch (from) {
            case OPEN -> to == PoolStatus.PENDING_FACTORY_APPROVAL || to == PoolStatus.READY_TO_LOCK
                    || to == PoolStatus.CANCELLED || to == PoolStatus.EXPIRED;
            case PENDING_FACTORY_APPROVAL -> to == PoolStatus.OPEN || to == PoolStatus.CANCELLED
                    || to == PoolStatus.EXPIRED;
            case READY_TO_LOCK -> to == PoolStatus.LOCKED || to == PoolStatus.CANCELLED;
            case LOCKED -> to == PoolStatus.IN_PRODUCTION || to == PoolStatus.CANCELLED;
            case IN_PRODUCTION -> to == PoolStatus.COMPLETED;
            case COMPLETED, EXPIRED, CANCELLED -> false;
        };
    }

    private void recordTransition(PoolBatch pool, PoolStatus from, User actor, String reason) {
        if (from != pool.getStatus()) {
            transitions.save(new PoolStateTransition(pool, from, pool.getStatus(), actor, reason));
        }
    }

    private GraphqlViews.BrandView brandView(Brand brand) {
        List<GraphqlViews.BrandMemberView> members = brandMembers.findByBrandId(brand.getId()).stream()
                .map(this::brandMemberView).toList();
        return new GraphqlViews.BrandView(brand.getId().toString(), brand.getName(), brand.getLegalName(),
                brand.getTaxId(), brand.getContactEmail(), brand.getContactPhone(), brand.getAddressLine(),
                brand.getCity(), brand.getCountryCode(), brand.getStatus(), members);
    }

    private GraphqlViews.BrandMemberView brandMemberView(BrandMember member) {
        return new GraphqlViews.BrandMemberView(member.getId().toString(), member.getBrand().getId().toString(),
                member.getUser().getId().toString(), member.getUser().getEmail(),
                member.getUser().getFullName(), member.getRole());
    }

    private GraphqlViews.FactoryView factoryView(Factory factory) {
        List<GraphqlViews.CapabilityView> capabilityViews = capabilities.findByFactoryId(factory.getId())
                .stream().map(this::capabilityView).toList();
        return new GraphqlViews.FactoryView(factory.getId().toString(), factory.getName(),
                factory.getLegalName(), factory.getTaxId(), factory.getContactEmail(), factory.getContactPhone(),
                factory.getCity(), factory.getCountryCode(), factory.getVerificationStatus(),
                factory.getSetupConstraints(), capabilityViews);
    }

    private GraphqlViews.CapabilityView capabilityView(FactoryCapability capability) {
        List<GraphqlViews.CapabilityOptionView> options = capabilityOptions
                .findByCapabilityId(capability.getId()).stream()
                .map(option -> new GraphqlViews.CapabilityOptionView(option.getOptionType(), option.getOptionValue()))
                .toList();
        return new GraphqlViews.CapabilityView(capability.getId().toString(), capability.getProductType(),
                capability.getMinQuantity(), capability.getMaxQuantity(), capability.getMinWidthMm(),
                capability.getMaxWidthMm(), capability.getMinHeightMm(), capability.getMaxHeightMm(),
                capability.getNotes(), options);
    }

    private GraphqlViews.ProductionSpecView specView(ProductionSpec spec) {
        try {
            String attributes = objectMapper.writeValueAsString(spec.getAttributes());
            return new GraphqlViews.ProductionSpecView(spec.getId().toString(), spec.getProductType(),
                    spec.getMaterial(), spec.getWidthMm(), spec.getHeightMm(), spec.getDepthMm(),
                    spec.getThicknessMm(), spec.getPrintingTechnology(), spec.getFinish(),
                    spec.getAdhesiveType(), spec.getCuttingType(), spec.getColorRequirements(),
                    attributes, spec.getSpecHash());
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Could not serialize production attributes", exception);
        }
    }

    private GraphqlViews.PoolBatchView poolView(PoolBatch pool) {
        List<GraphqlViews.PricingTierView> tiers = pricingTiers
                .findByPoolIdOrderByMinQuantityAsc(pool.getId()).stream()
                .map(tier -> new GraphqlViews.PricingTierView(tier.getMinQuantity(), tier.getMaxQuantity(),
                        tier.getFactoryUnitCost(), tier.getMarginRate(),
                        tier.getFactoryUnitCost().multiply(BigDecimal.ONE.add(tier.getMarginRate()))))
                .toList();
        List<GraphqlViews.PoolTransitionView> history = transitions
                .findByPoolIdOrderByCreatedAtAsc(pool.getId()).stream()
                .map(transition -> new GraphqlViews.PoolTransitionView(transition.getFromStatus(),
                        transition.getToStatus(),
                        transition.getActor() == null ? null : transition.getActor().getFullName(),
                        transition.getReason(), transition.getCreatedAt().toString()))
                .toList();
        return new GraphqlViews.PoolBatchView(pool.getId().toString(), pool.getStatus(),
                pool.getFactoryApprovalStatus(), specView(pool.getProductionSpec()), factoryView(pool.getFactory()),
                authService.accountView(pool.getCreatedBy()), pool.getTargetQuantity(), pool.getMaxQuantity(),
                pool.getCurrentQuantity(), pool.getCurrency(), pool.getSetupCost(), pool.getDeadline().toString(),
                tiers, history);
    }

    private Map<String, Object> parseAttributes(String json) {
        if (json == null || json.isBlank()) {
            return Map.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() { });
        } catch (JsonProcessingException exception) {
            throw ApiException.badRequest("Attributes must be a valid JSON object");
        }
    }

    private String specHash(ProductType type, String material, BigDecimal width, BigDecimal height,
                            BigDecimal depth, BigDecimal thickness, String printing, String finish,
                            String adhesive, String cutting, String color, Map<String, Object> attributes) {
        try {
            List<Object> canonical = new ArrayList<>();
            canonical.add(type.name());
            canonical.add(material);
            canonical.add(decimalKey(width));
            canonical.add(decimalKey(height));
            canonical.add(decimalKey(depth));
            canonical.add(decimalKey(thickness));
            canonical.add(printing);
            canonical.add(finish);
            canonical.add(adhesive);
            canonical.add(cutting);
            canonical.add(color);
            canonical.add(sortJson(objectMapper.valueToTree(attributes)));
            byte[] bytes = objectMapper.writeValueAsBytes(canonical);
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (JsonProcessingException | NoSuchAlgorithmException exception) {
            throw new IllegalStateException("Could not calculate production specification hash", exception);
        }
    }

    private JsonNode sortJson(JsonNode node) {
        if (node.isObject()) {
            ObjectNode sorted = objectMapper.createObjectNode();
            TreeMap<String, JsonNode> fields = new TreeMap<>();
            node.fields().forEachRemaining(entry -> fields.put(entry.getKey(), entry.getValue()));
            fields.forEach((key, value) -> sorted.set(key, sortJson(value)));
            return sorted;
        }
        if (node.isArray()) {
            ArrayNode sorted = objectMapper.createArrayNode();
            node.forEach(value -> sorted.add(sortJson(value)));
            return sorted;
        }
        return node.deepCopy();
    }

    private static String decimalKey(BigDecimal value) {
        return value == null ? null : value.stripTrailingZeros().toPlainString();
    }

    private static void requirePositive(BigDecimal value, String field) {
        if (value == null || value.signum() <= 0) {
            throw ApiException.badRequest(field + " must be greater than zero");
        }
    }

    private static void requirePositiveIfSet(BigDecimal value, String field) {
        if (value != null && value.signum() <= 0) {
            throw ApiException.badRequest(field + " must be greater than zero");
        }
    }

    private static BigDecimal normalizeDecimal(BigDecimal value) {
        return value == null ? null : value.stripTrailingZeros();
    }

    private static Instant parseInstant(String value) {
        try {
            return Instant.parse(value);
        } catch (RuntimeException exception) {
            throw ApiException.badRequest("Deadline must be an ISO-8601 UTC timestamp");
        }
    }

    private static UUID parseId(String value, String resource) {
        try {
            return UUID.fromString(value);
        } catch (RuntimeException exception) {
            throw ApiException.badRequest(resource + " id is invalid");
        }
    }

    private static void requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw ApiException.badRequest(field + " is required");
        }
    }

    private static String normalizedRequired(String value, String field) {
        requireText(value, field);
        return value.trim().toUpperCase(Locale.ROOT);
    }

    private static String normalizeOptional(String value) {
        return value == null || value.isBlank() ? null : value.trim().toUpperCase(Locale.ROOT);
    }

    private static String normalizeEmail(String value) {
        requireText(value, "Email");
        String email = value.trim().toLowerCase(Locale.ROOT);
        if (!email.contains("@") || email.length() > 255) {
            throw ApiException.badRequest("A valid email address is required");
        }
        return email;
    }

    private static String normalizeCountry(String value) {
        String country = value.trim().toUpperCase(Locale.ROOT);
        if (!country.matches("[A-Z]{2}")) {
            throw ApiException.badRequest("Country code must contain two letters");
        }
        return country;
    }

    private static String cleanOptional(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static Brand brandWithCountry(Brand brand, String country) {
        if (country != null && !country.isBlank()) {
            brand.setCountryCode(normalizeCountry(country));
        }
        return brand;
    }
}
