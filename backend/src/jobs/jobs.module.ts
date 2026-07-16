import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { JobsService } from './jobs.service';
import { VideoProcessor } from './jobs.processor';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'video-processing',
    }),
  ],
  providers: [JobsService, VideoProcessor],
  exports: [JobsService],
})
export class JobsModule {}
