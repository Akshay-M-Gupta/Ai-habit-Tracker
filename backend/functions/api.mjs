import serverless from 'serverless-http';
import app from '../app.js';
import { connectDB, isDbConnected } from '../config/db.js';

const serve = serverless(app);
let pending;
export async function handler(event, context) {
  context.callbackWaitsForEmptyEventLoop = false;
  if (!isDbConnected() && process.env.MONGO_URI) {
    pending ??= connectDB({ retry: false }).finally(() => { pending = undefined; });
    await pending;
  }
  return serve(event, context);
}
