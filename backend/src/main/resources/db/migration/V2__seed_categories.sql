-- Categorias iniciais definidas no Redesign Help Aldeia (Aldeia dos Camarás / Camaragibe - PE)
INSERT INTO categories (name, slug, subtitle, is_active, display_order) VALUES
    ('Eletricista', 'eletricista', 'Instalações e reparos', TRUE, 1),
    ('Pintor',      'pintor',      'Paredes e fachadas',    TRUE, 2),
    ('Manicure',    'manicure',    'Mãos e pés',            TRUE, 3),
    ('Jardineiro',  'jardineiro',  'Jardins e hortas',      TRUE, 4),
    ('Encanador',   'encanador',   'Vazamentos e reparos',  TRUE, 5),
    ('Diarista',    'diarista',    'Limpeza da casa',       TRUE, 6)
ON CONFLICT (slug) DO NOTHING;
