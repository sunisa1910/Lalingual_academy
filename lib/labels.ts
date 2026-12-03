export const STATUS_LABEL: Record<string, string> = {
  planned: "วางแผนไว้",
  preparing: "กำลังเตรียม",
  ready: "พร้อมสอน",
  taught: "สอนแล้ว",
};

export const fmtDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("th-TH", {
        timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
      }) + " น. (เวลาไทย)"
    : "";

export const fmtSize = (b: number) =>
  b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;

export const baht = (n: number) => (n ? `฿${n.toLocaleString("th-TH")}` : "ฟรี");
