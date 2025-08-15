// functions/helpers.js
import { getStore } from '@netlify/blobs';

export async function getBlobs(){
  const store = getStore('quiz-coins'); // namespace
  return store;
}

export async function readJSON(store, key, fallback){
  const raw = await store.get(key, { type: 'text' });
  if (!raw) return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}

export async function writeJSON(store, key, obj){
  await store.set(key, JSON.stringify(obj));
}

export function ok(body){ return resp(200, body); }
export function bad(body){ return resp(400, body); }
export function forbidden(body){ return resp(403, body); }
export function resp(status, body){
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
  });
}

export async function getBody(event){
  try{ return await event.json(); }catch{ return null; }
}
