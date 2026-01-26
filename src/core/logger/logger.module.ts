import { Module } from '@nestjs/common';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';
import { loggerPinoConfig } from './logger.config';

@Module({
  imports: [PinoLoggerModule.forRoot(loggerPinoConfig)],
  exports: [PinoLoggerModule],
})
export class LoggerModule {}
