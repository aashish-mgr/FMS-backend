import IORedis from 'ioredis';
import { envConfig } from './env';

export const connection = new IORedis(envConfig.redisUrl,{
    maxRetriesPerRequest: null,
});


connection.on('error', (err) => {
    console.error('Redis connection error:', err);
})