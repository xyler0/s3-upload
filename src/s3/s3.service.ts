import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class S3Service {
  private readonly logger = new Logger(S3Service.name);
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly urlExpiry: number;

  constructor(private config: ConfigService) {
    this.client = new S3Client({
     endpoint: this.config.getOrThrow<string>('S3_ENDPOINT'),
     region: this.config.getOrThrow<string>('S3_REGION'),
     credentials: {
       accessKeyId: this.config.getOrThrow<string>('S3_ACCESS_KEY'),
       secretAccessKey: this.config.getOrThrow<string>('S3_SECRET_KEY'),
    },
    forcePathStyle: true,
  });

    this.bucket = this.config.getOrThrow<string>('S3_BUCKET');
    this.urlExpiry = this.config.get('PRESIGNED_URL_EXPIRY', 300);
  }

  async generatePresignedUploadUrl(objectKey: string, contentType: string): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: objectKey,
      ContentType: contentType,
    });
    return getSignedUrl(this.client, command, { expiresIn: this.urlExpiry });
  }

  async generatePresignedDownloadUrl(objectKey: string): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: objectKey,
    });
    return getSignedUrl(this.client, command, { expiresIn: this.urlExpiry });
  }

  async deleteObject(objectKey: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: objectKey,
    }));
    this.logger.log(`Deleted object: ${objectKey}`);
  }

  async objectExists(objectKey: string): Promise<boolean> {
    try {
      await this.client.send(new HeadObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
      }));
      return true;
    } catch {
      return false;
    }
  }

  getBucket(): string {
    return this.bucket;
  }
}
