import { Module } from '@nestjs/common';
import { FileController } from './file.controller';
import { FileService } from './file.service';
import { FileRepository } from './file.repository';
import { S3Service } from '../s3/s3.service';

@Module({
  controllers: [FileController],
  providers: [FileService, FileRepository, S3Service],
})
export class FileModule {}
