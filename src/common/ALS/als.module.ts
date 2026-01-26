import { Global, Module } from '@nestjs/common';

import { ALSService } from './als.service';

@Global()
@Module({
   providers: [ALSService],
   exports: [ALSService],
})
export class ALSModule {}
