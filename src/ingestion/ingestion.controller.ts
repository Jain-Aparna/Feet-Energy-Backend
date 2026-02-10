import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { IngestionService } from './ingestion.service';
import { MeterTelemetryDto } from '../dto/meter-telemetry.dto';
import { VehicleTelemetryDto } from '../dto/vehicle-telemetry.dto';

@Controller('v1/ingest')
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Post('meter')
  @HttpCode(HttpStatus.CREATED)
  async ingestMeter(@Body() meterData: MeterTelemetryDto) {
    return this.ingestionService.ingestMeterTelemetry(meterData);
  }

  @Post('vehicle')
  @HttpCode(HttpStatus.CREATED)
  async ingestVehicle(@Body() vehicleData: VehicleTelemetryDto) {
    return this.ingestionService.ingestVehicleTelemetry(vehicleData);
  }

  @Post('meter/batch')
  @HttpCode(HttpStatus.CREATED)
  async ingestMeterBatch(@Body() telemetryData: MeterTelemetryDto[]) {
    return this.ingestionService.ingestMeterTelemetryBatch(telemetryData);
  }

  @Post('vehicle/batch')
  @HttpCode(HttpStatus.CREATED)
  async ingestVehicleBatch(@Body() telemetryData: VehicleTelemetryDto[]) {
    return this.ingestionService.ingestVehicleTelemetryBatch(telemetryData);
  }
}