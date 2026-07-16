import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JobsService } from '../jobs/jobs.service';

@Injectable()
export class ProjectsService {
  constructor(
    private prisma: PrismaService,
    private jobsService: JobsService,
  ) {}

  async create(name: string, prompt: string, videoPath: string) {
    // 1. Create the project
    const project = await this.prisma.project.create({
      data: {
        name,
        prompt,
        videoPath,
        status: 'ANALYZING',
      },
    });

    // 2. Mock 2-3 Creative Directions (representing the LLM orchestrator output)
    const mockDirections = [
      {
        projectId: project.id,
        title: 'Warm Cinematic Film',
        mood: 'Cinematic, Warm, Nostalgic',
        description: 'Emphasizes golden hour skin tones and rich midtones. Soft contrast curves create a premium filmic feel, ideal for lifestyle vlogs.',
        promptInterpretation: `Interpreting "${prompt}": Selected a warm amber tone mapping, slight contrast boost, and soft roll-offs in the highlights.`,
      },
      {
        projectId: project.id,
        title: 'Modern Moody Teal & Orange',
        mood: 'Stylized, Cool, High Contrast',
        description: 'Creates color contrast by pushing shadows towards cool cyan and highlights toward warm orange. Bold and clean presentation.',
        promptInterpretation: `Interpreting "${prompt}": Pushed shadows to cool temperatures and midtones to warm colors to create color separation.`,
      },
      {
        projectId: project.id,
        title: 'Retro Documentary Flat',
        mood: 'Vintage, Faded, Authentic',
        description: 'Raised black levels, slightly desaturated tones, and classic green/blue shadow cast for a documentary look.',
        promptInterpretation: `Interpreting "${prompt}": Applied a faded curves profile and global saturation reduction for a natural retro look.`,
      },
    ];

    for (const dir of mockDirections) {
      await this.prisma.creativeDirection.create({ data: dir });
    }

    // 3. Trigger asynchronous Intelligent Video Analysis job
    await this.jobsService.addAnalysisJob(project.id, videoPath);

    return this.findOne(project.id);
  }

  async findAll() {
    return this.prisma.project.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        directions: true,
        luts: true,
        jobs: true,
      },
    });
  }

  async findOne(id: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        directions: true,
        luts: true,
        jobs: true,
      },
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${id} not found`);
    }

    return project;
  }

  async applyDirection(projectId: string, directionId: string, options: { removePauses: boolean; trimSilence: boolean }) {
    const project = await this.findOne(projectId);
    const direction = project.directions.find((d) => d.id === directionId);
    if (!direction) {
      throw new NotFoundException(`Creative Direction with ID ${directionId} not found in this project`);
    }

    // Update status to COLORING
    await this.prisma.project.update({
      where: { id: projectId },
      data: { status: 'COLORING' },
    });

    // 1. Queue Color Grading (custom LUT generation)
    await this.jobsService.addColorGradingJob(projectId, direction.title, project.cameraProfile || 'Unknown');

    // 2. Queue Smart Cleanup
    await this.jobsService.addCleanupJob(projectId, options);

    return this.findOne(projectId);
  }

  async export(projectId: string, formats: string[]) {
    await this.findOne(projectId);

    // Update status to EXPORTING
    await this.prisma.project.update({
      where: { id: projectId },
      data: { status: 'EXPORTING' },
    });

    // Queue Export Job
    await this.jobsService.addExportJob(projectId, formats);

    return this.findOne(projectId);
  }
}
