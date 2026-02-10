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
    kwhDeliveredDc: parseFloat((Math.random() * 85).toFixed(4)),
    batteryTemp: parseFloat((20 + Math.random() * 15).toFixed(2)),
    timestamp: new Date().toISOString(),
  };
}

// Performance Test 1: Measure Write Throughput
async function testWriteThroughput() {
  console.log('Test 1: Write Throughput\n');
  
  const batchSize = 100;
  const meterBatch = Array.from({ length: batchSize }, (_, i) => 
    generateMeterData(`MTR-PERF-${i}`)
  );
  
  const startTime = Date.now();
  
  try {
    await axios.post(`${BASE_URL}/v1/ingest/meter/batch`, meterBatch);
    
    const endTime = Date.now();
    const duration = (endTime - startTime) / 1000;
    const throughput = batchSize / duration;
    
    console.log(`Batch Size: ${batchSize} records`);
    console.log(`Time Taken: ${duration.toFixed(2)} seconds`);
    console.log(`Throughput: ${throughput.toFixed(2)} writes/second`);
    console.log(`Average Latency: ${(duration * 1000 / batchSize).toFixed(2)} ms/record\n`);
    
    return { throughput, latency: duration * 1000 / batchSize };
  } catch (error) {
    console.error('Write throughput test failed:', error.message);
    return null;
  }
}

// Performance Test 2: Measure Read Performance
async function testReadPerformance() {
  console.log('Test 2: Analytics Query Performance\n');
  
  const vehicleId = 'VEH-001';
  
  try {
    const startTime = Date.now();
    const response = await axios.get(`${BASE_URL}/v1/analytics/performance/${vehicleId}`);
    const endTime = Date.now();
    
    const duration = endTime - startTime;
    
    console.log(`Query Type: 24-hour analytics`);
    console.log(`Response Time: ${duration} ms`);
    console.log(`Rows Processed: ${response.data.dataQuality?.vehicleReadings || 'N/A'}`);
    console.log(`Efficiency Ratio: ${response.data.energyMetrics?.efficiencyRatio || 'N/A'}%\n`);
    
    return { responseTime: duration };
  } catch (error) {
    console.error(' Read performance test failed:', error.message);
    return null;
  }
}

// Performance Test 3: Stress Test
async function stressTest(durationSeconds: number = 60) {
  console.log(`Test 3: Stress Test (${durationSeconds} seconds)\n`);
  
  const meters = ['MTR-001', 'MTR-002', 'MTR-003'];
  const vehicles = ['VEH-001', 'VEH-002', 'VEH-003', 'VEH-004', 'VEH-005'];
  
  let successCount = 0;
  let errorCount = 0;
  const startTime = Date.now();
  
  const interval = setInterval(async () => {
    try {
      const meterPromises = meters.map(meterId => 
        axios.post(`${BASE_URL}/v1/ingest/meter`, generateMeterData(meterId))
      );
      
      const vehiclePromises = vehicles.map(vehicleId => 
        axios.post(`${BASE_URL}/v1/ingest/vehicle`, generateVehicleData(vehicleId))
      );
      
      await Promise.all([...meterPromises, ...vehiclePromises]);
      successCount += meters.length + vehicles.length;
      
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      process.stdout.write(`\r Elapsed: ${elapsed}s | Records: ${successCount} | Errors: ${errorCount}`);
    } catch (error) {
      errorCount++;
    }
  }, 1000);
  
  return new Promise((resolve) => {
    setTimeout(() => {
      clearInterval(interval);
      const totalTime = (Date.now() - startTime) / 1000;
      console.log('\n');
      console.log(`Total Records Inserted: ${successCount}`);
      console.log(`Total Errors: ${errorCount}`);
      console.log(`Success Rate: ${((successCount / (successCount + errorCount)) * 100).toFixed(2)}%`);
      console.log(`Average Throughput: ${(successCount / totalTime).toFixed(2)} records/second\n`);
      
      resolve({ successCount, errorCount, throughput: successCount / totalTime });
    }, durationSeconds * 1000);
  });
}

// Performance Test 4: Concurrent Requests
async function testConcurrency() {
  console.log('📊 Test 4: Concurrent Request Handling\n');
  
  const concurrentRequests = 50;
  
  const startTime = Date.now();
  
  try {
    const promises = Array.from({ length: concurrentRequests }, (_, i) => 
      axios.post(`${BASE_URL}/v1/ingest/meter`, generateMeterData(`MTR-CONCURRENT-${i}`))
    );
    
    await Promise.all(promises);
    
    const endTime = Date.now();
    const duration = (endTime - startTime) / 1000;
    
    console.log(`Concurrent Requests: ${concurrentRequests}`);
    console.log(`Total Time: ${duration.toFixed(2)} seconds`);
    console.log(`Average Time per Request: ${(duration * 1000 / concurrentRequests).toFixed(2)} ms`);
    console.log(`Requests per Second: ${(concurrentRequests / duration).toFixed(2)}\n`);
    
    return { concurrentRequests, duration };
  } catch (error) {
    console.error('Concurrency test failed:', error.message);
    return null;
  }
}

// Main performance suite
async function runPerformanceSuite() {
  console.log('Fleet Energy Ingestion - Performance Test Suite\n');
  console.log('='.repeat(60));
  console.log('\n');
  
  const results: any = {};
  
  // Test 1: Write Throughput
  results.writeThroughput = await testWriteThroughput();
  await sleep(2000);
  
  // Test 2: Read Performance
  results.readPerformance = await testReadPerformance();
  await sleep(2000);
  
  // Test 3: Concurrency
  results.concurrency = await testConcurrency();
  await sleep(2000);
  
  // Test 4: Stress Test (30 seconds)
  results.stressTest = await stressTest(30);
  
  // Summary
  console.log('='.repeat(60));
  console.log('\n Performance Summary\n');
  console.log('='.repeat(60));
  
  if (results.writeThroughput) {
    console.log(`\n Write Performance:`);
    console.log(`   Throughput: ${results.writeThroughput.throughput.toFixed(2)} writes/sec`);
    console.log(`   Latency: ${results.writeThroughput.latency.toFixed(2)} ms/record`);
  }
  
  if (results.readPerformance) {
    console.log(`\n Read Performance:`);
    console.log(`   Query Time: ${results.readPerformance.responseTime} ms`);
  }
  
  if (results.concurrency) {
    console.log(`\n Concurrency:`);
    console.log(`   Handled ${results.concurrency.concurrentRequests} concurrent requests`);
    console.log(`   Total Time: ${results.concurrency.duration.toFixed(2)} seconds`);
  }
  
  if (results.stressTest) {
    console.log(`\n Stress Test (30s):`);
    console.log(`   Records Inserted: ${results.stressTest.successCount}`);
    console.log(`   Throughput: ${results.stressTest.throughput.toFixed(2)} records/sec`);
    console.log(`   Errors: ${results.stressTest.errorCount}`);
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('\n Performance tests completed!\n');
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Run the suite
runPerformanceSuite().catch(console.error);