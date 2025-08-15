// functions/balance.js
import { getBlobs, readJSON, ok, bad } from './helpers.js';

export default async (event, context) => {
  if (event.httpMethod !== 'GET') return bad({ ok:false, error:'GET only' });
  const tag = (event.queryStringParameters?.tag || '').trim();
  if (!tag) return bad({ ok:false, error:'MISSING_TAG' });

  const store = await getBlobs();
  const balances = await readJSON(store, 'balances.json', {});
  const cur = Number(balances[tag] || 0);
  return ok({ ok:true, balance: cur });
}
