import { Injectable } from '@nestjs/common';
import { HealthRepository } from '../repositories/health.repository';
import type { HealthReport } from '../types/health.types';

@Injectable()
export class HealthService {
  constructor(private readonly healthRepository: HealthRepository) {}

  check(): HealthReport {
    const database = this.healthRepository.isDatabaseConnected() ? 'up' : 'down';
    return {
      status: database === 'up' ? 'ok' : 'degraded',
      uptimeSeconds: Math.round(process.uptime()),
      version: process.env.npm_package_version ?? '0.0.0',
      dependencies: { database },
    };
  }
}
