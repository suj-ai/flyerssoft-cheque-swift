import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { databaseConfig, type DatabaseConfig } from '../configs/database.config';

/** Single MongoDB connection for the app; features register models with MongooseModule.forFeature. */
@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [databaseConfig.KEY],
      useFactory: (config: DatabaseConfig) => config,
    }),
  ],
})
export class DatabaseModule {}
