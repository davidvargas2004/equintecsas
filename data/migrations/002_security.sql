CREATE TABLE IF NOT EXISTS users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL CHECK (BTRIM(name) <> ''),
    email TEXT NOT NULL UNIQUE CHECK (BTRIM(email) <> ''),
    password_hash TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS roles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL UNIQUE CHECK (BTRIM(name) <> ''),
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS permissions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code TEXT NOT NULL UNIQUE CHECK (BTRIM(code) <> ''),
    module TEXT NOT NULL CHECK (BTRIM(module) <> ''),
    action TEXT NOT NULL CHECK (BTRIM(action) <> ''),
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_roles (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id BIGINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    replaced_by_hash TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (expires_at > created_at)
);

CREATE TABLE IF NOT EXISTS audit_events (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL CHECK (BTRIM(action) <> ''),
    entity_type TEXT NOT NULL CHECK (BTRIM(entity_type) <> ''),
    entity_id TEXT,
    summary TEXT NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DROP TRIGGER IF EXISTS users_set_updated_at ON users;
CREATE TRIGGER users_set_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS roles_set_updated_at ON roles;
CREATE TRIGGER roles_set_updated_at
    BEFORE UPDATE ON roles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

INSERT INTO roles (name, description) VALUES
    ('Administrador', 'Administración total del ERP'),
    ('Gerencia', 'Consulta gerencial y aprobaciones'),
    ('Comercial', 'Clientes, cotizaciones y proyectos'),
    ('Ingeniería', 'Documentos técnicos y listas de materiales'),
    ('Producción', 'Órdenes y operaciones de planta'),
    ('Almacén', 'Inventario, movimientos y herramientas'),
    ('Compras', 'Proveedores y órdenes de compra'),
    ('Calidad', 'Inspecciones y no conformidades'),
    ('Mantenimiento', 'Equipos y órdenes de mantenimiento'),
    ('Finanzas', 'Pagos, cuentas y costos')
ON CONFLICT (name) DO NOTHING;

INSERT INTO permissions (code, module, action, description) VALUES
    ('users.manage', 'users', 'manage', 'Administrar usuarios'),
    ('roles.manage', 'roles', 'manage', 'Administrar roles y permisos'),
    ('audit.read', 'audit', 'read', 'Consultar auditoría'),
    ('clients.manage', 'clients', 'manage', 'Administrar clientes'),
    ('suppliers.manage', 'suppliers', 'manage', 'Administrar proveedores'),
    ('projects.manage', 'projects', 'manage', 'Administrar proyectos'),
    ('projects.read', 'projects', 'read', 'Consultar proyectos'),
    ('inventory.manage', 'inventory', 'manage', 'Administrar inventario'),
    ('inventory.read', 'inventory', 'read', 'Consultar inventario'),
    ('purchasing.manage', 'purchasing', 'manage', 'Administrar compras'),
    ('production.manage', 'production', 'manage', 'Administrar producción'),
    ('quality.manage', 'quality', 'manage', 'Administrar calidad'),
    ('maintenance.manage', 'maintenance', 'manage', 'Administrar mantenimiento'),
    ('finance.manage', 'finance', 'manage', 'Administrar finanzas')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'Administrador'
ON CONFLICT DO NOTHING;
