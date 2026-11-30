-- Phase 02 / V2: identity and brands

CREATE TABLE users (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(150) NOT NULL,
    phone         VARCHAR(30),
    platform_role VARCHAR(30)  NOT NULL DEFAULT 'BUSINESS_USER',
    enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_users_email_normalized CHECK (email = lower(btrim(email)) AND email <> ''),
    CONSTRAINT ck_users_platform_role CHECK (platform_role IN ('BUSINESS_USER', 'FACTORY_MANAGER', 'ADMIN'))
);
CREATE UNIQUE INDEX uq_users_email ON users (email);

CREATE TABLE brands (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name          VARCHAR(150) NOT NULL,
    legal_name    VARCHAR(200),
    tax_id        VARCHAR(50),
    contact_email VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(30),
    address_line  VARCHAR(255),
    city          VARCHAR(100),
    country_code  VARCHAR(2)   NOT NULL DEFAULT 'TN',
    status        VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_brands_name_not_blank CHECK (btrim(name) <> ''),
    CONSTRAINT ck_brands_status CHECK (status IN ('ACTIVE', 'SUSPENDED'))
);
CREATE UNIQUE INDEX uq_brands_tax_id ON brands (tax_id) WHERE tax_id IS NOT NULL;

-- A user can belong to several brands; the role is per brand.
CREATE TABLE brand_members (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id   UUID        NOT NULL REFERENCES brands (id),
    user_id    UUID        NOT NULL REFERENCES users (id),
    role       VARCHAR(30) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_brand_members_brand_user UNIQUE (brand_id, user_id),
    CONSTRAINT ck_brand_members_role CHECK (role IN ('BUSINESS_OWNER', 'BUSINESS_MEMBER'))
);
CREATE INDEX ix_brand_members_user ON brand_members (user_id);
