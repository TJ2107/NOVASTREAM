/**
 * Computes a deterministic salted hash for a 4-digit parental control PIN.
 * Uses Web Crypto SHA-256 when available with a synchronous pure-JS fallback
 * for environments where subtle crypto is unavailable.
 */
export async function hashParentalPin(pin: string): Promise<string> {
  const normalized = pin.replace(/\D/g, '').slice(0, 4);
  const input = `novastream-pin-v1:${normalized}`;

  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', data);
      const bytes = Array.from(new Uint8Array(digest));
      return 'sha256:' + bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback below
  }

  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i << 1);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `fnv:${(h1 >>> 0).toString(16)}-${(h2 >>> 0).toString(16)}`;
}

export async function verifyParentalPin(candidatePin: string, storedHash: string | null): Promise<boolean> {
  if (!storedHash) return true;
  const clean = candidatePin.replace(/\D/g, '').slice(0, 4);
  if (clean.length !== 4) return false;
  const computed = await hashParentalPin(clean);
  if (computed === storedHash) return true;

  // Fallback compatibility if hash was computed synchronously across browsers
  const input = `novastream-pin-v1:${clean}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i << 1);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return storedHash === `fnv:${(h1 >>> 0).toString(16)}-${(h2 >>> 0).toString(16)}`;
}
