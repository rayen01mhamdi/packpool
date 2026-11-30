-- Phase 02 / V6: pool orders and artwork versions

CREATE TABLE pool_orders (
    id                        UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    pool_id                   UUID           NOT NULL REFERENCES pool_batches (id),
    brand_id                  UUID           NOT NULL REFERENCES brands (id),
    placed_by_user_id         UUID           NOT NULL REFERENCES users (id),
    quantity                  INTEGER        NOT NULL,
    status                    VARCHAR(30)    NOT NULL DEFAULT 'PLACED',
    artwork_validation_status VARCHAR(30)    NOT NULL DEFAULT 'NOT_SUBMITTED',
    approved_unit_price       NUMERIC(12, 4),
    line_total                NUMERIC(14, 3),
    currency                  VARCHAR(3)     NOT NULL DEFAULT 'TND',
    locked_artwork_version_id UUID,
    cancelled_at              TIMESTAMPTZ,
    version                   BIGINT         NOT NULL DEFAULT 0,
    created_at                TIMESTAMPTZ    NOT NULL DEFAULT now(),
    updated_at                TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CONSTRAINT ck_pool_orders_quantity CHECK (quantity > 0),
    CONSTRAINT ck_pool_orders_status CHECK (status IN (
        'PLACED', 'CONFIRMED', 'LOCKED', 'IN_PRODUCTION', 'COMPLETED', 'CANCELLED')),
    CONSTRAINT ck_pool_orders_artwork_status CHECK (artwork_validation_status IN (
        'NOT_SUBMITTED', 'PENDING_VALIDATION', 'VALIDATION_FAILED',
        'PENDING_FACTORY_REVIEW', 'APPROVED', 'REJECTED')),
    CONSTRAINT ck_pool_orders_price CHECK (
        (approved_unit_price IS NULL) = (line_total IS NULL)
        AND (approved_unit_price IS NULL OR (approved_unit_price > 0 AND line_total >= 0))),
    CONSTRAINT ck_pool_orders_cancelled_at CHECK ((status = 'CANCELLED') = (cancelled_at IS NOT NULL))
);
CREATE INDEX ix_pool_orders_pool ON pool_orders (pool_id);
CREATE INDEX ix_pool_orders_brand ON pool_orders (brand_id);

-- At most one non-cancelled order per brand per pool.
CREATE UNIQUE INDEX uq_pool_orders_active_brand_pool
    ON pool_orders (pool_id, brand_id) WHERE status <> 'CANCELLED';

CREATE TABLE artwork_versions (
    id                   UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    pool_order_id        UUID          NOT NULL REFERENCES pool_orders (id),
    version_number       INTEGER       NOT NULL,
    original_filename    VARCHAR(255)  NOT NULL,
    storage_key          VARCHAR(500)  NOT NULL,
    content_type         VARCHAR(100)  NOT NULL,
    size_bytes           BIGINT        NOT NULL,
    sha256               VARCHAR(64)   NOT NULL,
    width_px             INTEGER,
    height_px            INTEGER,
    dpi                  INTEGER,
    color_profile        VARCHAR(50),
    validation_status    VARCHAR(20)   NOT NULL DEFAULT 'PENDING',
    validation_report    JSONB,
    factory_review_status VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    factory_review_note  VARCHAR(1000),
    reviewed_by_user_id  UUID          REFERENCES users (id),
    reviewed_at          TIMESTAMPTZ,
    uploaded_by_user_id  UUID          NOT NULL REFERENCES users (id),
    created_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT uq_artwork_versions_order_version UNIQUE (pool_order_id, version_number),
    CONSTRAINT uq_artwork_versions_storage_key UNIQUE (storage_key),
    CONSTRAINT ck_artwork_versions_version CHECK (version_number >= 1),
    CONSTRAINT ck_artwork_versions_size CHECK (size_bytes > 0),
    CONSTRAINT ck_artwork_versions_sha256 CHECK (sha256 ~ '^[0-9a-f]{64}$'),
    CONSTRAINT ck_artwork_versions_image CHECK (
        (width_px IS NULL OR width_px > 0) AND (height_px IS NULL OR height_px > 0) AND (dpi IS NULL OR dpi > 0)),
    CONSTRAINT ck_artwork_versions_validation CHECK (validation_status IN ('PENDING', 'PASSED', 'FAILED')),
    CONSTRAINT ck_artwork_versions_review CHECK (factory_review_status IN ('PENDING', 'APPROVED', 'REJECTED')),
    -- The factory can only approve artwork that passed automated validation.
    CONSTRAINT ck_artwork_versions_approved_needs_valid CHECK (
        factory_review_status <> 'APPROVED' OR validation_status = 'PASSED'),
    CONSTRAINT ck_artwork_versions_reviewed CHECK (
        factory_review_status = 'PENDING' OR (reviewed_by_user_id IS NOT NULL AND reviewed_at IS NOT NULL))
);

ALTER TABLE pool_orders
    ADD CONSTRAINT fk_pool_orders_locked_artwork
    FOREIGN KEY (locked_artwork_version_id) REFERENCES artwork_versions (id);

-- Locking freezes the artwork version and the approved price on the order.
ALTER TABLE pool_orders
    ADD CONSTRAINT ck_pool_orders_locked_snapshot CHECK (
        status NOT IN ('LOCKED', 'IN_PRODUCTION', 'COMPLETED')
        OR (locked_artwork_version_id IS NOT NULL AND approved_unit_price IS NOT NULL));
