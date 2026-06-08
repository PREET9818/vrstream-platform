import { S3Client, CreateMultipartUploadCommand, CompleteMultipartUploadCommand, AbortMultipartUploadCommand, UploadPartCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Kafka } from "kafkajs";
import crypto from "node:crypto";
import path from "node:path";
import { prisma } from "../utils/prisma";
import { redis } from "../utils/redis";
import { logger } from "../utils/logger";
import { config } from "../config/config";
import { AppError } from "../utils/errors";
import type { UploadInitiateRequest } from "@vrstream/types";
const CHUNK_SIZE = 100 * 1024 * 1024;
const MAX_SIZE = 500 * 1024 * 1024 * 1024;
export class UploadService {
  private s3 = new S3Client({ region: config.AWS_REGION, ...(config.S3_ENDPOINT ? { endpoint: config.S3_ENDPOINT, forcePathStyle: true, credentials: { accessKeyId: config.AWS_ACCESS_KEY_ID, secretAccessKey: config.AWS_SECRET_ACCESS_KEY } } : {}) });
  private kafka = new Kafka({ brokers: config.KAFKA_BROKERS.split(",") });
  private producer = this.kafka.producer();
  async initiateUpload(userId: string, channelId: string, data: UploadInitiateRequest) {
    if (data.fileSizeBytes > MAX_SIZE) throw new AppError("FILE_TOO_LARGE", "Maximum file size is 500GB", 413);
    const allowed = ["video/mp4","video/quicktime","video/x-matroska","video/webm"];
    if (!allowed.includes(data.mimeType)) throw new AppError("INVALID_TYPE", `${data.mimeType} not supported`, 422);
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { storageQuotaBytes:true, storageUsedBytes:true } });
    if (!user) throw new AppError("NOT_FOUND", "User not found", 404);
    const remaining = Number(user.storageQuotaBytes) - Number(user.storageUsedBytes);
    if (data.fileSizeBytes > remaining) throw new AppError("QUOTA_EXCEEDED", `Storage quota exceeded. ${(remaining/1e9).toFixed(1)}GB remaining.`, 413);
    const uploadId = crypto.randomUUID();
    const ext = path.extname(data.filename).toLowerCase() || ".mp4";
    const rawKey = `raw/${channelId}/${uploadId}${ext}`;
    const totalChunks = Math.ceil(data.fileSizeBytes / CHUNK_SIZE);
    const mp = await this.s3.send(new CreateMultipartUploadCommand({ Bucket: config.S3_BUCKET, Key: rawKey, ContentType: data.mimeType, Metadata: { uploadId, userId, channelId, vrType: data.vrType } }));
    const s3UploadId = mp.UploadId!;
    const presignedUrls: string[] = [];
    for (let i = 1; i <= totalChunks; i++) {
      const url = await getSignedUrl(this.s3, new UploadPartCommand({ Bucket: config.S3_BUCKET, Key: rawKey, UploadId: s3UploadId, PartNumber: i }), { expiresIn: 7200 });
      presignedUrls.push(url);
    }
    const video = await prisma.video.create({ data: { channelId, uploaderId: userId, title: data.title, description: data.description, vrType: data.vrType as never, status: "uploading", rawFileKey: rawKey, tags: data.tags??[], category: data.category, visibility: (data.visibility as never)??("public" as never) } });
    await redis.setex(`upload:${uploadId}`, 86400, JSON.stringify({ uploadId, s3UploadId, rawKey, videoId: video.id, userId, channelId, totalChunks, status: "uploading" }));
    logger.info({ uploadId, videoId: video.id, userId }, "Upload initiated");
    return { uploadId, videoId: video.id, presignedUrls, chunkSize: CHUNK_SIZE, totalChunks, uploadKey: rawKey };
  }
  async completeUpload(uploadId: string, userId: string, parts: Array<{ ETag: string; PartNumber: number }>) {
    const raw = await redis.get(`upload:${uploadId}`);
    if (!raw) throw new AppError("NOT_FOUND", "Upload session not found or expired", 404);
    const state = JSON.parse(raw) as { s3UploadId:string; rawKey:string; videoId:string; userId:string; totalChunks:number; };
    if (state.userId !== userId) throw new AppError("FORBIDDEN", "Not your upload", 403);
    await this.s3.send(new CompleteMultipartUploadCommand({ Bucket: config.S3_BUCKET, Key: state.rawKey, UploadId: state.s3UploadId, MultipartUpload: { Parts: parts.sort((a,b)=>a.PartNumber-b.PartNumber) } }));
    await prisma.video.update({ where: { id: state.videoId }, data: { status: "processing" } });
    await this.producer.connect().catch(() => {});
    await this.producer.send({ topic: "video.uploaded", messages: [{ key: state.videoId, value: JSON.stringify({ videoId: state.videoId, uploadId, rawKey: state.rawKey, userId, timestamp: Date.now() }) }] }).catch(e => logger.error(e, "Kafka publish failed"));
    await redis.setex(`upload:${uploadId}:status`, 3600, JSON.stringify({ status: "transcoding", progress: 0, videoId: state.videoId }));
    await redis.del(`upload:${uploadId}`);
    logger.info({ uploadId, videoId: state.videoId }, "Upload complete");
    return { videoId: state.videoId, status: "processing" };
  }
  async abortUpload(uploadId: string, userId: string) {
    const raw = await redis.get(`upload:${uploadId}`);
    if (!raw) return;
    const state = JSON.parse(raw) as { s3UploadId:string; rawKey:string; videoId:string; userId:string; };
    if (state.userId !== userId) throw new AppError("FORBIDDEN", "Not your upload", 403);
    await this.s3.send(new AbortMultipartUploadCommand({ Bucket: config.S3_BUCKET, Key: state.rawKey, UploadId: state.s3UploadId })).catch(() => {});
    await prisma.video.update({ where: { id: state.videoId }, data: { status: "deleted" } });
    await redis.del(`upload:${uploadId}`);
  }
  async getUploadStatus(uploadId: string, userId: string) {
    const uploading = await redis.get(`upload:${uploadId}`);
    if (uploading) { const s = JSON.parse(uploading) as { userId:string }; if (s.userId !== userId) throw new AppError("FORBIDDEN","Forbidden",403); return { uploadId, status:"uploading", progress:0, videoId:null, transcodingProgress:0, errorMessage:null }; }
    const statusRaw = await redis.get(`upload:${uploadId}:status`);
    if (statusRaw) { const s = JSON.parse(statusRaw) as { status:string; progress:number; videoId?:string }; return { uploadId, status:s.status, progress:100, videoId:s.videoId??null, transcodingProgress:s.progress, errorMessage:null }; }
    throw new AppError("NOT_FOUND","Upload not found",404);
  }
}
