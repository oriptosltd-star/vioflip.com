// Handover encryption (AES-256-GCM). Source: CONTRACTS.md §3.
// Key ONLY from env HANDOVER_ENCRYPTION_KEY (32-byte hex, see .env.example).
// Format: iv:ciphertext:tag, each base64. Never log plaintext payloads.

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function encryptionKey(): Buffer {
  const hex = process.env.HANDOVER_ENCRYPTION_KEY;
  if (!hex) {
    throw new Error(
      "HANDOVER_ENCRYPTION_KEY is not set — generate one with: openssl rand -hex 32",
    );
  }
  const key = Buffer.from(hex, "hex");
  if (key.length !== 32) {
    throw new Error(
      "HANDOVER_ENCRYPTION_KEY must be 32 bytes (64 hex characters)",
    );
  }
  return key;
}

export function encryptHandover(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [iv, ciphertext, tag].map((b) => b.toString("base64")).join(":");
}

export function decryptHandover(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid handover payload format");
  }
  const [iv, ciphertext, tag] = parts.map((p) => Buffer.from(p, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString("utf8");
}
