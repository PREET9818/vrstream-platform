import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { prisma } from '../utils/prisma';
import { redis } from '../utils/redis';
import { logger } from '../utils/logger';
import { config } from '../config/config';
import { AppError } from '../utils/errors';
import { EmailService } from './email.service';
import type { FastifyInstance } from 'fastify';

let _app: FastifyInstance | null = null;
export function setFastifyApp(app: FastifyInstance) { _app = app; }

const emailSvc = new EmailService();

export class AuthService {
  async register(data: { username: string; email: string; password: string; displayName?: string }) {
    const existing = await prisma.user.findFirst({ where: { OR: [{ email: data.email }, { username: data.username }] }, select: { email: true, username: true } });
    if (existing?.email === data.email) throw new AppError('EMAIL_TAKEN', 'Email already registered', 409);
    if (existing?.username === data.username) throw new AppError('USERNAME_TAKEN', 'Username taken', 409);
    const passwordHash = await bcrypt.hash(data.password, config.BCRYPT_ROUNDS);
    const user = await prisma.user.create({ data: { username: data.username, email: data.email, passwordHash, displayName: data.displayName ?? data.username } });
    this.sendVerificationEmail(user.id, user.email).catch(e => logger.error(e, 'Verification email failed'));
    logger.info({ userId: user.id }, 'User registered');
    return { user: this.sanitize(user), message: 'Registration successful. Please verify your email.' };
  }

  async login(data: { email: string; password: string; ipAddress?: string; userAgent?: string }) {
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    const dummyHash = '$2a$12$aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
    await bcrypt.compare(data.password, user?.passwordHash ?? dummyHash);
    if (!user || !user.passwordHash) throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
    if (user.status === 'banned') throw new AppError('ACCOUNT_BANNED', 'Account banned', 403);
    if (user.status === 'suspended') throw new AppError('ACCOUNT_SUSPENDED', 'Account suspended', 403);
    if (!user.emailVerified) throw new AppError('EMAIL_NOT_VERIFIED', 'Please verify your email first', 403);
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const tokens = await this.generateTokens(user.id, user.email, user.role, data.ipAddress, data.userAgent);
    logger.info({ userId: user.id }, 'User logged in');
    return { user: this.sanitize(user), tokens };
  }

  async logout(refreshToken: string, userId: string) {
    const hash = this.hash(refreshToken);
    await prisma.refreshToken.updateMany({ where: { tokenHash: hash, userId }, data: { revoked: true } });
    await redis.setex(`blacklist:${hash}`, 60 * 60 * 24 * 30, '1');
    logger.info({ userId }, 'User logged out');
  }

  async refreshTokens(data: { refreshToken: string; ipAddress?: string; userAgent?: string }) {
    const hash = this.hash(data.refreshToken);
    const bl = await redis.get(`blacklist:${hash}`);
    if (bl) throw new AppError('TOKEN_REVOKED', 'Token revoked', 401);
    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hash }, include: { user: true } });
    if (!stored || stored.revoked) throw new AppError('TOKEN_INVALID', 'Invalid refresh token', 401);
    if (stored.expiresAt < new Date()) throw new AppError('TOKEN_EXPIRED', 'Token expired', 401);
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });
    const tokens = await this.generateTokens(stored.userId, stored.user.email, stored.user.role, data.ipAddress, data.userAgent);
    return { tokens };
  }

  async verifyEmail(token: string) {
    const userId = await redis.get(`email:verify:${token}`);
    if (!userId) throw new AppError('TOKEN_INVALID', 'Verification token invalid or expired', 400);
    await prisma.user.update({ where: { id: userId }, data: { emailVerified: true } });
    await redis.del(`email:verify:${token}`);
    logger.info({ userId }, 'Email verified');
  }

  async resendVerification(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user && !user.emailVerified) await this.sendVerificationEmail(user.id, user.email);
  }

  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return;
    const token = crypto.randomBytes(32).toString('hex');
    await redis.setex(`password:reset:${token}`, config.PASSWORD_RESET_TTL_HOURS * 3600, user.id);
    await emailSvc.sendPasswordReset(user.email, user.displayName ?? user.username, token);
  }

  async resetPassword(token: string, newPassword: string) {
    const userId = await redis.get(`password:reset:${token}`);
    if (!userId) throw new AppError('TOKEN_INVALID', 'Reset token invalid or expired', 400);
    const hash = await bcrypt.hash(newPassword, config.BCRYPT_ROUNDS);
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { passwordHash: hash } }),
      prisma.refreshToken.updateMany({ where: { userId }, data: { revoked: true } }),
    ]);
    await redis.del(`password:reset:${token}`);
  }

  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { channels: { select: { id: true, handle: true, name: true, avatarUrl: true } } } });
    if (!user) throw new AppError('NOT_FOUND', 'User not found', 404);
    return { ...this.sanitize(user), channels: user.channels };
  }

  private async generateTokens(userId: string, email: string, role: string, ipAddress?: string, userAgent?: string) {
    if (!_app) throw new Error('App not initialized');
    const accessToken = _app.jwt.sign({ sub: userId, email, role, jti: crypto.randomUUID() }, { expiresIn: '7d' });
    const raw = crypto.randomBytes(64).toString('hex');
    const tokenHash = this.hash(raw);
    const expiresAt = new Date(Date.now() + config.REFRESH_TOKEN_TTL_DAYS * 86400000);
    await prisma.refreshToken.create({ data: { userId, tokenHash, expiresAt, ipAddress, userAgent } });
    return { accessToken, refreshToken: raw, expiresAt: expiresAt.toISOString() };
  }

  private async sendVerificationEmail(userId: string, email: string) {
    const token = crypto.randomBytes(32).toString('hex');
    await redis.setex(`email:verify:${token}`, config.EMAIL_VERIFICATION_TTL_HOURS * 3600, userId);
    await emailSvc.sendVerification(email, token);
  }

  private hash(token: string) { return crypto.createHash('sha256').update(token).digest('hex'); }

  private sanitize(user: Record<string, unknown>) {
    const { passwordHash: _pw, ...safe } = user as { passwordHash?: string; [k: string]: unknown };
    return { ...safe, storageQuotaBytes: Number(safe.storageQuotaBytes ?? 0), storageUsedBytes: Number(safe.storageUsedBytes ?? 0) };
  }
}

