-- ============================================================================
-- Help Aldeia — Schema Inicial (PostgreSQL 16 + PostGIS)
-- Cobre todas as entidades do MVP, integridade referencial ACID e busca espacial.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Contas de usuários (autenticação e permissões)
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(150) NOT NULL,
    email           VARCHAR(180) UNIQUE,
    phone           VARCHAR(30)  UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(20)  NOT NULL DEFAULT 'CLIENT', -- CLIENT, PROVIDER, ADMIN
    status          VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, SUSPENDED, DELETED
    contact_verified BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_users_contact CHECK (email IS NOT NULL OR phone IS NOT NULL),
    CONSTRAINT chk_users_role CHECK (role IN ('CLIENT', 'PROVIDER', 'ADMIN')),
    CONSTRAINT chk_users_status CHECK (status IN ('ACTIVE', 'SUSPENDED', 'DELETED'))
);

-- 2. Perfis públicos (vitrine do prestador e dados públicos do cliente)
-- Nota de privacidade (LGPD): não expõe endereço residencial exato nem telefone automaticamente.
CREATE TABLE profiles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    profile_type    VARCHAR(20)  NOT NULL, -- CLIENT, PROVIDER, BOTH
    display_name    VARCHAR(150) NOT NULL,
    avatar_url      TEXT,
    cover_url       TEXT,
    description     TEXT,
    city            VARCHAR(120) NOT NULL DEFAULT 'Camaragibe, PE',
    region          VARCHAR(150) DEFAULT 'Aldeia dos Camarás',
    service_area    VARCHAR(255),
    working_hours   VARCHAR(255),
    location        GEOGRAPHY(Point, 4326),
    is_published    BOOLEAN      NOT NULL DEFAULT FALSE,
    profile_views   INTEGER      NOT NULL DEFAULT 0,
    contact_clicks  INTEGER      NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_profiles_type CHECK (profile_type IN ('CLIENT', 'PROVIDER', 'BOTH'))
);

CREATE INDEX idx_profiles_city ON profiles (city);
CREATE INDEX idx_profiles_published ON profiles (is_published) WHERE is_published = TRUE;
CREATE INDEX idx_profiles_location_gist ON profiles USING GIST (location);

-- 3. Categorias de serviços
CREATE TABLE categories (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(100) NOT NULL UNIQUE,
    slug            VARCHAR(120) NOT NULL UNIQUE,
    subtitle        VARCHAR(160),
    parent_id       UUID REFERENCES categories(id) ON DELETE SET NULL,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    display_order   INTEGER      NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 4. Catálogo de serviços oferecidos pelo prestador
CREATE TABLE services (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    category_id         UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    title               VARCHAR(160) NOT NULL,
    description         TEXT,
    average_price       NUMERIC(10, 2) NOT NULL CHECK (average_price >= 0),
    price_unit          VARCHAR(40)  DEFAULT 'serviço', -- ex: m², hora, diária, serviço
    estimated_duration  VARCHAR(80),
    status              VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, PAUSED, DELETED
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_services_status CHECK (status IN ('ACTIVE', 'PAUSED', 'DELETED'))
);

CREATE INDEX idx_services_provider ON services (provider_id);
CREATE INDEX idx_services_category ON services (category_id);
CREATE INDEX idx_services_price ON services (average_price);

-- 5. Portfólio fotográfico e vídeos (incluindo antes e depois)
CREATE TABLE portfolio_items (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    file_url              TEXT NOT NULL,
    media_type            VARCHAR(20) NOT NULL DEFAULT 'IMAGE', -- IMAGE, VIDEO
    caption               VARCHAR(255),
    is_before_after       BOOLEAN     NOT NULL DEFAULT FALSE,
    authorized_by_client  BOOLEAN     NOT NULL DEFAULT TRUE,
    display_order         INTEGER     NOT NULL DEFAULT 0,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_portfolio_media_type CHECK (media_type IN ('IMAGE', 'VIDEO'))
);

CREATE INDEX idx_portfolio_provider ON portfolio_items (provider_id);

-- 6. Favoritos privados do cliente (combinação única cliente/prestador)
CREATE TABLE favorites (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_favorites_client_provider UNIQUE (client_id, provider_id)
);

CREATE INDEX idx_favorites_client ON favorites (client_id);

-- 7. Conversas de chat entre cliente e prestador
CREATE TABLE conversations (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    status      VARCHAR(20) NOT NULL DEFAULT 'OPEN', -- OPEN, BLOCKED, ARCHIVED
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_conversations_participants UNIQUE (client_id, provider_id),
    CONSTRAINT chk_conversations_status CHECK (status IN ('OPEN', 'BLOCKED', 'ARCHIVED'))
);

CREATE INDEX idx_conversations_client ON conversations (client_id);
CREATE INDEX idx_conversations_provider ON conversations (provider_id);

-- 8. Mensagens do chat
CREATE TABLE messages (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content         TEXT NOT NULL,
    sent_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read_at         TIMESTAMPTZ
);

CREATE INDEX idx_messages_conversation_sent ON messages (conversation_id, sent_at DESC);

-- 9. Registros de atendimento (validação de conclusão antes da avaliação)
CREATE TABLE service_records (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id       UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    client_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    service_title         VARCHAR(160),
    status                VARCHAR(30) NOT NULL DEFAULT 'PENDING_CONFIRMATION', -- PENDING_CONFIRMATION, COMPLETED, CANCELLED
    client_confirmed_at   TIMESTAMPTZ,
    provider_confirmed_at TIMESTAMPTZ,
    completed_at          TIMESTAMPTZ,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_service_records_status CHECK (status IN ('PENDING_CONFIRMATION', 'COMPLETED', 'CANCELLED'))
);

CREATE INDEX idx_service_records_client ON service_records (client_id);
CREATE INDEX idx_service_records_provider ON service_records (provider_id);

-- 10. Avaliações (ACID: obrigatoriamente 1 avaliação por atendimento concluído)
CREATE TABLE reviews (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_record_id UUID NOT NULL UNIQUE REFERENCES service_records(id) ON DELETE RESTRICT,
    client_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    rating            SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment           TEXT,
    provider_reply    TEXT,
    replied_at        TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reviews_provider ON reviews (provider_id);

-- 11. Denúncias e fila de moderação (Equipe Help)
CREATE TABLE reports (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_type      VARCHAR(20) NOT NULL, -- PROFILE, REVIEW, MESSAGE, PORTFOLIO
    target_id        UUID NOT NULL,
    reason           VARCHAR(160) NOT NULL,
    details          TEXT,
    status           VARCHAR(20) NOT NULL DEFAULT 'OPEN', -- OPEN, IN_REVIEW, RESOLVED, DISMISSED
    moderator_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    resolution_notes TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at      TIMESTAMPTZ,
    CONSTRAINT chk_reports_target_type CHECK (target_type IN ('PROFILE', 'REVIEW', 'MESSAGE', 'PORTFOLIO')),
    CONSTRAINT chk_reports_status CHECK (status IN ('OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'))
);

CREATE INDEX idx_reports_status ON reports (status);
