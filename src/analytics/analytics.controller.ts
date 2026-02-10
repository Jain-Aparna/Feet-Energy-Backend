import { Controller, Get, Param, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';

@Controller('v1/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('performance/:vehicleId')
  async getPerformance(
    @Param('vehicleId') vehicleId: string,
    @Query('hours') hours?: string,
  ) {
    const timeRange = hours ? parseInt(hours, 10) : 24;
    return this.analyticsService.getVehiclePerformance(vehicleId, timeRange);
  }

  @Get('status/:vehicleId')
  async getCurrentStatus(@Param('vehicleId') vehicleId: string) {
    return this.analyticsService.getCurrentVehicleStatus(vehicleId);
  }

  @Get('trend/:vehicleId')
  async getEfficiencyTrend(
    @Param('vehicleId') vehicleId: string,
    @Query('hours') hours?: string,
  ) {
    const timeRange = hours ? parseInt(hours, 10) : 24;
    return this.analyticsService.getEfficiencyTrend(vehicleId, timeRange);
  }
}