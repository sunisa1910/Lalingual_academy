// Thai QR Payment (PromptPay) payload, EMVCo format.
const f = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;

function crc16(s: string) {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
    crc &= 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** id: mobile number (0812345678) or 13-digit citizen/tax ID. */
export function promptPayPayload(id: string, amount?: number) {
  const digits = id.replace(/\D/g, "");
  let target: string;
  if (digits.length >= 13) target = f("02", digits.slice(0, 13));
  else target = f("01", ("0000000000000" + digits.replace(/^0/, "66")).slice(-13));
  let p =
    f("00", "01") +
    f("01", amount ? "12" : "11") +
    f("29", f("00", "A000000677010111") + target) +
    f("53", "764") +
    (amount ? f("54", amount.toFixed(2)) : "") +
    f("58", "TH") +
    "6304";
  return p + crc16(p);
}
