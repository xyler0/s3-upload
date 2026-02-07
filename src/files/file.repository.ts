import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { File } from '../../generated/prisma/client';

export interface CreateFileData {
  ownerId: string;
  bucket: string;
  objectKey: string;
  mimeType: string;
  size: number;
}

@Injectable()
export class FileRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateFileData): Promise<File> {
    return this.prisma.file.create({ data });
  }

  async findById(id: string): Promise<File | null> {
    return this.prisma.file.findFirst({
      where: { id, deletedAt: null },
    });
  }

  async findByOwner(ownerId: string): Promise<File[]> {
    return this.prisma.file.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async softDelete(id: string): Promise<File> {
    return this.prisma.file.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
