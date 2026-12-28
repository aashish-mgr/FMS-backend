import {connection} from '../config/redis';
import { Worker, UnrecoverableError } from 'bullmq';
import AuthService from '../modules/auth/auth.service';
import { AppError } from '../utils/AppError';

export const emailWorker = new Worker("email-queue",
    async (job) => {
        switch (job.name) {
            case "send-verification-email":
                const {userId} = job.data;
                try{
                await AuthService.sendEmailVerification(userId);
                }
                catch(error) {
                    if(error instanceof AppError) {
                        if(error.code === "EMAIL_ALREADY_VERIFIED") {
                            return;
                        }
                    if(error.code === "UNAUTHORIZED") {
                        throw new UnrecoverableError(error.message);
                    }
                }
                    throw error;
            }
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

async function shutdown() {
    await emailWorker.close();
    await connection.quit();
    process.exit(0);
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);