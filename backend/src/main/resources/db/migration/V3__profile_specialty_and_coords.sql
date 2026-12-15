-- Adiciona especialidade e coordenadas decimais sincronizáveis com PostGIS
ALTER TABLE profiles
    ADD COLUMN IF NOT EXISTS specialty VARCHAR(140),
    ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- Atualiza automaticamente o ponto PostGIS quando latitude e longitude são informadas
CREATE OR REPLACE FUNCTION sync_profile_location() RETURNS TRIGGER AS $$
BEGIN
    IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
        NEW.location := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_sync_location ON profiles;
CREATE TRIGGER trg_profiles_sync_location
    BEFORE INSERT OR UPDATE OF latitude, longitude ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION sync_profile_location();
