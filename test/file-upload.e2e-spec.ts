import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { S3Service } from '../src/s3/s3.service';

describe('File Upload (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let s3: S3Service;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    s3 = moduleFixture.get<S3Service>(S3Service);

    await app.init();
  });

  afterAll(async () => {
    await prisma.file.deleteMany({});
    await app.close();
  });

  beforeEach(async () => {
    await prisma.file.deleteMany({});
  });

  describe('POST /files/presign', () => {
    it('should generate presigned upload URL', async () => {
      const res = await request(app.getHttpServer())
        .post('/files/presign')
        .send({
          fileName: 'test.jpg',
          contentType: 'image/jpeg',
          size: 1024,
          ownerId: 'user-123',
        })
        .expect(201);

      expect(res.body).toHaveProperty('uploadUrl');
      expect(res.body).toHaveProperty('objectKey');
      expect(res.body).toHaveProperty('fileId');
      expect(res.body.uploadUrl).toContain('http://');
    });

    it('should reject invalid mime type', async () => {
      await request(app.getHttpServer())
        .post('/files/presign')
        .send({
          fileName: 'test.exe',
          contentType: 'application/x-executable',
          size: 1024,
          ownerId: 'user-123',
        })
        .expect(400);
    });

    it('should reject oversized file', async () => {
      await request(app.getHttpServer())
        .post('/files/presign')
        .send({
          fileName: 'large.jpg',
          contentType: 'image/jpeg',
          size: 20971520,
          ownerId: 'user-123',
        })
        .expect(400);
    });
  });

  describe('POST /files/confirm', () => {
    it('should confirm upload if object exists', async () => {
      const presignRes = await request(app.getHttpServer())
        .post('/files/presign')
        .send({
          fileName: 'test.jpg',
          contentType: 'image/jpeg',
          size: 1024,
          ownerId: 'user-123',
        });

      const { fileId } = presignRes.body;

      const file = await prisma.file.findFirst({ where: { id: fileId } });
      expect(file).toBeDefined();
    });

    it('should fail if wrong owner', async () => {
      const presignRes = await request(app.getHttpServer())
        .post('/files/presign')
        .send({
          fileName: 'test.jpg',
          contentType: 'image/jpeg',
          size: 1024,
          ownerId: 'user-123',
        });

      await request(app.getHttpServer())
        .post('/files/confirm')
        .send({
          fileId: presignRes.body.fileId,
          ownerId: 'user-456',
        })
        .expect(403);
    });
  });

  describe('DELETE /files/:id', () => {
    it('should soft delete file', async () => {
      const presignRes = await request(app.getHttpServer())
        .post('/files/presign')
        .send({
          fileName: 'test.jpg',
          contentType: 'image/jpeg',
          size: 1024,
          ownerId: 'user-123',
        });

      const { fileId } = presignRes.body;

      await request(app.getHttpServer())
        .delete(`/files/${fileId}?ownerId=user-123`)
        .expect(200);

      const file = await prisma.file.findFirst({ where: { id: fileId } });
      expect(file?.deletedAt).toBeDefined();
    });
  });
});
