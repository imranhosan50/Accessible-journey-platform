import app from './app.js';
import { env } from './config/env.js';
import { getStore } from './repositories/store.js';

await getStore();

app.listen(env.port, () => {
  console.log(`[ClearPath] API listening on http://localhost:${env.port}`);
});
