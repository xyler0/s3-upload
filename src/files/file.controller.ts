import { Controller, Post, Get, Delete, Body, Param, Query } from '@nestjs/common';
import { FileService } from './file.service';
import { PresignRequestDto, PresignResponseDto, ConfirmUploadDto, FileResponseDto } from './dto/file.dto';

@Controller('files')
export class FileController {
  constructor(private fileService: FileService) {}

  @Post('presign')
  async presign(@Body() dto: PresignRequestDto): Promise<PresignResponseDto> {
    return this.fileService.generatePresignedUploadUrl(dto);
  }

  @Post('confirm')
  async confirm(@Body() dto: ConfirmUploadDto): Promise<FileResponseDto> {
    return this.fileService.confirmUpload(dto);
  }

  @Get(':id')
  async getFile(@Param('id') id: string, @Query('ownerId') ownerId: string): Promise<FileResponseDto> {
    return this.fileService.getFile(id, ownerId);
  }

  @Delete(':id')
  async deleteFile(@Param('id') id: string, @Query('ownerId') ownerId: string): Promise<{ message: string }> {
    await this.fileService.deleteFile(id, ownerId);
    return { message: 'File deleted' };
  }

  @Get()
  async listFiles(@Query('ownerId') ownerId: string): Promise<FileResponseDto[]> {
    return this.fileService.listFiles(ownerId);
  }
}
