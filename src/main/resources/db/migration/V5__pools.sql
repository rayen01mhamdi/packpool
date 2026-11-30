-- Phase 02 / V5: pools, pricing tiers, state transition history

CREATE TABLE pool_batches (
    id                      UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    production_spec_id      UUID          NOT NULL REFERENCES production_specs (id),
    factory_id              UUID          NOT NULL REFERENCES factories (id),
    created_by_user_id      UUID          NOT NULL REFERENCES users (id),
    status                  VARCHAR(30)   NOT NULL DEFAULT 'OPEN',
    factory_approval_status VARCHAR(20)   NOT NULL DEFAULT 'PENDING',
    target_quantity         INTEGER       NOT NULL,
    max_quantity            INTEGER       NOT NULL,
    current_quantity        INTEGER       NOT NULL DEFAULT 0,
    currency                VARCHAR(3)    NOT NULL DEFAULT 'TND',
    setup_cost              NUMERIC(14, 3) NOT NULL DEFAULT 0,
    deadline                TIMESTAMPTZ   NOT NULL,
    locked_at               TIMESTAMPTZ,
    completed_at            TIMESTAMPTZ,
    version                 BIGINT        NOT NULL DEFAULT 0,
    created_at              TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT ck_pool_batches_status CHECK (status IN (
        'OPEN', 'PENDING_FACTORY_APPROVAL', 'READY_TO_LOCK', 'LOCKED',
        'IN_PRODUCTION', 'COMPLETED', 'EXPIRED', 'CANCELLED')),
    CONSTRAINT ck_pool_batches_factory_approval CHECK (factory_approval_status IN ('PENDING', 'APPROVED', 'REJECTED')),
    CONSTRAINT ck_pool_batches_quantities CHECK (
        target_quantity > 0 AND max_quantity >= target_quantity
        AND current_quantity >= 0 AND current_quantity <= max_quantity),
    CONSTRAINT ck_pool_batches_setup_cost CHECK (setup_cost >= 0),
    -- Factory approval is mandatory before a pool can be ready to lock or beyond.
    CONSTRAINT ck_pool_batches_approved_before_lock CHECK (
        status NOT IN ('READY_TO_LOCK', 'LOCKED', 'IN_PRODUCTION', 'COMPLETED')
        OR factory_approval_status = 'APPROVED'),
    CONSTRAINT ck_pool_batches_locked_at CHECK (
        status NOT IN ('LOCKED', 'IN_PRODUCTION', 'COMPLETED') OR locked_at IS NOT NULL),
    CONSTRAINT ck_pool_batches_completed_at CHECK (status <> 'COMPLETED' OR completed_at IS NOT NULL)
);
CREATE INDEX ix_pool_batches_status_deadline ON pool_batches (status, deadline);
CREATE INDEX ix_pool_batches_spec_status ON pool_batches (production_spec_id, status);
CREATE INDEX ix_pool_batches_factory ON pool_batches (factory_id);

-- Price = factory_unit_cost * (1 + margin_rate), computed by the pricing service.
CREATE TABLE pool_pricing_tiers (
    id                UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    pool_id           UUID           NOT NULL REFERENCES pool_batches (id) ON DELETE CASCADE,
    min_quantity      INTEGER        NOT NULL,
    max_quantity      INTEGER,
    factory_unit_cost NUMERIC(12, 4) NOT NULL,
    margin_rate       NUMERIC(6, 4)  NOT NULL DEFAULT 0,
    created_at        TIMESTAMPTZ    NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CONSTRAINT uq_pool_pricing_tiers_pool_min UNIQUE (pool_id, min_quantity),
    CONSTRAINT ck_pool_pricing_tiers_range CHECK (min_quantity >= 1 AND (max_quantity IS NULL OR max_quantity >= min_quantity)),
    CONSTRAINT ck_pool_pricing_tiers_amounts CHECK (factory_unit_cost > 0 AND margin_rate >= 0)
);

-- Append-only audit trail of every pool state transition.
CREATE TABLE pool_state_transitions (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    pool_id       UUID         NOT NULL REFERENCES pool_batches (id),
    from_status   VARCHAR(30),
    to_status     VARCHAR(30)  NOT NULL,
    actor_user_id UUID         REFERENCES users (id),
    reason        VARCHAR(500),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_pool_state_transitions_from CHECK (from_status IS NULL OR from_status IN (
        'OPEN', 'PENDING_FACTORY_APPROVAL', 'READY_TO_LOCK', 'LOCKED',
        'IN_PRODUCTION', 'COMPLETED', 'EXPIRED', 'CANCELLED')),
    CONSTRAINT ck_pool_state_transitions_to CHECK (to_status IN (
        'OPEN', 'PENDING_FACTORY_APPROVAL', 'READY_TO_LOCK', 'LOCKED',
        'IN_PRODUCTION', 'COMPLETED', 'EXPIRED', 'CANCELLED')),
    CONSTRAINT ck_pool_state_transitions_changed CHECK (from_status IS DISTINCT FROM to_status)
);
CREATE INDEX ix_pool_state_transitions_pool ON pool_state_transitions (pool_id, created_at);
