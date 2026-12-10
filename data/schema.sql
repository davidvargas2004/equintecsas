BEGIN;

CREATE TABLE IF NOT EXISTS production_stages (
    stage_index SMALLINT PRIMARY KEY CHECK (stage_index BETWEEN 0 AND 5),
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clients (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL UNIQUE CHECK (BTRIM(name) <> ''),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY CHECK (BTRIM(id) <> ''),
    name TEXT NOT NULL CHECK (BTRIM(name) <> ''),
    client_id BIGINT NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    current_stage_index SMALLINT NOT NULL REFERENCES production_stages(stage_index),
    delivery_date DATE,
    status TEXT NOT NULL DEFAULT 'in_progress'
        CHECK (status IN ('planned', 'in_progress', 'completed', 'cancelled')),
    contract_value NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (contract_value >= 0),
    advance_paid NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (advance_paid >= 0),
    expected_advance_pct NUMERIC(5, 2) NOT NULL DEFAULT 0
        CHECK (expected_advance_pct BETWEEN 0 AND 100),
    budget NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (budget >= 0),
    labor_cost NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (labor_cost >= 0),
    assembly_code TEXT NOT NULL UNIQUE CHECK (BTRIM(assembly_code) <> ''),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_stage_history (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
    stage_index SMALLINT NOT NULL REFERENCES production_stages(stage_index),
    started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ,
    notes TEXT,
    recorded_by TEXT CHECK (recorded_by IS NULL OR BTRIM(recorded_by) <> ''),
    CHECK (completed_at IS NULL OR completed_at >= started_at)
);

CREATE TABLE IF NOT EXISTS inventory_items (
    id TEXT PRIMARY KEY CHECK (BTRIM(id) <> ''),
    code TEXT NOT NULL UNIQUE CHECK (BTRIM(code) <> ''),
    name TEXT NOT NULL CHECK (BTRIM(name) <> ''),
    item_type TEXT NOT NULL DEFAULT 'material'
        CHECK (item_type IN ('material', 'tool')),
    unit TEXT NOT NULL CHECK (BTRIM(unit) <> ''),
    stock NUMERIC(14, 3) NOT NULL DEFAULT 0 CHECK (stock >= 0),
    min_stock NUMERIC(14, 3) NOT NULL DEFAULT 0 CHECK (min_stock >= 0),
    unit_cost NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assembly_notes (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    project_id TEXT NOT NULL UNIQUE REFERENCES projects(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('draft', 'active', 'closed')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assembly_note_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    assembly_note_id BIGINT NOT NULL REFERENCES assembly_notes(id) ON DELETE CASCADE,
    inventory_item_id TEXT NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    quantity NUMERIC(14, 3) NOT NULL CHECK (quantity > 0),
    unit_cost NUMERIC(14, 2) NOT NULL CHECK (unit_cost >= 0),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory_movements (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    inventory_item_id TEXT NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    project_id TEXT REFERENCES projects(id) ON DELETE RESTRICT,
    movement_type TEXT NOT NULL
        CHECK (movement_type IN ('entry', 'exit', 'loan', 'return', 'adjustment_in', 'adjustment_out')),
    quantity NUMERIC(14, 3) NOT NULL CHECK (quantity > 0),
    unit_cost NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
    reference TEXT,
    actor TEXT NOT NULL CHECK (BTRIM(actor) <> ''),
    recipient TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (movement_type NOT IN ('loan', 'return') OR NULLIF(BTRIM(recipient), '') IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS activities (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
    actor TEXT NOT NULL CHECK (BTRIM(actor) <> ''),
    tag TEXT NOT NULL CHECK (BTRIM(tag) <> ''),
    description TEXT NOT NULL CHECK (BTRIM(description) <> ''),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS projects_client_id_idx ON projects(client_id);
CREATE INDEX IF NOT EXISTS projects_stage_status_idx ON projects(current_stage_index, status);
CREATE INDEX IF NOT EXISTS projects_delivery_date_idx ON projects(delivery_date)
    WHERE status IN ('planned', 'in_progress');
CREATE INDEX IF NOT EXISTS inventory_items_active_idx ON inventory_items(code)
    WHERE active;
CREATE INDEX IF NOT EXISTS inventory_movements_item_created_idx
    ON inventory_movements(inventory_item_id, created_at DESC);
CREATE INDEX IF NOT EXISTS inventory_movements_project_created_idx
    ON inventory_movements(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS project_stage_history_project_idx
    ON project_stage_history(project_id, started_at DESC);
CREATE INDEX IF NOT EXISTS activities_created_idx ON activities(created_at DESC);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS clients_set_updated_at ON clients;
CREATE TRIGGER clients_set_updated_at
    BEFORE UPDATE ON clients
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS projects_set_updated_at ON projects;
CREATE TRIGGER projects_set_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS inventory_items_set_updated_at ON inventory_items;
CREATE TRIGGER inventory_items_set_updated_at
    BEFORE UPDATE ON inventory_items
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS assembly_notes_set_updated_at ON assembly_notes;
CREATE TRIGGER assembly_notes_set_updated_at
    BEFORE UPDATE ON assembly_notes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE OR REPLACE FUNCTION apply_inventory_movement()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    stock_delta NUMERIC(14, 3);
BEGIN
    stock_delta := CASE
        WHEN NEW.movement_type IN ('entry', 'return', 'adjustment_in') THEN NEW.quantity
        ELSE -NEW.quantity
    END;

    UPDATE inventory_items
    SET stock = stock + stock_delta,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.inventory_item_id
      AND stock + stock_delta >= 0
      AND (
          NEW.movement_type NOT IN ('loan', 'return')
          OR item_type = 'tool'
      );

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'No se pudo registrar el movimiento: artículo inexistente, stock insuficiente o préstamo/devolución de un artículo que no es herramienta (id=%).',
            NEW.inventory_item_id;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER inventory_movements_apply_stock
    BEFORE INSERT ON inventory_movements
    FOR EACH ROW EXECUTE FUNCTION apply_inventory_movement();

CREATE OR REPLACE FUNCTION prevent_inventory_movement_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION
        'Los movimientos de inventario son inmutables; registra un movimiento de corrección en lugar de modificarlos o eliminarlos.';
END;
$$;

CREATE TRIGGER inventory_movements_immutable
    BEFORE UPDATE OR DELETE ON inventory_movements
    FOR EACH ROW EXECUTE FUNCTION prevent_inventory_movement_changes();

INSERT INTO production_stages (stage_index, name)
VALUES
    (0, 'Diseño e Ingeniería'),
    (1, 'Corte y Doblez'),
    (2, 'Soldadura y Estructura'),
    (3, 'Pintura y Acabados'),
    (4, 'Montaje Industrial'),
    (5, 'Pruebas y Entrega')
ON CONFLICT (stage_index) DO NOTHING;

COMMIT;
