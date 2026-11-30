package com.packpool.api.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.packpool.api.artwork.ArtworkCheckStatus;
import com.packpool.api.artwork.ArtworkReviewStatus;
import com.packpool.api.artwork.ArtworkVersion;
import com.packpool.api.artwork.ArtworkVersionRepository;
import com.packpool.api.brand.Brand;
import com.packpool.api.brand.BrandMember;
import com.packpool.api.brand.BrandMemberRepository;
import com.packpool.api.brand.BrandRepository;
import com.packpool.api.brand.BrandRole;
import com.packpool.api.factory.CapabilityOptionType;
import com.packpool.api.factory.Factory;
import com.packpool.api.factory.FactoryCapability;
import com.packpool.api.factory.FactoryCapabilityOption;
import com.packpool.api.factory.FactoryCapabilityOptionRepository;
import com.packpool.api.factory.FactoryCapabilityRepository;
import com.packpool.api.factory.FactoryRepository;
import com.packpool.api.order.OrderStatus;
import com.packpool.api.order.PoolOrder;
import com.packpool.api.order.PoolOrderRepository;
import com.packpool.api.pool.PoolBatch;
import com.packpool.api.pool.PoolBatchRepository;
import com.packpool.api.pool.PoolPricingTier;
import com.packpool.api.pool.PoolPricingTierRepository;
import com.packpool.api.pool.PoolStateTransition;
import com.packpool.api.pool.PoolStateTransitionRepository;
import com.packpool.api.pool.PoolStatus;
import com.packpool.api.production.ProductType;
import com.packpool.api.production.ProductionSpec;
import com.packpool.api.production.ProductionSpecRepository;
import com.packpool.api.user.PlatformRole;
import com.packpool.api.user.User;
import com.packpool.api.user.UserRepository;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

/**
 * Runs against the local packpool_test database. Flyway migrates it from scratch and Hibernate
 * validates every entity against the real schema (ddl-auto=validate), so a successful context
 * start already proves entities and migrations agree. Each test is rolled back.
 */
@SpringBootTest
@ActiveProfiles("test")
@Import(CleanDatabaseTestConfig.class)
@Transactional
class PersistenceSchemaTest {

    private static final String HASH_A = "a".repeat(64);
    private static final String HASH_B = "b".repeat(64);

    @Autowired UserRepository users;
    @Autowired BrandRepository brands;
    @Autowired BrandMemberRepository brandMembers;
    @Autowired FactoryRepository factories;
    @Autowired FactoryCapabilityRepository capabilities;
    @Autowired FactoryCapabilityOptionRepository capabilityOptions;
    @Autowired ProductionSpecRepository specs;
    @Autowired PoolBatchRepository pools;
    @Autowired PoolPricingTierRepository tiers;
    @Autowired PoolStateTransitionRepository transitions;
    @Autowired PoolOrderRepository orders;
    @Autowired ArtworkVersionRepository artworks;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager em;

    // ---------- fixtures ----------

    private User user(String email) {
        return users.saveAndFlush(new User(email, "hash", "Test User", PlatformRole.BUSINESS_USER));
    }

    private Brand brand(String name) {
        return brands.saveAndFlush(new Brand(name, name.toLowerCase().replace(' ', '.') + "@example.tn"));
    }

    private Factory factory() {
        return factories.saveAndFlush(new Factory("Imprimerie Test", "factory@example.tn"));
    }

    private ProductionSpec spec(String hash) {
        return specs.saveAndFlush(new ProductionSpec(ProductType.LABEL, "COATED_PAPER",
                new BigDecimal("50.00"), new BigDecimal("30.00"), null, null,
                "DIGITAL", "MATTE", "PERMANENT", "DIE_CUT", "CMYK", Map.of("rolls", 1), hash));
    }

    private PoolBatch pool(ProductionSpec spec, Factory factory, User creator) {
        return pools.saveAndFlush(new PoolBatch(spec, factory, creator, 10000, 12000,
                Instant.now().plus(7, ChronoUnit.DAYS)));
    }

    // ---------- tests ----------

    @Test
    void fullDomainGraphPersistsAndReloads() {
        User owner = user("owner@example.tn");
        Brand brand = brand("Brand A");
        brandMembers.saveAndFlush(new BrandMember(brand, owner, BrandRole.BUSINESS_OWNER));
        Factory factory = factory();
        FactoryCapability capability = capabilities.saveAndFlush(
                new FactoryCapability(factory, ProductType.LABEL, 1000, 50000));
        capabilityOptions.saveAndFlush(new FactoryCapabilityOption(capability, CapabilityOptionType.MATERIAL, " coated_paper "));
        ProductionSpec spec = spec(HASH_A);
        PoolBatch pool = pool(spec, factory, owner);
        tiers.saveAndFlush(new PoolPricingTier(pool, 1000, 2499, new BigDecimal("0.1000"), new BigDecimal("0.2000")));
        tiers.saveAndFlush(new PoolPricingTier(pool, 2500, null, new BigDecimal("0.0900"), new BigDecimal("0.2000")));
        transitions.saveAndFlush(new PoolStateTransition(pool, null, PoolStatus.OPEN, owner, "created"));
        PoolOrder order = orders.saveAndFlush(new PoolOrder(pool, brand, owner, 2000));
        artworks.saveAndFlush(new ArtworkVersion(order, 1, "logo.pdf", "orders/1/v1.pdf",
                "application/pdf", 1024L, HASH_B, owner));

        em.flush();
        em.clear();

        PoolBatch reloaded = pools.findById(pool.getId()).orElseThrow();
        assertThat(reloaded.getStatus()).isEqualTo(PoolStatus.OPEN);
        assertThat(reloaded.getCurrentQuantity()).isZero();
        assertThat(reloaded.getProductionSpec().getSpecHash()).isEqualTo(HASH_A);
        assertThat(reloaded.getProductionSpec().getAttributes()).containsKey("rolls");
        assertThat(tiers.findByPoolIdOrderByMinQuantityAsc(pool.getId())).hasSize(2);
        assertThat(tiers.findByPoolIdOrderByMinQuantityAsc(pool.getId()).get(1).getMaxQuantity()).isNull();
        assertThat(transitions.findByPoolIdOrderByCreatedAtAsc(pool.getId())).hasSize(1);
        assertThat(orders.findByPoolId(pool.getId())).hasSize(1);
        assertThat(artworks.findByPoolOrderIdOrderByVersionNumberDesc(order.getId())).hasSize(1);
        assertThat(capabilityOptions.findByCapabilityId(capability.getId()))
                .extracting(FactoryCapabilityOption::getOptionValue).containsExactly("COATED_PAPER");
        assertThat(brandMembers.existsByBrandIdAndUserId(brand.getId(), owner.getId())).isTrue();
    }

    @Test
    void rejectsSecondActiveOrderFromSameBrandInSamePool() {
        User owner = user("owner@example.tn");
        Brand brand = brand("Brand A");
        PoolBatch pool = pool(spec(HASH_A), factory(), owner);
        orders.saveAndFlush(new PoolOrder(pool, brand, owner, 1000));

        assertThrows(DataIntegrityViolationException.class,
                () -> orders.saveAndFlush(new PoolOrder(pool, brand, owner, 500)));
    }

    @Test
    void allowsNewOrderAfterPreviousOneWasCancelled() {
        User owner = user("owner@example.tn");
        Brand brand = brand("Brand A");
        PoolBatch pool = pool(spec(HASH_A), factory(), owner);
        PoolOrder first = orders.saveAndFlush(new PoolOrder(pool, brand, owner, 1000));

        first.setStatus(OrderStatus.CANCELLED);
        first.setCancelledAt(Instant.now());
        orders.saveAndFlush(first);
        orders.saveAndFlush(new PoolOrder(pool, brand, owner, 500));

        assertThat(orders.findByPoolId(pool.getId())).hasSize(2);
    }

    @Test
    void rejectsOverbookingBeyondPoolMaxQuantity() {
        User owner = user("owner@example.tn");
        PoolBatch pool = pool(spec(HASH_A), factory(), owner);

        pool.setCurrentQuantity(pool.getMaxQuantity() + 1);

        assertThrows(DataIntegrityViolationException.class, () -> pools.saveAndFlush(pool));
    }

    @Test
    void rejectsLockedPoolWithoutFactoryApproval() {
        User owner = user("owner@example.tn");
        PoolBatch pool = pool(spec(HASH_A), factory(), owner);

        pool.setStatus(PoolStatus.LOCKED);
        pool.setLockedAt(Instant.now());

        assertThrows(DataIntegrityViolationException.class, () -> pools.saveAndFlush(pool));
    }

    @Test
    void rejectsLockedOrderWithoutPriceAndArtworkSnapshot() {
        User owner = user("owner@example.tn");
        Brand brand = brand("Brand A");
        PoolBatch pool = pool(spec(HASH_A), factory(), owner);
        PoolOrder order = orders.saveAndFlush(new PoolOrder(pool, brand, owner, 1000));

        order.setStatus(OrderStatus.LOCKED);

        assertThrows(DataIntegrityViolationException.class, () -> orders.saveAndFlush(order));
    }

    @Test
    void productionSpecIsImmutableInTheDatabase() {
        spec(HASH_A);

        assertThrows(DataAccessException.class,
                () -> jdbc.update("UPDATE production_specs SET material = 'SOMETHING_ELSE'"));
    }

    @Test
    void rejectsDuplicateSpecHash() {
        spec(HASH_A);

        assertThrows(DataIntegrityViolationException.class, () -> spec(HASH_A));
    }

    @Test
    void rejectsNonNormalizedEmailInserts() {
        assertThrows(DataIntegrityViolationException.class, () -> jdbc.update(
                "INSERT INTO users (email, password_hash, full_name) VALUES ('Mixed@Case.TN', 'h', 'X')"));
    }

    @Test
    void rejectsDuplicateEmail() {
        user("owner@example.tn");

        assertThrows(DataIntegrityViolationException.class, () -> user("OWNER@example.tn"));
    }

    @Test
    void rejectsFactoryApprovalOfArtworkThatFailedValidation() {
        User owner = user("owner@example.tn");
        Brand brand = brand("Brand A");
        PoolBatch pool = pool(spec(HASH_A), factory(), owner);
        PoolOrder order = orders.saveAndFlush(new PoolOrder(pool, brand, owner, 1000));
        ArtworkVersion version = artworks.saveAndFlush(new ArtworkVersion(order, 1, "logo.pdf",
                "orders/1/v1.pdf", "application/pdf", 1024L, HASH_B, owner));

        version.setValidationStatus(ArtworkCheckStatus.FAILED);
        version.setFactoryReviewStatus(ArtworkReviewStatus.APPROVED);
        version.setReviewedBy(owner);
        version.setReviewedAt(Instant.now());

        assertThrows(DataIntegrityViolationException.class, () -> artworks.saveAndFlush(version));
    }

    @Test
    void rejectsSecondArtworkVersionWithSameNumber() {
        User owner = user("owner@example.tn");
        Brand brand = brand("Brand A");
        PoolBatch pool = pool(spec(HASH_A), factory(), owner);
        PoolOrder order = orders.saveAndFlush(new PoolOrder(pool, brand, owner, 1000));
        artworks.saveAndFlush(new ArtworkVersion(order, 1, "a.pdf", "k/1", "application/pdf", 10L, HASH_B, owner));

        assertThrows(DataIntegrityViolationException.class, () -> artworks.saveAndFlush(
                new ArtworkVersion(order, 1, "b.pdf", "k/2", "application/pdf", 10L, HASH_B, owner)));
    }

    @Test
    void factoryRejectsMultipleArtworkLimitWhenFeatureIsOff() {
        Factory factory = factory();

        factory.setMaxArtworksPerBatch(5);

        assertThrows(DataIntegrityViolationException.class, () -> factories.saveAndFlush(factory));
    }

    @Test
    void storesPoolListByStatus() {
        User owner = user("owner@example.tn");
        pool(spec(HASH_A), factory(), owner);

        List<PoolBatch> open = pools.findByStatus(PoolStatus.OPEN);

        assertThat(open).hasSize(1);
    }
}
