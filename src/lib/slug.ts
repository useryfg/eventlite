import { randomBytes } from "node:crypto";

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"; // 去掉易混淆的 l/o/0/1

/** 生成一个短、可读、不易撞的公开链接标识 */
export function generateSlug(prefix = "ev"): string {
  const bytes = randomBytes(8);
  let out = "";
  for (const b of bytes) {
    out += ALPHABET[b % ALPHABET.length];
  }
  return `${prefix}-${out}`;
}

/** 自定义 slug 的合法性：小写字母、数字、连字符 */
export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
