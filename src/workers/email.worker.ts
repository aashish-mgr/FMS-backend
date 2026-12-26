import {connection} from '../config/redis';
import { Worker } from 'bullmq';
import AuthService from '../modules/auth/auth.service';

export const emailWorker = new Worker("email-queue",
    async (job) => {
        switch (job.name) {
            case "send-verification-email":
                const {userId} = job.data;
                await AuthService.sendEmailVerification(userId);
                break;

            default:
                throw new Error(`Unknown job name: ${job.name}`);
        }
    },
    {connection, concurrency: 5}
)

emailWorker.on('completed', (job) => {
    console.log(`Job ${job.id} has completed!`);
});

emailWorker.on('failed', (job, err) => {
    console.error(`Job ${job?.id} has failed with error: ${err.message}`);
});

process.on("SIGTERM", async () => {
  await emailWorker.close();
  process.exit(0);
});