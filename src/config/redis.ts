import IORedis from 'ioredis';
import { envConfig } from './env';

export const connection = new IORedis(envConfig.redisUrl,{
    maxRetriesPerRequest: null,
});

export const queueConnection = new IORedis(envConfig.redisUrl,{
    maxRetriesPerRequest: 1,
    connectTimeout: 3000,
});

connection.on('error', (err) => {
    console.error('Redis connection error:', err);
})

queueConnection.on('error', (err) => {
    console.error('Redis queue connection error:', err);
});