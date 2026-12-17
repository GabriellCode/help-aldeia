-- ============================================================================
-- Help Aldeia — Suporte a Autenticação Social (Google e Apple)
-- ============================================================================

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(20) NOT NULL DEFAULT 'LOCAL',
    ADD COLUMN IF NOT EXISTS provider_subject VARCHAR(255);

ALTER TABLE users
    DROP CONSTRAINT IF EXISTS chk_users_auth_provider;

ALTER TABLE users
    ADD CONSTRAINT chk_users_auth_provider CHECK (auth_provider IN ('LOCAL', 'GOOGLE', 'APPLE'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_provider_subject
    ON users (auth_provider, provider_subject)
    WHERE provider_subject IS NOT NULL;
