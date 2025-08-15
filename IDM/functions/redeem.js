// functions/redeem.js
import { verifySV1 } from '../utils/verify.js';
import { getBlobs, readJSON, writeJSON, ok, bad, forbidden } from './helpers.js';

export default async (event, context) => {
  if (event.httpMethod !== 'POST') return bad({ ok:false, error:'POST only' });
  let body;
  try{ body = JSON.parse(event.body || '{}'); }catch{ return bad({ ok:false, error:'BAD_JSON' }); }
  const code = (body.code || '').trim();
  const tag  = (body.tag  || '').trim(); // device/user key
  if (!code || !tag) return bad({ ok:false, error:'MISSING_CODE_OR_TAG' });

  const v = await verifySV1(code);
  if (!v.ok) return forbidden({ ok:false, error:'INVALID_CODE', reason:v.reason });

  const { payload } = v;
  // Optional audience/quiz binding
  if (payload.tag && payload.tag !== tag) {
    return forbidden({ ok:false, error:'WRONG_DEVICE' });
  }

  // Storage
  const store = await getBlobs();
  const serials = await readJSON(store, 'serials.json', {});
  if (serials[payload.serial]){
    return forbidden({ ok:false, error:'ALREADY_USED_GLOBAL' });
  }

  const balances = await readJSON(store, 'balances.json', {});
  const cur = Number(balances[tag] || 0);
  const next = cur + Number(payload.amt || 0);
  balances[tag] = next;
  serials[payload.serial] = { usedAt: Date.now(), tag };

  await writeJSON(store, 'balances.json', balances);
  await writeJSON(store, 'serials.json', serials);

  return ok({ ok:true, added: payload.amt, balance: next, serial: payload.serial });
}
