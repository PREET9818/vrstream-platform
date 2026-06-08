import { logger } from '../utils/logger';
export class EmailService {
  async sendVerification(email: string, token: string) {
    const url = `${process.env.APP_URL}/auth/verify-email?token=${token}`;
    logger.info({ email, url }, 'Sending verification email');
    // In production: use AWS SES
    // In dev: log the URL
    if (process.env.NODE_ENV === 'development') {
      logger.info({ verifyUrl: url }, 'DEV: Email verification link');
    }
  }
  async sendPasswordReset(email: string, name: string, token: string) {
    const url = `${process.env.APP_URL}/auth/reset-password?token=${token}`;
    logger.info({ email, url }, 'Sending password reset email');
    if (process.env.NODE_ENV === 'development') {
      logger.info({ resetUrl: url }, 'DEV: Password reset link');
    }
  }
}
