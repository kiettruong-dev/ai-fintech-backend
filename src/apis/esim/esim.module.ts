import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { EsimController } from './esim.controller';
import { EsimService } from './esim.service';

@Module({
  controllers: [EsimController],
  providers: [EsimService],
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': configService.get('ESIM_GO_API_KEY'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  exports: [EsimService],
})
export class EsimModule {}
