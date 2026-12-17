-- ============================================================================
-- Help Aldeia — Assinaturas de Prestadores/Usuários e Telemetria de Acessos
-- ============================================================================

-- 1. Campos de acompanhamento de acesso na tabela de usuários
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS last_access_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS login_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS last_ip VARCHAR(64);

-- 2. Assinaturas (1 registro por usuário/prestador, gerenciado pelo painel admin)
CREATE TABLE IF NOT EXISTS subscriptions (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    status            VARCHAR(20)  NOT NULL DEFAULT 'NONE',
    plan_code         VARCHAR(40)  NOT NULL DEFAULT 'NONE',
    plan_name         VARCHAR(120) NOT NULL DEFAULT 'Sem assinatura',
    monthly_price     NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (monthly_price >= 0),
    billing_cycle     VARCHAR(20)  NOT NULL DEFAULT 'NONE',
    payment_method    VARCHAR(30)  NOT NULL DEFAULT 'NONE',
    billing_location  VARCHAR(180),
    started_at        TIMESTAMPTZ,
    next_billing_at   TIMESTAMPTZ,
    last_payment_at   TIMESTAMPTZ,
    canceled_at       TIMESTAMPTZ,
    notes             TEXT,
    updated_by        UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_subscriptions_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'CANCELED', 'OVERDUE', 'NONE')),
    CONSTRAINT chk_subscriptions_billing_cycle CHECK (billing_cycle IN ('NONE', 'MONTHLY', 'QUARTERLY', 'SEMIANNUAL', 'ANNUAL')),
    CONSTRAINT chk_subscriptions_payment_method CHECK (payment_method IN ('NONE', 'PIX', 'CREDIT_CARD', 'DEBIT_CARD', 'BOLETO', 'BANK_TRANSFER', 'CASH'))
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions (status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan_code ON subscriptions (plan_code);
CREATE INDEX IF NOT EXISTS idx_subscriptions_payment_method ON subscriptions (payment_method);

-- 3. Logs de acessos e eventos administrativos / de uso da plataforma
CREATE TABLE IF NOT EXISTS access_logs (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID REFERENCES users(id) ON DELETE SET NULL,
    user_name      VARCHAR(150),
    user_email     VARCHAR(180),
    user_role      VARCHAR(20),
    event_type     VARCHAR(40) NOT NULL,
    path           VARCHAR(255),
    ip_address     VARCHAR(64),
    user_agent     VARCHAR(300),
    device_type    VARCHAR(30) NOT NULL DEFAULT 'UNKNOWN',
    location_hint  VARCHAR(150),
    details        TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_access_logs_created_at ON access_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_access_logs_user_id ON access_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_access_logs_event_type ON access_logs (event_type);
