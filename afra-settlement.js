(() => {
  "use strict";
  const day = 86400000;
  const formatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    dateStyle: "medium", timeZone: "UTC"
  });

  const iranDate = new Intl.DateTimeFormat("en-CA", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Tehran"
  });

  function parseDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const result = Date.parse(value + "T00:00:00Z");
    return Number.isFinite(result) && new Date(result).toISOString().slice(0, 10) === value ? result : NaN;
  }

  function scheduledDate(reservation) {
    if (reservation.status !== "confirmed" || reservation.payment_status !== "paid") return null;
    const start = parseDate(reservation.check_in);
    const end = parseDate(reservation.check_out);
    const nights = (end - start) / day;
    if (!Number.isInteger(nights) || nights < 1) return null;
    const expected = nights <= 2 ? start + day : nights <= 4 ? end - day : start + 4 * day;
    // A late payment cannot have a scheduled date before it was confirmed.
    const paidTimestamp = Date.parse(reservation.payment_paid_at || "");
    const parts = Number.isFinite(paidTimestamp) ? iranDate.formatToParts(paidTimestamp) : [];
    const paidParts = Object.fromEntries(parts.map(part => [part.type, part.value]));
    if (paidParts.year) {
      const paid = parseDate(paidParts.year + "-" + paidParts.month + "-" + paidParts.day);
      if (Number.isFinite(paid)) return Math.max(expected, paid);
    }
    return expected;
  }

  window.AfraSettlement = Object.freeze({
    scheduledDate,
    label(reservation) {
      const date = scheduledDate(reservation);
      return date === null ? "—" : formatter.format(date);
    }
  });
})();
