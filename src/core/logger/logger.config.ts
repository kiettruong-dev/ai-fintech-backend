import { getClientIp, isNotLocal } from '@/utils/helpers';
import { Params } from 'nestjs-pino';

export const loggerPinoConfig: Params = {
  pinoHttp: {
    autoLogging: {
      ignore: (req: any) => {
        return ['/health'].some((route) => req.url.includes(route));
      },
    },
    transport: isNotLocal
      ? undefined
      : {
          target: 'pino-pretty',
          options: {
            levelFirst: true,
            colorize: true,
            messageFormat: '{msg}',
            singleLine: true,
            translateTime: 'dd/mm/yyyy HH:MM:ss Z',
          },
        },
    formatters: {
      level: (label) => {
        return { level: label };
      },
    },
    level: isNotLocal ? 'info' : 'debug',
    serializers: {
      req: (req: any) => {
        return {
          // method: req.method,
          // url: req.url,
          // headers: req.headers,
          // ip: getClientIp(req),
          // body: req.raw.body,
        };
      },
    },
  },
};
