import { ApiProperty } from '@nestjs/swagger';
import type { DependencyStatus, HealthReport } from '../types/health.types';

class HealthDependenciesDto {
  @ApiProperty({ enum: ['up', 'down'] })
  database: DependencyStatus;
}

/** Response shape of GET /api/health (documented in Swagger). */
export class HealthReportDto implements HealthReport {
  @ApiProperty({ enum: ['ok', 'degraded'] })
  status: 'ok' | 'degraded';

  uptimeSeconds: number;
  version: string;
  dependencies: HealthDependenciesDto;
}
