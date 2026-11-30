-- Phase 02 / V3: factories and their production capabilities

CREATE TABLE factories (
    id                          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name                        VARCHAR(150) NOT NULL,
    legal_name                  VARCHAR(200),
    tax_id                      VARCHAR(50),
    contact_email               VARCHAR(255) NOT NULL,
    contact_phone               VARCHAR(30),
    address_line                VARCHAR(255),
    city                        VARCHAR(100),
    country_code                VARCHAR(2)   NOT NULL DEFAULT 'TN',
    verification_status         VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    verified_at                 TIMESTAMPTZ,
    supports_multiple_artworks  BOOLEAN      NOT NULL DEFAULT FALSE,
    max_artworks_per_batch      INTEGER,
    setup_constraints           TEXT,
    created_at                  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_factories_name_not_blank CHECK (btrim(name) <> ''),
    CONSTRAINT ck_factories_verification CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED')),
    CONSTRAINT ck_factories_verified_at CHECK (verification_status <> 'VERIFIED' OR verified_at IS NOT NULL),
    CONSTRAINT ck_factories_max_artworks CHECK (max_artworks_per_batch IS NULL OR max_artworks_per_batch >= 1),
    CONSTRAINT ck_factories_single_artwork CHECK (supports_multiple_artworks OR max_artworks_per_batch IS NULL OR max_artworks_per_batch = 1)
);
CREATE UNIQUE INDEX uq_factories_tax_id ON factories (tax_id) WHERE tax_id IS NOT NULL;

-- Links FACTORY_MANAGER users to the factory they manage (factory-level isolation).
CREATE TABLE factory_members (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    factory_id UUID        NOT NULL REFERENCES factories (id),
    user_id    UUID        NOT NULL REFERENCES users (id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_factory_members_factory_user UNIQUE (factory_id, user_id)
);
CREATE INDEX ix_factory_members_user ON factory_members (user_id);

-- One capability row per (factory, product type): quantity and size ranges.
CREATE TABLE factory_capabilities (
    id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    factory_id    UUID          NOT NULL REFERENCES factories (id) ON DELETE CASCADE,
    product_type  VARCHAR(30)   NOT NULL,
    min_quantity  INTEGER       NOT NULL,
    max_quantity  INTEGER       NOT NULL,
    min_width_mm  NUMERIC(8, 2),
    max_width_mm  NUMERIC(8, 2),
    min_height_mm NUMERIC(8, 2),
    max_height_mm NUMERIC(8, 2),
    notes         TEXT,
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT uq_factory_capabilities_factory_type UNIQUE (factory_id, product_type),
    CONSTRAINT ck_factory_capabilities_type CHECK (product_type IN ('LABEL', 'PAPER_BAG', 'CARDBOARD_PACKAGING', 'PRODUCT_BOX', 'OTHER')),
    CONSTRAINT ck_factory_capabilities_qty CHECK (min_quantity >= 1 AND max_quantity >= min_quantity),
    CONSTRAINT ck_factory_capabilities_width CHECK (
        (min_width_mm IS NULL OR min_width_mm > 0)
        AND (max_width_mm IS NULL OR min_width_mm IS NULL OR max_width_mm >= min_width_mm)),
    CONSTRAINT ck_factory_capabilities_height CHECK (
        (min_height_mm IS NULL OR min_height_mm > 0)
        AND (max_height_mm IS NULL OR min_height_mm IS NULL OR max_height_mm >= min_height_mm))
);

-- Supported materials, printing technologies, finishes, adhesives and cutting types.
CREATE TABLE factory_capability_options (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    capability_id UUID         NOT NULL REFERENCES factory_capabilities (id) ON DELETE CASCADE,
    option_type   VARCHAR(30)  NOT NULL,
    option_value  VARCHAR(100) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_factory_capability_options UNIQUE (capability_id, option_type, option_value),
    CONSTRAINT ck_factory_capability_options_type CHECK (option_type IN ('MATERIAL', 'PRINTING_TECHNOLOGY', 'FINISH', 'ADHESIVE_TYPE', 'CUTTING_TYPE')),
    CONSTRAINT ck_factory_capability_options_value CHECK (option_value = upper(btrim(option_value)) AND option_value <> '')
);
