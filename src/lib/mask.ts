// Contact masking for chat. Source: docs/api-data-model.md §1/§2.7,
// docs/escrow-payments.md (chat masking). Applied on write AND on read.
// Strips/replaces: phone numbers (international + PK formats), emails,
// messenger/WhatsApp/Telegram handles and links, wallet/crypto addresses,
// payment links, and outside-payment mentions. Replacement: "[hidden]".

const HIDDEN = "[hidden]";

// Payment / messenger domains whose links are always masked.
const PAYMENT_LINK_RE =
  /(?:https?:\/\/|www\.)[^\s<>"')]*?(?:paypal|wise|venmo|cash\.app|revolut|payoneer|skrill|neteller|binance|coinbase|kraken|jazzcash|easypaisa|sadapay|nayapay|westernunion|moneygram|payeer|perfectmoney|usdt|blockchain\.com|pay|wallet|crypto|send-money)[^\s<>"')]*/gi;

const MESSENGER_LINK_RE =
  /(?:https?:\/\/)?(?:t\.me|telegram\.me|wa\.me|m\.me|messenger\.com)\/[^\s<>"')]*/gi;

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

// Crypto / wallet addresses: ETH/BNB 0x, BTC legacy + bech32, TRON.
const WALLET_RE =
  /\b0x[a-fA-F0-9]{40}\b|\bbc1[a-z0-9]{25,90}\b|\b[13][a-zA-Z0-9]{25,34}\b|\bT[a-zA-Z0-9]{33}\b/g;

// Phones: +92 / 0092 / 03XX Pakistani mobiles, then generic international.
const PK_PHONE_RE =
  /(?:\+92|0092|92)[\s\-]?3\d{2}[\s\-]?\d{7}\b|\b03\d{2}[\s\-]?\d{7}\b/g;
const INTL_PHONE_RE =
  /\+\d{1,3}[\s\-().]*\d[\d\s\-().]{6,}\d/g;
const LONG_DIGITS_RE = /\b\d[\d\s\-]{8,}\d\b/g;

// Handles: @username, and "telegram/whatsapp/signal/..." + handle mentions.
const HANDLE_RE = /@[A-Za-z0-9_]{3,}/g;
const MESSENGER_NAME_RE =
  /\b(?:whatsapp|telegram|signal|viber|imo|wechat|line|skype|discord)[\s:]*@?[A-Za-z0-9_.]{3,}/gi;

// Outside-payment mentions: "pay/send/transfer ... via USDT/JazzCash/...".
const OUTSIDE_PAYMENT_RE =
  /\b(?:pay|send|transfer|deposit)\b[^.\n]{0,50}\b(?:usdt|jazzcash|easypaisa|paypal|wise|binance|bank|western union|moneygram|crypto|bitcoin|trc20|bep20)\b/gi;
const PAY_DIRECTLY_RE = /\bpay\s+(?:outside|directly|me\s+directly)\b/gi;

const PATTERNS: RegExp[] = [
  EMAIL_RE,
  MESSENGER_LINK_RE,
  PAYMENT_LINK_RE,
  WALLET_RE,
  PK_PHONE_RE,
  INTL_PHONE_RE,
  LONG_DIGITS_RE,
  HANDLE_RE,
  MESSENGER_NAME_RE,
  OUTSIDE_PAYMENT_RE,
  PAY_DIRECTLY_RE,
];

export function maskContacts(body: string): string {
  let out = body;
  for (const re of PATTERNS) {
    re.lastIndex = 0;
    out = out.replace(re, HIDDEN);
  }
  return out;
}

/** True when the body contains contact / outside-payment details. */
export function containsContact(body: string): boolean {
  return maskContacts(body) !== body;
}
