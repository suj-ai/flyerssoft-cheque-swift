import { Module } from '@nestjs/common';
import { JwtModule, type JwtModuleOptions, type JwtSignOptions } from '@nestjs/jwt';
import { authConfig, type AuthConfig } from '../../configs/auth.config';
import { UsersModule } from '../users';
import { AuthController } from './controllers/auth.controller';
import { AuthService } from './services/auth.service';

@Module({
  imports: [
    UsersModule,
    // Global so the app-wide JwtAuthGuard can verify tokens without importing AuthModule.
    JwtModule.registerAsync({
      global: true,
      inject: [authConfig.KEY],
      useFactory: (config: AuthConfig): JwtModuleOptions => ({
        secret: config.jwtSecret,
        // Validated as a duration string ("15m", "1h", "7d") by the env schema.
        signOptions: { expiresIn: config.jwtExpiresIn as JwtSignOptions['expiresIn'] },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
