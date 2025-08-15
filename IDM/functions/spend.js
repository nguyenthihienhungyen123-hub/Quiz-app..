// functions/spend.js
// Deduct coins on server to prevent client-side tampering.
import { getBlobs, readJSON, writeJSON, ok, bad, forbidden } from './helpers.js';

export default async (event, context) => {
  if (event.httpMethod !== 'POST') return bad({ ok:false, error:'POST only' });
  let body;
  try{ body = JSON.parse(event.body || '{}'); }catch{ return bad({ ok:false, error:'BAD_JSON' }); }
  const tag = (body.tag || '').trim();
  const amt = Number(body.amt || 0);
  if (!tag || !Number.isFinite(amt) || amt <= 0) return bad({ ok:false, error:'MISSING_TAG_OR_BAD_AMT' });

  const store = await getBlobs();
  const balances = await readJSON(store, 'balances.json', {});
  const cur = Number(balances[tag] || 0);
  if (cur < amt) return forbidden({ ok:false, error:'INSUFFICIENT_FUNDS', balance: cur });

  const next = cur - amt;
  balances[tag] = next;
  await writeJSON(store, 'balances.json', balances);

  return ok({ ok:true, spent: amt, balance: next });
}
