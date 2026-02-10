-- Fleet Energy Ingestion Database Schema

-- ============================================
-- COLD DATA (Historical - Insert Only)
-- ============================================

-- Meter Historical Telemetry
CREATE TABLE meter_telemetry_history (
    id SERIAL PRIMARY KEY,
    meter_id VARCHAR(100) NOT NULL,
    kwh_consumed_ac DECIMAL(10, 4) NOT NULL,
    voltage DECIMAL(6, 2) NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for fast time-range queries
CREATE INDEX idx_meter_history_meter_time ON meter_telemetry_history(meter_id, timestamp DESC);
CREATE INDEX idx_meter_history_timestamp ON meter_telemetry_history(timestamp DESC);

-- Vehicle Historical Telemetry
CREATE TABLE vehicle_telemetry_history (
    id SERIAL PRIMARY KEY,
    vehicle_id VARCHAR(100) NOT NULL,
    soc DECIMAL(5, 2) NOT NULL, -- State of Charge (0-100%)
    kwh_delivered_dc DECIMAL(10, 4) NOT NULL,
    battery_temp DECIMAL(5, 2) NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for fast time-range queries
CREATE INDEX idx_vehicle_history_vehicle_time ON vehicle_telemetry_history(vehicle_id, timestamp DESC);
CREATE INDEX idx_vehicle_history_timestamp ON vehicle_telemetry_history(timestamp DESC);

-- ============================================
-- HOT DATA (Current Status - Upsert)
-- ============================================

-- Meter Current Status
CREATE TABLE meter_current_status (
    meter_id VARCHAR(100) PRIMARY KEY,
    kwh_consumed_ac DECIMAL(10, 4) NOT NULL,
    voltage DECIMAL(6, 2) NOT NULL,
    last_seen TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Vehicle Current Status
CREATE TABLE vehicle_current_status (
    vehicle_id VARCHAR(100) PRIMARY KEY,
    soc DECIMAL(5, 2) NOT NULL,
    kwh_delivered_dc DECIMAL(10, 4) NOT NULL,
    battery_temp DECIMAL(5, 2) NOT NULL,
    last_seen TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- MAPPING TABLE (For Correlation)
-- ============================================

-- Maps vehicles to their charging meters
CREATE TABLE vehicle_meter_mapping (
    id SERIAL PRIMARY KEY,
    vehicle_id VARCHAR(100) NOT NULL,
    meter_id VARCHAR(100) NOT NULL,
    facility_id VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(vehicle_id, meter_id)
);

CREATE INDEX idx_mapping_vehicle ON vehicle_meter_mapping(vehicle_id);
CREATE INDEX idx_mapping_meter ON vehicle_meter_mapping(meter_id);

-- ============================================
-- SAMPLE DATA FOR TESTING
-- ============================================

-- Insert sample mappings
INSERT INTO vehicle_meter_mapping (vehicle_id, meter_id, facility_id) VALUES
('VEH-001', 'MTR-001', 'FAC-NORTH'),
('VEH-002', 'MTR-001', 'FAC-NORTH'),
('VEH-003', 'MTR-002', 'FAC-SOUTH'),
('VEH-004', 'MTR-002', 'FAC-SOUTH'),
('VEH-005', 'MTR-003', 'FAC-WEST');

-- ============================================
-- PERFORMANCE VIEWS (Optional)
-- ============================================

-- View for quick analytics
CREATE OR REPLACE VIEW vehicle_performance_summary AS
SELECT 
    v.vehicle_id,
    v.meter_id,
    DATE(vh.timestamp) as date,
    COUNT(*) as reading_count,
    AVG(vh.soc) as avg_soc,
    AVG(vh.battery_temp) as avg_battery_temp,
    SUM(vh.kwh_delivered_dc) as total_dc_delivered
FROM vehicle_telemetry_history vh
JOIN vehicle_meter_mapping v ON vh.vehicle_id = v.vehicle_id
GROUP BY v.vehicle_id, v.meter_id, DATE(vh.timestamp);

COMMENT ON TABLE meter_telemetry_history IS 'Append-only historical data from smart meters';
COMMENT ON TABLE vehicle_telemetry_history IS 'Append-only historical data from EVs';
COMMENT ON TABLE meter_current_status IS 'Latest status snapshot for each meter';
COMMENT ON TABLE vehicle_current_status IS 'Latest status snapshot for each vehicle';