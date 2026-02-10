import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VehicleTelemetryHistory } from '../entities/vehicle-history.entity';
import { MeterTelemetryHistory } from '../entities/meter-history.entity';
import { VehicleMeterMapping } from '../entities/vehicle-meter-mapping.entity';

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    @InjectRepository(VehicleTelemetryHistory)
    private vehicleHistoryRepo: Repository<VehicleTelemetryHistory>,
    
    @InjectRepository(MeterTelemetryHistory)
    private meterHistoryRepo: Repository<MeterTelemetryHistory>,
    
    @InjectRepository(VehicleMeterMapping)
    private mappingRepo: Repository<VehicleMeterMapping>,
  ) {}

  /**
   * Get 24-hour performance analytics for a vehicle
   * Returns: Total AC consumed, DC delivered, efficiency ratio, avg battery temp
   */
  async getVehiclePerformance(vehicleId: string, hours: number = 24) {
    try {
      // Step 1: Get vehicle-to-meter mapping
      const mapping = await this.mappingRepo.findOne({
        where: { vehicleId },
      });

      if (!mapping) {
        throw new NotFoundException(`Vehicle ${vehicleId} not found in mapping`);
      }

      const meterId = mapping.meterId;
      const startTime = new Date();
      startTime.setHours(startTime.getHours() - hours);

      // Step 2: Query vehicle telemetry (with index on vehicleId + timestamp)
      const vehicleData = await this.vehicleHistoryRepo
        .createQueryBuilder('v')
        .select('SUM(v.kwh_delivered_dc)', 'totalDcDelivered')
        .addSelect('AVG(v.battery_temp)', 'avgBatteryTemp')
        .addSelect('COUNT(*)', 'readingCount')
        .where('v.vehicle_id = :vehicleId', { vehicleId })
        .andWhere('v.timestamp >= :startTime', { startTime })
        .getRawOne();

      // Step 3: Query meter telemetry (with index on meterId + timestamp)
      const meterData = await this.meterHistoryRepo
        .createQueryBuilder('m')
        .select('SUM(m.kwh_consumed_ac)', 'totalAcConsumed')
        .where('m.meter_id = :meterId', { meterId })
        .andWhere('m.timestamp >= :startTime', { startTime })
        .getRawOne();

      // Step 4: Calculate efficiency
      const totalAcConsumed = parseFloat(meterData.totalAcConsumed || '0');
      const totalDcDelivered = parseFloat(vehicleData.totalDcDelivered || '0');
      const efficiencyRatio = totalAcConsumed > 0 
        ? (totalDcDelivered / totalAcConsumed) * 100 
        : 0;

      const result = {
        vehicleId,
        meterId,
        timeRange: {
          start: startTime,
          end: new Date(),
          hours,
        },
        energyMetrics: {
          totalAcConsumed: parseFloat(totalAcConsumed.toFixed(4)),
          totalDcDelivered: parseFloat(totalDcDelivered.toFixed(4)),
          energyLoss: parseFloat((totalAcConsumed - totalDcDelivered).toFixed(4)),
          efficiencyRatio: parseFloat(efficiencyRatio.toFixed(2)),
        },
        batteryMetrics: {
          avgBatteryTemp: parseFloat(vehicleData.avgBatteryTemp || '0').toFixed(2),
        },
        dataQuality: {
          vehicleReadings: parseInt(vehicleData.readingCount || '0'),
          expectedReadings: hours * 60, // 1 reading per minute
        },
      };

      this.logger.log(`Analytics generated for vehicle ${vehicleId}`);
      return result;

    } catch (error) {
      this.logger.error(`Failed to generate analytics for ${vehicleId}: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get current status of a vehicle (from hot data)
   */
  async getCurrentVehicleStatus(vehicleId: string) {
    const status = await this.vehicleHistoryRepo
      .createQueryBuilder('v')
      .where('v.vehicle_id = :vehicleId', { vehicleId })
      .orderBy('v.timestamp', 'DESC')
      .limit(1)
      .getOne();

    if (!status) {
      throw new NotFoundException(`No data found for vehicle ${vehicleId}`);
    }

    return status;
  }

  /**
   * Get efficiency trend over time
   */
  async getEfficiencyTrend(vehicleId: string, hours: number = 24) {
    const mapping = await this.mappingRepo.findOne({
      where: { vehicleId },
    });

    if (!mapping) {
      throw new NotFoundException(`Vehicle ${vehicleId} not found`);
    }

    const startTime = new Date();
    startTime.setHours(startTime.getHours() - hours);

    // Hourly aggregation
    const hourlyData = await this.vehicleHistoryRepo
      .createQueryBuilder('v')
      .select("DATE_TRUNC('hour', v.timestamp)", 'hour')
      .addSelect('SUM(v.kwh_delivered_dc)', 'dcDelivered')
      .addSelect('AVG(v.soc)', 'avgSoc')
      .addSelect('AVG(v.battery_temp)', 'avgTemp')
      .where('v.vehicle_id = :vehicleId', { vehicleId })
      .andWhere('v.timestamp >= :startTime', { startTime })
      .groupBy('hour')
      .orderBy('hour', 'ASC')
      .getRawMany();

    return {
      vehicleId,
      timeRange: { start: startTime, end: new Date() },
      hourlyTrend: hourlyData,
    };
  }
}