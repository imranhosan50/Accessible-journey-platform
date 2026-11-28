import { env } from '../config/env.js';
import { createJsonStore } from './jsonStore.js';
import { createMongoStore } from './mongoStore.js';

let storePromise;

export async function getStore() {
  if (!storePromise) {
    storePromise = env.mongodbUri ? createMongoStore(env.mongodbUri) : createJsonStore(env.serverDir);
    storePromise.then((store) => {
      console.log(
        `[ClearPath] Data store: ${store.kind === 'mongodb' ? 'MongoDB' : 'local JSON (development)'}`
      );
    });
  }
  return storePromise;
}

export const store = new Proxy({}, {
  get(_target, property) {
    return (...args) => getStore().then((instance) => instance[property](...args));
  }
});
