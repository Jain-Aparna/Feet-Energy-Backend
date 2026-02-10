import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MeterTelemetryHistory } from '../entities/meter-history.entity';
import { VehicleTelemetryHistory } from '../entities/vehicle-history.entity';
import { MeterCurrentStatus } from '../entities/meter-status.entity';
import { VehicleCurrentStatus } from '../entities/vehicle-status.entity';
import { MeterTelemetryDto } from '../dto/meter-telemetry.dto';
import { VehicleTelemetryDto } from '../dto/vehicle-telemetry.dto';

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    @InjectRepository(MeterTelemetryHistory)
    private meterHistoryRepo: Repository<MeterTelemetryHistory>,
    
    @InjectRepository(VehicleTelemetryHistory)
    private vehicleHistoryRepo: Repository<VehicleTelemetryHistory>,
    
    @InjectRepository(MeterCurrentStatus)
    private meterStatusRepo: Repository<MeterCurrentStatus>,
    
    @InjectRepository(VehicleCurrentStatus)
    private vehicleStatusRepo: Repository<VehicleCurrentStatus>,
  ) {}

  /**
   * Ingest Meter Telemetry
   * Strategy: INSERT (history) + UPSERT (current status)
   */
  async ingestMeterTelemetry(dto: MeterTelemetryDto) {
    try {
      // 1. INSERT into history (append-only)
      const historyEntry = this.meterHistoryRepo.create({
        meterId: dto.meterId,
        kwhConsumedAc: dto.kwhConsumedAc,
        voltage: dto.voltage,
        timestamp: new Date(dto.timestamp),
      });
      await this.meterHistoryRepo.insert(historyEntry);

      // 2. UPSERT into current status (for fast lookups)
      await this.meterStatusRepo.upsert(
        {
          meterId: dto.meterId,
          kwhConsumedAc: dto.kwhConsumedAc,
          voltage: dto.voltage,
          lastSeen: new Date(dto.timestamp),
        },
        ['meterId'],
      );

      this.logger.log(`Meter ${dto.meterId} telemetry ingested successfully`);
      
      return {
        success: true,
        message: 'Meter telemetry ingested',
        meterId: dto.meterId,
      };
    } catch (error) {
      this.logger.error(`Failed to ingest meter telemetry: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Ingest Vehicle Telemetry
   * Strategy: INSERT (history) + UPSERT (current status)
   */
  async ingestVehicleTelemetry(dto: VehicleTelemetryDto) {
    try {
      // 1. INSERT into history (append-only)
      const historyEntry = this.vehicleHistoryRepo.create({
        vehicleId: dto.vehicleId,
        soc: dto.soc,
        kwhDeliveredDc: dto.kwhDeliveredDc,
        batteryTemp: dto.batteryTemp,
        timestamp: new Date(dto.timestamp),
      });
      await this.vehicleHistoryRepo.insert(historyEntry);

      // 2. UPSERT into current status (for fast lookups)
      await this.vehicleStatusRepo.upsert(
        {
          vehicleId: dto.vehicleId,
          soc: dto.soc,
          kwhDeliveredDc: dto.kwhDeliveredDc,
          batteryTemp: dto.batteryTemp,
          lastSeen: new Date(dto.timestamp),
        },
        ['vehicleId'],
      );

      this.logger.log(`Vehicle ${dto.vehicleId} telemetry ingested successfully`);
      
      return {
        success: true,
        message: 'Vehicle telemetry ingested',
        vehicleId: dto.vehicleId,
      };
    } catch (error) {
      this.logger.error(`Failed to ingest vehicle telemetry: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Batch ingest for high-throughput scenarios
   */
  async ingestMeterTelemetryBatch(telemetryData: MeterTelemetryDto[]) {
    try {
      // Batch insert into history
      const historyEntries = telemetryData.map(dto => 
        this.meterHistoryRepo.create({
          meterId: dto.meterId,
          kwhConsumedAc: dto.kwhConsumedAc,
          voltage: dto.voltage,
          timestamp: new Date(dto.timestamp),
        })
      );
      await this.meterHistoryRepo.insert(historyEntries);

      // Batch upsert into current status
      for (const dto of telemetryData) {
        await this.meterStatusRepo.upsert(
          {
            meterId: dto.meterId,
            kwhConsumedAc: dto.kwhConsumedAc,
            voltage: dto.voltage,
            lastSeen: new Date(dto.timestamp),
          },
          ['meterId'],
        );
      }

      this.logger.log(`Batch ingested ${telemetryData.length} meter telemetry records`);
      
      return {
        success: true,
        message: `Batch ingested ${telemetryData.length} records`,
      };
    } catch (error) {
      this.logger.error(`Failed to batch ingest meter telemetry: ${error.message}`, error.stack);
      throw error;
    }
  }

  async ingestVehicleTelemetryBatch(telemetryData: VehicleTelemetryDto[]) {
    try {
      // Batch insert into history
      const historyEntries = telemetryData.map(dto => 
        this.vehicleHistoryRepo.create({
          vehicleId: dto.vehicleId,
          soc: dto.soc,
          kwhDeliveredDc: dto.kwhDeliveredDc,
          batteryTemp: dto.batteryTemp,
          timestamp: new Date(dto.timestamp),
        })
      );
      await this.vehicleHistoryRepo.insert(historyEntries);

      // Batch upsert into current status
      for (const dto of telemetryData) {
        await this.vehicleStatusRepo.upsert(
          {
            vehicleId: dto.vehicleId,
            soc: dto.soc,
            kwhDeliveredDc: dto.kwhDeliveredDc,
            batteryTemp: dto.batteryTemp,
            lastSeen: new Date(dto.timestamp),
          },
          ['vehicleId'],
        );
      }

      this.logger.log(`Batch ingested ${telemetryData.length} vehicle telemetry records`);
      
      return {
        success: true,
        message: `Batch ingested ${telemetryData.length} records`,
      };
    } catch (error) {
      this.logger.error(`Failed to batch ingest vehicle telemetry: ${error.message}`, error.stack);
      throw error;
    }
  }
}