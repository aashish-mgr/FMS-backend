import { Queue } from "bullmq";

import { connection, queueConnection } from "../config/redis";

export const emailQueue = new Queue("email-queue",{
    connection: queueConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 1000, // Initial delay of 1 second
            },
        removeOnComplete: 100,
        removeOnFail: 500,
    }
});

