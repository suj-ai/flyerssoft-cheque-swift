import { ConnectionStates, type Connection } from 'mongoose';
import { HealthRepository } from '../repositories/health.repository';
import { HealthService } from '../services/health.service';

const serviceWith = (readyState: ConnectionStates) =>
  new HealthService(new HealthRepository({ readyState } as Connection));

describe('HealthService', () => {
  it('reports ok when the database is connected', () => {
    expect(serviceWith(ConnectionStates.connected).check()).toMatchObject({
      status: 'ok',
      dependencies: { database: 'up' },
    });
  });

  it('reports degraded when the database is down', () => {
    expect(serviceWith(ConnectionStates.disconnected).check()).toMatchObject({
      status: 'degraded',
      dependencies: { database: 'down' },
    });
  });
});
