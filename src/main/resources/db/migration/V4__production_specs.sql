-- Phase 02 / V4: production specifications
-- A spec is an immutable value object. One row per distinct normalized spec (unique spec_hash).
-- The hash is a candidate-matching key only; it is NOT proof of factory compatibility.

CREATE TABLE production_specs (
    id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    product_type        VARCHAR(30)   NOT NULL,
    material            VARCHAR(100)  NOT NULL,
    width_mm            NUMERIC(8, 2) NOT NULL,
    height_mm           NUMERIC(8, 2) NOT NULL,
    depth_mm            NUMERIC(8, 2),
    thickness_mm        NUMERIC(6, 3),
    printing_technology VARCHAR(50)   NOT NULL,
    finish              VARCHAR(50)   NOT NULL,
    adhesive_type       VARCHAR(50),
    cutting_type        VARCHAR(50),
    color_requirements  VARCHAR(200),
    attributes          JSONB         NOT NULL DEFAULT '{}'::jsonb,
    spec_hash           VARCHAR(64)   NOT NULL,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT uq_production_specs_hash UNIQUE (spec_hash),
    CONSTRAINT ck_production_specs_type CHECK (product_type IN ('LABEL', 'PAPER_BAG', 'CARDBOARD_PACKAGING', 'PRODUCT_BOX', 'OTHER')),
    CONSTRAINT ck_production_specs_dimensions CHECK (
        width_mm > 0 AND height_mm > 0
        AND (depth_mm IS NULL OR depth_mm > 0)
        AND (thickness_mm IS NULL OR thickness_mm > 0)),
    CONSTRAINT ck_production_specs_hash CHECK (spec_hash ~ '^[0-9a-f]{64}$')
);
CREATE INDEX ix_production_specs_type_material ON production_specs (product_type, material);

-- Enforce immutability in the database, not just in application code.
CREATE FUNCTION prevent_production_spec_update() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'production_specs rows are immutable (id=%)', OLD.id
        USING ERRCODE = 'integrity_constraint_violation';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_production_specs_immutable
    BEFORE UPDATE ON production_specs
    FOR EACH ROW EXECUTE FUNCTION prevent_production_spec_update();
