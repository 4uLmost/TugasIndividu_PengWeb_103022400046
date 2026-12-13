import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { ParseTaskDto } from './dto/parse-task.dto.js';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('parse-task')
  @HttpCode(200)
  parseTask(@Body() dto: ParseTaskDto) {
    return this.aiService.parseTaskDraft(dto.text);
  }
}
