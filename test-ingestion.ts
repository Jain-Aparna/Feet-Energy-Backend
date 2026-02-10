import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

// Generate random data
function generateMeterData(meterId: string) {
  return {
    meterId,
    kwhConsumedAc: parseFloat((Math.random() * 100).toFixed(4)),
    voltage: parseFloat((220 + Math.random() * 20).toFixed(2)),
    timestamp: new Date().toISOString(),
  };
}

function generateVehicleData(vehicleId: string) {
  return {
    vehicleId,
    soc: parseFloat((Math.random() * 100).toFixed(2)),
    kwhDeliveredDc: parseFloat((Math.random() * 85).toFixed(4)), // DC is lower than AC
    batteryTemp: parseFloat((20 + Math.random() * 15).toFixed(2)),
    timestamp: new Date().toISOString(),
  };
}

async function testIngestion() {
  console.log('Testing Fleet Energy Ingestion Engine\n');

  try {
    // Test 1: Ingest Meter Data
    console.log('Testing Meter Ingestion...');
    const meterData = generateMeterData('MTR-001');
    const meterResponse = await axios.post(`${BASE_URL}/v1/ingest/meter`, meterData);
    console.log('Meter ingested:', meterResponse.data);

    // Test 2: Ingest Vehicle Data
    console.log('Testing Vehicle Ingestion...');
    const vehicleData = generateVehicleData('VEH-001');
    const vehicleResponse = await axios.post(`${BASE_URL}/v1/ingest/vehicle`, vehicleData);
    console.log('Vehicle ingested:', vehicleResponse.data);

    // Wait a bit for data to settle
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Test 3: Get Analytics
    console.log('Testing Analytics Endpoint...');
    const analyticsResponse = await axios.get(`${BASE_URL}/v1/analytics/performance/VEH-001`);
    console.log('Analytics retrieved:');
    console.log(JSON.stringify(analyticsResponse.data, null, 2));

    // Test 4: Batch Ingestion
    console.log('Testing Batch Ingestion...');
    const batchMeterData = Array.from({ length: 5 }, (_, i) => 
      generateMeterData(`MTR-00${i + 1}`)
    );
    const batchVehicleData = Array.from({ length: 5 }, (_, i) => 
      generateVehicleData(`VEH-00${i + 1}`)
    );

    await axios.post(`${BASE_URL}/v1/ingest/meter/batch`, batchMeterData);
    await axios.post(`${BASE_URL}/v1/ingest/vehicle/batch`, batchVehicleData);
    console.log('Batch ingestion completed');

    console.log('\n All tests passed!');

  } catch (error) {
    console.error('Test failed:', error.response?.data || error.message);
  }
}

// Run simulation
async function runSimulation(durationMinutes: number = 5) {
  console.log(`🔄 Running ${durationMinutes}-minute simulation...\n`);

  const meters = ['MTR-001', 'MTR-002', 'MTR-003'];
  const vehicles = ['VEH-001', 'VEH-002', 'VEH-003', 'VEH-004', 'VEH-005'];

  const interval = setInterval(async () => {
    try {
      // Ingest data for all meters
      for (const meterId of meters) {
        await axios.post(`${BASE_URL}/v1/ingest/meter`, generateMeterData(meterId));
      }

      // Ingest data for all vehicles
      for (const vehicleId of vehicles) {
        await axios.post(`${BASE_URL}/v1/ingest/vehicle`, generateVehicleData(vehicleId));
      }

      console.log(`✅ [${new Date().toLocaleTimeString()}] Ingested data for ${meters.length} meters and ${vehicles.length} vehicles`);
    } catch (error) {
      console.error('Ingestion error:', error.message);
    }
  }, 60000); // Every 60 seconds

  // Stop after specified duration
  setTimeout(() => {
    clearInterval(interval);
    console.log('\n✨ Simulation completed!');
    process.exit(0);
  }, durationMinutes * 60 * 1000);
}

// Parse command line arguments
const args = process.argv.slice(2);
const command = args[0];

if (command === 'test') {
  testIngestion();
} else if (command === 'simulate') {
  const duration = parseInt(args[1]) || 5;
  runSimulation(duration);
} else {
  console.log('Usage:');
  console.log('  npm run test:api       - Run basic tests');
  console.log('  npm run simulate       - Run 5-minute simulation');
  console.log('  npm run simulate 10    - Run 10-minute simulation');
}