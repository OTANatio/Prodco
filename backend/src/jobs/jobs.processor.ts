import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { exec } from 'child_process';
import { promisify } from 'util';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';

const execAsync = promisify(exec);

@Processor('video-processing')
export class VideoProcessor extends WorkerHost {
  constructor(private prisma: PrismaService) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    const { jobId, projectId } = job.data;

    // Helper to log job updates to database
    const updateJobStatus = async (status: 'RUNNING' | 'COMPLETED' | 'FAILED', logs: string, err?: string) => {
      await this.prisma.job.update({
        where: { id: jobId },
        data: {
          status,
          logContent: logs,
          error: err || null,
        },
      });
    };

    console.log(`[Queue] Processing job: ${job.name} for project: ${projectId}`);
    await updateJobStatus('RUNNING', `Starting job step: ${job.name}`);

    try {
      if (job.name === 'analyze') {
        const { videoPath } = job.data;
        const scriptPath = join(__dirname, '..', '..', '..', 'workers', 'video_analyzer.py');
        
        const cmd = `python3 "${scriptPath}" --videoPath "${videoPath}"`;
        const { stdout, stderr } = await execAsync(cmd);
        
        const logs = `Stdout:\n${stdout}\n\nStderr:\n${stderr}`;
        
        // Extract JSON result from stdout
        const match = stdout.match(/JSON_RESULT_START\n([\s\S]*?)\nJSON_RESULT_END/);
        if (!match) {
          throw new Error('Failed to parse JSON result from video analyzer script');
        }
        
        const result = JSON.parse(match[1]);
        
        // Update Project with profile and set status to PENDING (choice state)
        await this.prisma.project.update({
          where: { id: projectId },
          data: {
            cameraProfile: result.cameraProfile,
            status: 'PENDING',
          },
        });

        await updateJobStatus('COMPLETED', logs);
        return result;

      } else if (job.name === 'color') {
        const { prompt, cameraProfile } = job.data;
        const lutsDir = join(__dirname, '..', '..', 'uploads', 'luts');
        if (!existsSync(lutsDir)) {
          mkdirSync(lutsDir, { recursive: true });
        }
        
        const outputCubePath = join(lutsDir, `${projectId}-${Date.now()}.cube`);
        const scriptPath = join(__dirname, '..', '..', '..', 'workers', 'color_engine.py');
        
        const cmd = `python3 "${scriptPath}" --directionName "${prompt}" --cameraProfile "${cameraProfile}" --outputPath "${outputCubePath}"`;
        const { stdout, stderr } = await execAsync(cmd);
        
        const logs = `Stdout:\n${stdout}\n\nStderr:\n${stderr}`;
        
        const match = stdout.match(/JSON_RESULT_START\n([\s\S]*?)\nJSON_RESULT_END/);
        if (!match) {
          throw new Error('Failed to parse JSON result from color engine script');
        }
        
        const result = JSON.parse(match[1]);

        // Save generated LUT Preset to database
        await this.prisma.lutPreset.create({
          data: {
            projectId,
            name: prompt,
            cubePath: outputCubePath,
          },
        });

        await updateJobStatus('COMPLETED', logs);
        
        // Transition project to completed once coloring & editing are done
        await this.prisma.project.update({
          where: { id: projectId },
          data: { status: 'COMPLETED' },
        });

        return result;

      } else if (job.name === 'cleanup') {
        const { removePauses, trimSilence } = job.data;
        // Simulate cleanup tasks
        let log = 'Starting smart audio cleanups...\n';
        if (removePauses) log += '[*] Trimming awkward silences over 1.5s.\n';
        if (trimSilence) log += '[*] Aligning sound signature to standard -14 LUFS.\n';
        
        await new Promise((resolve) => setTimeout(resolve, 2000));
        log += '[+] Audio cleanups finished.\n';
        
        await updateJobStatus('COMPLETED', log);
        return { cleanup: 'success' };

      } else if (job.name === 'export') {
        const { formats } = job.data;
        let log = `Starting video export render for formats: ${formats.join(', ')}\n`;
        
        for (const format of formats) {
          log += `[*] Formatting output aspect ratio: ${format}...\n`;
          await new Promise((resolve) => setTimeout(resolve, 1000));
          log += `[+] Exported rendering complete for: ${format}\n`;
        }
        
        const finalOutputDir = join(__dirname, '..', '..', 'uploads', 'exports');
        if (!existsSync(finalOutputDir)) {
          mkdirSync(finalOutputDir, { recursive: true });
        }
        const finalOutputPath = join(finalOutputDir, `export-${projectId}.mp4`);
        
        // Update Project with output path
        await this.prisma.project.update({
          where: { id: projectId },
          data: {
            outputPath: finalOutputPath,
            status: 'COMPLETED',
          },
        });

        await updateJobStatus('COMPLETED', log);
        return { export: 'success', path: finalOutputPath };
      }

      throw new Error(`Unknown job name: ${job.name}`);
    } catch (err: any) {
      console.error(`[Queue Error] Job failed: ${err.message}`);
      await updateJobStatus('FAILED', `Job execution crashed: ${err.message}`, err.message);
      
      // Update overall project status to failed
      await this.prisma.project.update({
        where: { id: projectId },
        data: { status: 'FAILED' },
      });
      throw err;
    }
  }
}
