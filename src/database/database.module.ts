import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MeterTelemetryHistory } from '../entities/meter-history.entity';
import { VehicleTelemetryHistory } from '../entities/vehicle-history.entity';
import { MeterCurrentStatus } from '../entities/meter-status.entity';
import { VehicleCurrentStatus } from '../entities/vehicle-status.entity';
import { VehicleMeterMapping } from '../entities/vehicle-meter-mapping.entity';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DATABASE_HOST'),
        port: +configService.get('DATABASE_PORT'),
        username: configService.get('DATABASE_USER'),
        password: configService.get('DATABASE_PASSWORD'),
        database: configService.get('DATABASE_NAME'),
        entities: [
          MeterTelemetryHistory,
          VehicleTelemetryHistory,
          MeterCurrentStatus,
          VehicleCurrentStatus,
          VehicleMeterMapping,
        ],
        synchronize: false, // Don't use in production
        logging: process.env.NODE_ENV === 'development',
      }),
      inject: [ConfigService],
    }),
  ],
})
export class DatabaseModule {}