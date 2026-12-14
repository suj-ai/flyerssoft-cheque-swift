import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ConnectionStates, type Connection } from 'mongoose';

/** Health owns no collection: its "data access" is asking Mongoose whether the connection is live. */
@Injectable()
export class HealthRepository {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  isDatabaseConnected(): boolean {
    return this.connection.readyState === ConnectionStates.connected;
  }
}
