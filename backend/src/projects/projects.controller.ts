import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { ProjectsService } from './projects.service';
import { existsSync, mkdirSync } from 'fs';

// Local storage configuration for uploads
const storageDir = join(__dirname, '..', '..', 'uploads');
if (!existsSync(storageDir)) {
  mkdirSync(storageDir, { recursive: true });
}

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('video', {
      storage: diskStorage({
        destination: storageDir,
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `${file.fieldname}-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.originalname.match(/\.(mp4|mov|avi|mkv)$/)) {
          return cb(new BadRequestException('Only video files are allowed!'), false);
        }
        cb(null, true);
      },
    }),
  )
  async create(
    @UploadedFile() file: Express.Multer.File,
    @Body('name') name: string,
    @Body('prompt') prompt: string,
  ) {
    if (!file) {
      throw new BadRequestException('Video file is required');
    }
    if (!name || !prompt) {
      throw new BadRequestException('Project name and AI prompt are required');
    }
    return this.projectsService.create(name, prompt, file.path);
  }

  @Get()
  async findAll() {
    return this.projectsService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.projectsService.findOne(id);
  }

  @Post(':id/apply')
  async applyDirection(
    @Param('id') id: string,
    @Body('directionId') directionId: string,
    @Body('removePauses') removePauses: boolean,
    @Body('trimSilence') trimSilence: boolean,
  ) {
    return this.projectsService.applyDirection(id, directionId, {
      removePauses: !!removePauses,
      trimSilence: !!trimSilence,
    });
  }

  @Post(':id/export')
  async export(@Param('id') id: string, @Body('formats') formats: string[]) {
    if (!formats || !Array.isArray(formats) || formats.length === 0) {
      throw new BadRequestException('At least one export format is required');
    }
    return this.projectsService.export(id, formats);
  }
}
