import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from "node:crypto";

// Only encrypted annual plans go to object storage. Never upload the Mac journal.
export const planKey = "growth/plans/v1";
function key() {
  const secret = process.env.R2_SECRET_ACCESS_KEY;
  if (!secret) throw Error("Missing plan configuration");
  return Buffer.from(
    hkdfSync("sha256", secret, "Project2030", "annual-plans-v1", 32),
  );
}
export function seal(plaintext: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const bytes = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), bytes]);
}
export function unseal(bytes: Buffer) {
  const cipher = createDecipheriv("aes-256-gcm", key(), bytes.subarray(0, 12));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([
    cipher.update(bytes.subarray(28)),
    cipher.final(),
  ]).toString("utf8");
}
