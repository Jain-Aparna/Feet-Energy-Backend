# Fleet Energy Ingestion Engine

A high-scale backend system for ingesting and analyzing telemetry data from 10,000+ Smart Meters and EV Fleet devices.

## 🎯 Overview

This system handles **14.4 million records daily** from two independent data streams:
- **Smart Meters**: Report AC power consumption every 60 seconds
- **EV Vehicles**: Report DC power delivery and battery status every 60 seconds

### Key Features
- ✅ Polymorphic ingestion for two distinct telemetry types
- ✅ Hot/Cold data separation for optimal read/write performance
- ✅ Dual-write strategy (INSERT + UPSERT) for historical and real-time data
- ✅ Optimized analytical queries with proper indexing
- ✅ Efficiency calculation (AC consumed vs DC delivered)

---

## 🏗️ Architecture

### Data Flow
```
┌─────────────┐         ┌─────────────┐
│ Smart Meter │         │ EV Vehicle  │
│ (60s pulse) │         │ (60s pulse) │
└──────┬──────┘         └──────┬──────┘
       │                       │
       └───────┬───────────────┘
               ▼
    ┌──────────────────────┐
    │  Ingestion Layer     │
    │  (Validation + DTOs) │
    └──────────┬───────────┘
               │
        ┌──────┴──────┐
        ▼             ▼
   ┌────────┐   ┌─────────┐
   │ INSERT │   │ UPSERT  │
   │ History│   │ Status  │
   └────────┘   └─────────┘
        │             │
        ▼             ▼
   ┌─────────┐  ┌──────────┐
   │  COLD   │  │   HOT    │
   │  DATA   │  │   DATA   │
   └─────────┘  └──────────┘
```

### Hot vs Cold Data Strategy

#### **COLD Data (Historical Storage)**
- **Purpose**: Long-term audit trail and analytics
- **Strategy**: Append-only INSERT operations
- **Tables**: 
  - `meter_telemetry_history`
  - `vehicle_telemetry_history`
- **Optimization**: Indexed on `(device_id, timestamp)` for time-range queries

#### **HOT Data (Current Status)**
- **Purpose**: Fast dashboard access to latest values
- **Strategy**: UPSERT operations (INSERT or UPDATE)
- **Tables**:
  - `meter_current_status`
  - `vehicle_current_status`
- **Optimization**: Single row per device, keyed by device_id

### Why This Approach?

**Problem**: Scanning millions of rows to find "What's the current SoC of Vehicle X?" is inefficient.

**Solution**: 
1. **Historical Path**: Every reading → INSERT into history table
2. **Live Path**: Every reading → UPSERT into status table (overwrites previous)

This means:
- Analytics queries: Scan historical data with time-range indexes
- Dashboard queries: Single SELECT by primary key (instant)

---

## 💾 Database Schema

### Tables Overview

| Table | Type | Purpose | Write Pattern | Row Count (1 day) |
|-------|------|---------|---------------|-------------------|
| `meter_telemetry_history` | COLD | Historical meter data | INSERT only | ~14.4M |
| `vehicle_telemetry_history` | COLD | Historical vehicle data | INSERT only | ~14.4M |
| `meter_current_status` | HOT | Latest meter reading | UPSERT | ~10,000 |
| `vehicle_current_status` | HOT | Latest vehicle reading | UPSERT | ~10,000 |
| `vehicle_meter_mapping` | REF | Vehicle-to-meter correlation | Static | ~10,000 |

### Key Indexes

```sql
-- Fast time-range queries for analytics
CREATE INDEX idx_meter_history_meter_time 
  ON meter_telemetry_history(meter_id, timestamp DESC);

CREATE INDEX idx_vehicle_history_vehicle_time 
  ON vehicle_telemetry_history(vehicle_id, timestamp DESC);

-- Fast correlation lookups
CREATE INDEX idx_mapping_vehicle 
  ON vehicle_meter_mapping(vehicle_id);
```

### Data Correlation Strategy

Vehicles and meters are linked via `vehicle_meter_mapping` table:

```
Vehicle VEH-001 ─┐
Vehicle VEH-002 ─┼─> Meter MTR-001 (Facility FAC-NORTH)
                 │
Vehicle VEH-003 ─┴─> Meter MTR-002 (Facility FAC-SOUTH)
```

This allows analytics to:
1. Find which meter serves a vehicle
2. Sum AC consumed from meter
3. Sum DC delivered to vehicle
4. Calculate efficiency = (DC/AC) × 100

---

## 📡 API Endpoints
  https://www.postman.com/restless-shuttle-104571/workspace/fleet-energy-worspace/collection/28883764-452f3e7b-d0d9-4924-8ea0-411f068d9ae6?action=share&creator=28883764

### Ingestion Endpoints

#### 1. Ingest Meter Telemetry
```http
POST /v1/ingest/meter
Content-Type: application/json

{
  "meterId": "MTR-001",
  "kwhConsumedAc": 45.7823,
  "voltage": 230.5,
  "timestamp": "2024-02-09T10:30:00Z"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Meter telemetry ingested",
  "meterId": "MTR-001"
}
```

#### 2. Ingest Vehicle Telemetry
```http
POST /v1/ingest/vehicle
Content-Type: application/json

{
  "vehicleId": "VEH-001",
  "soc": 75.5,
  "kwhDeliveredDc": 38.2341,
  "batteryTemp": 28.3,
  "timestamp": "2024-02-09T10:30:00Z"
}
```

#### 3. Batch Ingestion
```http
POST /v1/ingest/meter/batch
Content-Type: application/json

[
  { "meterId": "MTR-001", "kwhConsumedAc": 45.78, ... },
  { "meterId": "MTR-002", "kwhConsumedAc": 52.13, ... }
]
```

### Analytics Endpoints

#### 1. Get 24-Hour Performance
```http
GET /v1/analytics/performance/VEH-001
GET /v1/analytics/performance/VEH-001?hours=48
```

**Response:**
```json
{
  "vehicleId": "VEH-001",
  "meterId": "MTR-001",
  "timeRange": {
    "start": "2024-02-08T10:30:00Z",
    "end": "2024-02-09T10:30:00Z",
    "hours": 24
  },
  "energyMetrics": {
    "totalAcConsumed": 456.7823,
    "totalDcDelivered": 389.4521,
    "energyLoss": 67.3302,
    "efficiencyRatio": 85.26
  },
  "batteryMetrics": {
    "avgBatteryTemp": "27.45"
  },
  "dataQuality": {
    "vehicleReadings": 1438,
    "expectedReadings": 1440
  }
}
```

#### 2. Get Current Status
```http
GET /v1/analytics/status/VEH-001
```

#### 3. Get Efficiency Trend
```http
GET /v1/analytics/trend/VEH-001?hours=24
```

---

## 🧪 Testing

### Run Basic Tests

```bash
# Install testing dependencies
npm install --save-dev axios ts-node

# Run test suite
npx ts-node test-ingestion.ts test
```

### Run Simulation

```bash
# 5-minute simulation (300 data points)
npx ts-node test-ingestion.ts simulate

# 10-minute simulation (600 data points)
npx ts-node test-ingestion.ts simulate 10
```

---

## ⚡ Performance Considerations

### Handling 14.4M Daily Records

**Calculation:**
- 10,000 devices × 1,440 minutes/day = 14,400,000 records/day
- 2 streams (meter + vehicle) = ~28.8M total writes/day

### Optimization Strategies

#### 1. **Index Strategy**
```sql
-- Composite index for time-range queries
CREATE INDEX idx_vehicle_history_vehicle_time 
  ON vehicle_telemetry_history(vehicle_id, timestamp DESC);
```

**Why?** This allows queries like "Get last 24 hours for VEH-001" to use index seek instead of full table scan.

![alt text](image.png)
**Query Plan:**
```
Index Seek on idx_vehicle_history_vehicle_time
  → Filter: vehicle_id = 'VEH-001' AND timestamp >= '2024-02-08'
  → Rows scanned: ~1,440 (not 14.4M!)
```

#### 2. **Hot Data Separation**

Without status table:
```sql
-- BAD: Scans 14.4M rows
SELECT * FROM vehicle_telemetry_history 
WHERE vehicle_id = 'VEH-001' 
ORDER BY timestamp DESC 
LIMIT 1;
```

With status table:
```sql
-- GOOD: Direct primary key lookup
SELECT * FROM vehicle_current_status 
WHERE vehicle_id = 'VEH-001';
```

#### 3. **Batch Processing**

For high-throughput scenarios, use batch endpoints:
```typescript
// Batch insert (single transaction)
await vehicleHistoryRepo.insert(arrayOf1000Records);
```

Benefits:
- Fewer database round trips
- Single transaction overhead
- Better network utilization

#### 4. **Partitioning (Future Enhancement)**

For production scale, consider table partitioning:
```sql
-- Partition by month
CREATE TABLE vehicle_telemetry_history_2024_02 
  PARTITION OF vehicle_telemetry_history
  FOR VALUES FROM ('2024-02-01') TO ('2024-03-01');
```

---

## 📊 Data Correlation Logic

### How Efficiency is Calculated

1. **Find Meter**: Query `vehicle_meter_mapping` to get meterId for vehicleId
2. **Sum AC**: Aggregate `kwh_consumed_ac` from `meter_telemetry_history`
3. **Sum DC**: Aggregate `kwh_delivered_dc` from `vehicle_telemetry_history`
4. **Calculate**: `Efficiency = (Total DC / Total AC) × 100`

### Example:

```
Vehicle VEH-001 → Meter MTR-001

Time Window: Last 24 hours
─────────────────────────────────────
Meter MTR-001 consumed: 100.0 kWh AC
Vehicle VEH-001 received: 85.0 kWh DC
─────────────────────────────────────
Efficiency: (85.0 / 100.0) × 100 = 85%
Energy Loss: 100.0 - 85.0 = 15.0 kWh
```

**Interpretation:**
- 85% efficiency = Normal (conversion loss due to heat)
- <80% efficiency = Potential hardware fault or energy leakage
- >95% efficiency = Measurement error (physically impossible)

---

## Performance Testing

### Application Performance Test (All Platforms)
```bash
npm run perf:test
```

### Requirements
- Docker Desktop must be running
- Database container must be healthy
- At least some data in the database (run `npm run simulate 1` first)


**Built with:** NestJS, TypeORM, PostgreSQL, Docker