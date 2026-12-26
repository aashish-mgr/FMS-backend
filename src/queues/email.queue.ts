import { Queue } from "bullmq";

import { connection } from "../config/redis";

export const emailQueue = new Queue("email-queue",{
    connection,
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