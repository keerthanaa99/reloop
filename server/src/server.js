import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import app from './app.js';

async function startServer() {
  try {
    await connectDB(env.mongodbUri);
    app.listen(env.port, () => {
      console.log(`ReLoop server listening on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
}

startServer();
