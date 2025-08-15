// utils/verify.js
// Verify SV1.<payload>.<sig> using ECDSA P-256 (public key only).
import { webcrypto as crypto } from 'node:crypto';

export function b64urlToBytes(s){
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = Buffer.from(s, 'base64');
  return new Uint8Array(bin);
}

export function b64ToBytes(b64){
  const bin = Buffer.from(b64, 'base64');
  return new Uint8Array(bin);
}

// Replace with your own SPKI (base64) public key
export const PUB_SPKI_BASE64 = "MIIBSzBJBgcqhkjOPQIBMBkGByqGSM49AgEwHAYIKoZIzj0DAQEDMQsDDAECAwQFBgcICQKjUzBRMB0GA1UdDgQWBBT3mJYvkhFfRPSb6lV9mNq9b9W0gTAfBgNVHSMEGDAWgBT3mJYvkhFfRPSb6lV9mNq9b9W0gTAPBgNVHRMBAf8EBTADAQH/MAoGCCqGSM49BAMCA0kAMEYCIQC1C0v0oCqWJbQ4XxC8oZ/0Qm0y6h2Qe8F5Qn4jQFLbSgIhALyW4Cjm8OQnQXcC7T1qg4p4wG7nQyqQm6oQnU1b6KcT";

export async function importPubKey(){
  const spki = b64ToBytes(PUB_SPKI_BASE64);
  return await crypto.subtle.importKey(
    'spki',
    spki,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['verify']
  );
}

export async function verifySV1(code){
  if (!code || !code.startsWith('SV1.')) return { ok:false, reason:'FORMAT' };
  const parts = code.split('.');
  if (parts.length !== 3) return { ok:false, reason:'FORMAT' };
  const p = b64urlToBytes(parts[1]);
  const s = b64urlToBytes(parts[2]);
  const pub = await importPubKey();
  const ok = await crypto.subtle.verify({ name:'ECDSA', hash:'SHA-256' }, pub, s, p);
  if (!ok) return { ok:false, reason:'BAD_SIG' };
  let payload;
  try{
    payload = JSON.parse(Buffer.from(p).toString('utf8'));
  }catch(e){
    return { ok:false, reason:'BAD_PAYLOAD' };
  }
  if (!payload || typeof payload !== 'object') return { ok:false, reason:'BAD_PAYLOAD' };
  if (!Number.isFinite(payload.amt) || payload.amt <= 0) return { ok:false, reason:'BAD_AMT' };
  if (!payload.serial) return { ok:false, reason:'NO_SERIAL' };
  if (payload.exp){
    const exp = Date.parse(payload.exp);
    if (Number.isFinite(exp) && Date.now() > exp) return { ok:false, reason:'EXPIRED' };
  }
  return { ok:true, payload };
}
