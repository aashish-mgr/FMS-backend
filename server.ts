import app from "./src/app";
import dotenv from 'dotenv'
import {connectDb} from "./src/config/database"
import { envConfig } from "./src/config/env";
dotenv.config();

const port = Number(process.env.PORT) || 3000;

if (process.env.NODE_ENV === "production" && !envConfig.smtpHost) {
  console.warn(
    "[config] SMTP is not configured. Password reset, email verification, and invitation emails will not be delivered.",
  );
}
if (process.env.NODE_ENV === "production" && envConfig.STORAGE_PROVIDER === "local") {
  console.warn(
    "[config] STORAGE_PROVIDER=local in production. Uploads are written to local disk and may be lost on redeploy.",
  );
}

const startServer = async () => {
  await connectDb();
  app.listen(port, () => {
  console.log(`app is listening on ${port}`);
});
}

startServer();

