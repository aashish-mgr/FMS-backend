import IORedis from 'ioredis';
import { envConfig } from './env';

export const connection = new IORedis(envConfig.redisUrl);