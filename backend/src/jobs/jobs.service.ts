import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { JobStep } from '@prisma/client';

@Injectable()
export class JobsService {
  constructor(
    @InjectQueue('video-processing') private videoQueue: Queue,
    private prisma: PrismaService,
  ) {}

  async createJobInDb(projectId: string, step: JobStep) {
    return this.prisma.job.create({
      data: {
        projectId,
        step,
        status: 'QUEUED',
      },
    });
  }

  async addAnalysisJob(projectId: string, videoPath: string) {
    const jobDb = await this.createJobInDb(projectId, 'ANALYSIS');
    const queueJob = await this.videoQueue.add('analyze', {
      jobId: jobDb.id,
      projectId,
      videoPath,
    });
    return { dbJobId: jobDb.id, queueJobId: queueJob.id };
  }

  async addColorGradingJob(projectId: string, prompt: string, cameraProfile: string) {
    const jobDb = await this.createJobInDb(projectId, 'COLORING');
    const queueJob = await this.videoQueue.add('color', {
      jobId: jobDb.id,
      projectId,
      prompt,
      cameraProfile,
    });
    return { dbJobId: jobDb.id, queueJobId: queueJob.id };
  }

  async addCleanupJob(projectId: string, options: { removePauses: boolean; trimSilence: boolean }) {
    const jobDb = await this.createJobInDb(projectId, 'CLEANUP');
    const queueJob = await this.videoQueue.add('cleanup', {
      jobId: jobDb.id,
      projectId,
      ...options,
    });
    return { dbJobId: jobDb.id, queueJobId: queueJob.id };
  }

  async addExportJob(projectId: string, formats: string[]) {
    const jobDb = await this.createJobInDb(projectId, 'EXPORT');
    const queueJob = await this.videoQueue.add('export', {
      jobId: jobDb.id,
      projectId,
      formats,
    });
    return { dbJobId: jobDb.id, queueJobId: queueJob.id };
  }
}
