import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Enable validation globally
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Enable CORS if needed
  app.enableCors();

  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  console.log(`🚀 Fleet Energy Ingestion Engine running on port ${port}`);
  console.log(`📊 API Endpoints:`);
  console.log(`   POST http://localhost:${port}/v1/ingest/meter`);
  console.log(`   POST http://localhost:${port}/v1/ingest/vehicle`);
  console.log(`   GET  http://localhost:${port}/v1/analytics/performance/:vehicleId`);
}

bootstrap();