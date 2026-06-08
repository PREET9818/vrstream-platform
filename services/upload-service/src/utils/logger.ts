import pino from 'pino';
export const logger = pino({ base: { service: 'upload-service' } });
