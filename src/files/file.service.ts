import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Service } from '../s3/s3.service';
import { FileRepository } from './file.repository';
import { PresignRequestDto, PresignResponseDto, ConfirmUploadDto, FileResponseDto } from './dto/file.dto';
import { randomUUID } from 'crypto';

@Injectable()
export class FileService {
  private readonly maxFileSize: number;
  private readonly allowedMimeTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'text/plain',
    'application/json',
  ];

  constructor(
    private s3: S3Service,
    private fileRepo: FileRepository,
    private config: ConfigService,
  ) {
    this.maxFileSize = this.config.get('MAX_FILE_SIZE', 10485760);
  }

  async generatePresignedUploadUrl(dto: PresignRequestDto): Promise<PresignResponseDto> {
    this.validateMimeType(dto.contentType);
    this.validateFileSize(dto.size);

    const extension = this.getFileExtension(dto.fileName);
    const objectKey = `${dto.ownerId}/${randomUUID()}${extension}`;
    const uploadUrl = await this.s3.generatePresignedUploadUrl(objectKey, dto.contentType);

    const file = await this.fileRepo.create({
      ownerId: dto.ownerId,
      bucket: this.s3.getBucket(),
      objectKey,
      mimeType: dto.contentType,
      size: dto.size,
    });

    return { uploadUrl, objectKey, fileId: file.id };
  }

  async confirmUpload(dto: ConfirmUploadDto): Promise<FileResponseDto> {
    const file = await this.fileRepo.findById(dto.fileId);
    if (!file) throw new NotFoundException('File not found');
    if (file.ownerId !== dto.ownerId) throw new ForbiddenException('Access denied');

    const exists = await this.s3.objectExists(file.objectKey);
    if (!exists) throw new BadRequestException('Upload not completed');

    return this.mapToResponse(file);
  }

  async getFile(id: string, ownerId: string): Promise<FileResponseDto> {
    const file = await this.fileRepo.findById(id);
    if (!file) throw new NotFoundException('File not found');
    if (file.ownerId !== ownerId) throw new ForbiddenException('Access denied');

    const downloadUrl = await this.s3.generatePresignedDownloadUrl(file.objectKey);
    return this.mapToResponse(file, downloadUrl);
  }

  async deleteFile(id: string, ownerId: string): Promise<void> {
    const file = await this.fileRepo.findById(id);
    if (!file) throw new NotFoundException('File not found');
    if (file.ownerId !== ownerId) throw new ForbiddenException('Access denied');

    await this.s3.deleteObject(file.objectKey);
    await this.fileRepo.softDelete(id);
  }

  async listFiles(ownerId: string): Promise<FileResponseDto[]> {
    const files = await this.fileRepo.findByOwner(ownerId);
    return files.map(file => this.mapToResponse(file));
  }

  private validateMimeType(mimeType: string): void {
    if (!this.allowedMimeTypes.includes(mimeType)) {
      throw new BadRequestException('File type not allowed');
    }
  }

  private validateFileSize(size: number): void {
    if (size > this.maxFileSize) {
      throw new BadRequestException('File size exceeds limit');
    }
  }

  private getFileExtension(fileName: string): string {
    const match = fileName.match(/\.[^.]+$/);
    return match ? match[0] : '';
  }

  private mapToResponse(file: any, downloadUrl?: string): FileResponseDto {
    return {
      id: file.id,
      ownerId: file.ownerId,
      bucket: file.bucket,
      objectKey: file.objectKey,
      mimeType: file.mimeType,
      size: file.size,
      createdAt: file.createdAt,
      downloadUrl,
    };
  }
}
