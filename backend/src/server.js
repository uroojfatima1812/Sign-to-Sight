// Server startup (manual section 2.4)
import app from './app.js';
import { env, checkEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';

const { errors, warnings } = checkEnv();
warnings.forEach((w) => console.warn(`[config] ${w}`));
if (errors.length) {
  errors.forEach((e) => console.error(`[config] ${e}`));
  process.exit(1);
}
let server;
async function start() {
  try {
    const conn = await connectDB();
    console.log(`MongoDB connected: ${conn.host}/${conn.name}`);
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    console.error('Make sure MongoDB is running (or update MONGO_URI in backend/.env).');
    process.exit(1);
  }
  server = app.listen(env.port, () => console.log(`API running on http://localhost:${env.port} (${env.nodeEnv})${env.serveFrontend ? ' - also serving the built frontend' : ''}`));
}
// Finish in-flight requests, then close the database (clean redeploys)
async function shutdown(signal) {
  console.log(`${signal} received: shutting down...`);
  setTimeout(() => process.exit(1), 10000).unref();
  if (server) await new Promise((resolve) => server.close(resolve));
  await disconnectDB().catch(() => {});
  process.exit(0);
}
['SIGINT', 'SIGTERM'].forEach((s) => process.on(s, () => shutdown(s)));
process.on('unhandledRejection', (reason) => console.error('Unhandled promise rejection:', reason));
start();
