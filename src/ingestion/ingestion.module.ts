import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IngestionController } from './ingestion.controller';
import { IngestionService } from './ingestion.service';
import { MeterTelemetryHistory } from '../entities/meter-history.entity';
import { VehicleTelemetryHistory } from '../entities/vehicle-history.entity';
import { MeterCurrentStatus } from '../entities/meter-status.entity';
import { VehicleCurrentStatus } from '../entities/vehicle-status.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MeterTelemetryHistory,
      VehicleTelemetryHistory,
      MeterCurrentStatus,
      VehicleCurrentStatus,
    ]),
  ],
  controllers: [IngestionController],
  providers: [IngestionService],
})
export class IngestionModule {}