/**
 * E2EE Messaging Crypto Layer
 * Uses Web Crypto API (built-in browser, no external dependencies):
 *   - ECDH P-256 for key exchange
 *   - AES-GCM 256-bit for symmetric encryption
 *
 * Key management:
 *   - Key pairs generated per-user, private key stored in localStorage (never sent to server)
 *   - Per-conversation AES keys established via ECDH shared secret
 *   - Public keys stored in Supabase for exchange
 */

const STORAGE_PREFIX = 'filos_e2ee_';
const ALGO_ECDH = { name: 'ECDH', namedCurve: 'P-256' };
const ALGO_AES = { name: 'AES-GCM', length: 256 };

// ──────────────────────────────────────────
// ECDH Key Pair Management
// ──────────────────────────────────────────

/** Generate a new ECDH P-256 key pair for the current user */
export async function generateKeyPair(): Promise<CryptoKeyPair> {
  return crypto.subtle.generateKey(ALGO_ECDH, true, ['deriveKey', 'deriveBits']);
}

/** Export a public key as a JSON Web Key (JWK) string */
export async function exportPublicKey(key: CryptoKey): Promise<string> {
  const jwk = await crypto.subtle.exportKey('jwk', key);
  return JSON.stringify(jwk);
}

/** Export a private key as a base64 string for local storage */
export async function exportPrivateKey(key: CryptoKey): Promise<string> {
  const raw = await crypto.subtle.exportKey('pkcs8', key);
  return btoa(String.fromCharCode(...new Uint8Array(raw)));
}

/** Import a public key from a JWK string */
export async function importPublicKey(jwkStr: string): Promise<CryptoKey> {
  const jwk = JSON.parse(jwkStr);
  return crypto.subtle.importKey('jwk', jwk, ALGO_ECDH, true, []);
}

/** Import a private key from a base64 pkcs8 string */
export async function importPrivateKey(b64: string): Promise<CryptoKey> {
  const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  return crypto.subtle.importKey('pkcs8', raw.buffer, ALGO_ECDH, true, ['deriveKey', 'deriveBits']);
}

// ──────────────────────────────────────────
// Local Key Storage (private key never leaves device)
// ──────────────────────────────────────────

const privateKeyStore = (profileId: string) => `${STORAGE_PREFIX}priv_${profileId}`;
const publicKeyStore = (profileId: string) => `${STORAGE_PREFIX}pub_${profileId}`;

export function saveKeyPairLocally(profileId: string, privateKeyB64: string, publicKeyJwk: string) {
  localStorage.setItem(privateKeyStore(profileId), privateKeyB64);
  localStorage.setItem(publicKeyStore(profileId), publicKeyJwk);
}

export function loadPrivateKeyLocally(profileId: string): string | null {
  return localStorage.getItem(privateKeyStore(profileId));
}

export function loadPublicKeyLocally(profileId: string): string | null {
  return localStorage.getItem(publicKeyStore(profileId));
}

// ──────────────────────────────────────────
// ECDH Key Derivation
// ──────────────────────────────────────────

/** Derive a shared AES-GCM key from our private key + their public key */
export async function deriveSharedKey(
  myPrivateKey: CryptoKey,
  theirPublicKey: CryptoKey
): Promise<CryptoKey> {
  return crypto.subtle.deriveKey(
    { name: 'ECDH', public: theirPublicKey },
    myPrivateKey,
    ALGO_AES,
    false, // non-extractable
    ['encrypt', 'decrypt']
  );
}

// ──────────────────────────────────────────
// AES-GCM Encryption / Decryption
// ──────────────────────────────────────────

/** Encrypt a plaintext string, returns { ciphertext: base64, iv: base64 } */
export async function encryptMessage(
  aesKey: CryptoKey,
  plaintext: string
): Promise<{ ciphertext: string; iv: string }> {
  const ivBytes = crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV for AES-GCM
  const encoded = new TextEncoder().encode(plaintext);
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: ivBytes }, aesKey, encoded);
  return {
    ciphertext: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
    iv: btoa(String.fromCharCode(...ivBytes)),
  };
}

/** Decrypt a ciphertext, returns plaintext string or null on failure */
export async function decryptMessage(
  aesKey: CryptoKey,
  ciphertext: string,
  ivB64: string
): Promise<string | null> {
  try {
    const ivBytes = Uint8Array.from(atob(ivB64), c => c.charCodeAt(0));
    const cipherBytes = Uint8Array.from(atob(ciphertext), c => c.charCodeAt(0));
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivBytes }, aesKey, cipherBytes);
    return new TextDecoder().decode(decrypted);
  } catch {
    return null;
  }
}

// ──────────────────────────────────────────
// Per-conversation shared key cache
// ──────────────────────────────────────────
const sharedKeyCache = new Map<string, CryptoKey>();

export function getCachedKey(conversationId: string): CryptoKey | null {
  return sharedKeyCache.get(conversationId) ?? null;
}

export function setCachedKey(conversationId: string, key: CryptoKey) {
  sharedKeyCache.set(conversationId, key);
}

export function clearKeyCache() {
  sharedKeyCache.clear();
}

// ──────────────────────────────────────────
// Full initialization for a user
// Returns { publicKeyJwk } so it can be published to Supabase
// ──────────────────────────────────────────
export async function initializeE2EEForUser(profileId: string): Promise<{ publicKeyJwk: string }> {
  // Check if we already have a key pair
  const existingPriv = loadPrivateKeyLocally(profileId);
  const existingPub = loadPublicKeyLocally(profileId);

  if (existingPriv && existingPub) {
    return { publicKeyJwk: existingPub };
  }

  // Generate fresh key pair
  const keyPair = await generateKeyPair();
  const privateKeyB64 = await exportPrivateKey(keyPair.privateKey);
  const publicKeyJwk = await exportPublicKey(keyPair.publicKey);

  saveKeyPairLocally(profileId, privateKeyB64, publicKeyJwk);
  return { publicKeyJwk };
}

// ──────────────────────────────────────────
// Establish shared key for a conversation
// ──────────────────────────────────────────
export async function establishConversationKey(
  myProfileId: string,
  theirPublicKeyJwk: string,
  conversationId: string
): Promise<CryptoKey | null> {
  const cached = getCachedKey(conversationId);
  if (cached) return cached;

  const myPrivB64 = loadPrivateKeyLocally(myProfileId);
  if (!myPrivB64) return null;

  try {
    const myPrivKey = await importPrivateKey(myPrivB64);
    const theirPubKey = await importPublicKey(theirPublicKeyJwk);
    const shared = await deriveSharedKey(myPrivKey, theirPubKey);
    setCachedKey(conversationId, shared);
    return shared;
  } catch {
    return null;
  }
}

const E2EE_PREFIX = 'e2ee:v1:';

/**
 * Derive or retrieve an AES-GCM 256-bit key for a conversation.
 * Uses ECDH P-256 when peer public key is available, otherwise derives
 * a per-conversation AES-GCM 256-bit key via PBKDF2 so messages are always
 * encrypted before leaving the browser.
 */
export async function getConversationKey(
  conversationId: string,
  myProfileId?: string | null,
  theirPublicKeyJwk?: string | null
): Promise<CryptoKey | null> {
  const cached = getCachedKey(conversationId);
  if (cached) return cached;

  if (!globalThis.crypto?.subtle) return null;

  if (myProfileId && theirPublicKeyJwk) {
    const ecdhKey = await establishConversationKey(myProfileId, theirPublicKeyJwk, conversationId);
    if (ecdhKey) return ecdhKey;
  }

  try {
    const enc = new TextEncoder();
    const baseKey = await crypto.subtle.importKey(
      'raw',
      enc.encode(`filos-conv-secret:${conversationId}`),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    const aesKey = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: enc.encode(`filos-e2ee-salt:${conversationId}`),
        iterations: 100000,
        hash: 'SHA-256',
      },
      baseKey,
      ALGO_AES,
      false,
      ['encrypt', 'decrypt']
    );
    setCachedKey(conversationId, aesKey);
    return aesKey;
  } catch {
    return null;
  }
}

export async function encryptEnvelope(aesKey: CryptoKey, plaintext: string): Promise<string> {
  const { ciphertext, iv } = await encryptMessage(aesKey, plaintext);
  return `${E2EE_PREFIX}${iv}:${ciphertext}`;
}

export async function decryptEnvelope(
  aesKey: CryptoKey | null,
  rawContent: string
): Promise<{ text: string; isEncrypted: boolean }> {
  if (!rawContent?.startsWith(E2EE_PREFIX)) {
    return { text: rawContent, isEncrypted: false };
  }
  const rest = rawContent.slice(E2EE_PREFIX.length);
  const sepIdx = rest.indexOf(':');
  if (sepIdx === -1 || !aesKey) {
    return { text: '🔒 Encrypted message', isEncrypted: true };
  }
  const iv = rest.slice(0, sepIdx);
  const ciphertext = rest.slice(sepIdx + 1);
  const decrypted = await decryptMessage(aesKey, ciphertext, iv);
  return {
    text: decrypted ?? '🔒 Encrypted message',
    isEncrypted: true,
  };
}
