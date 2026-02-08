# File Upload S3

S3-compatible file upload with presigned URLs. No files touch application disk.

## Setup

```bash
docker-compose up -d
npm install
npm run prisma:generate
npm run prisma:migrate
npm run start:dev
```

## Why Object Storage

Application servers are ephemeral. Files stored on disk:
- Cannot scale horizontally
- Lost on container restart
- Expensive to backup
- Single point of failure

S3 solves this:
- Decoupled from application
- Infinite horizontal scale
- Built-in redundancy
- Pay per GB

## Presigned URL Flow

```
Client → POST /files/presign → App
  ← { uploadUrl, fileId }

Client → PUT uploadUrl → S3 (direct)
  ← 200 OK

Client → POST /files/confirm → App
  ← { file metadata }
```

Security: URLs expire in 5 minutes. S3 enforces content type.

## API Endpoints

**Generate Presigned URL**
```bash
POST /files/presign
{
  "fileName": "avatar.jpg",
  "contentType": "image/jpeg",
  "size": 204800,
  "ownerId": "user-123"
}
```

**Confirm Upload**
```bash
POST /files/confirm
{
  "fileId": "abc123",
  "ownerId": "user-123"
}
```

**Get File**
```bash
GET /files/:id?ownerId=user-123
```

**Delete File**
```bash
DELETE /files/:id?ownerId=user-123
```

## Security

- MIME type whitelist
- File size limits
- Ownership verification
- Presigned URL expiry
- Soft delete for recovery

## MinIO Setup

Access console: http://localhost:9001
- User: minioadmin
- Pass: minioadmin

## Testing

```bash
npm test
```

Verifies:
- Presigned URL generation
- Upload confirmation
- Unauthorized access blocked
- Soft delete behavior
