export class PresignRequestDto {
  fileName!: string;
  contentType!: string;
  size!: number;
  ownerId!: string;
}

export class PresignResponseDto {
  uploadUrl!: string;
  objectKey!: string;
  fileId!: string;
}

export class ConfirmUploadDto {
  fileId!: string;
  ownerId!: string;
}

export class FileResponseDto {
  id!: string;
  ownerId!: string;
  bucket!: string;
  objectKey!: string;
  mimeType!: string;
  size!: number;
  createdAt!: Date;
  downloadUrl?: string;
}
