(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const form = get("lookup");
  const button = form.querySelector("button");
  const booking = get("booking");
  const digits = value => value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15));
  const date = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {dateStyle:"long", timeZone:"Asia/Tehran"});
  const number = new Intl.NumberFormat("fa-IR");
  const labels = {
    pending:"در انتظار تأیید میزبان", confirmed:"درخواست توسط میزبان تأیید شده است",
    rejected:"درخواست تأیید نشد", cancelled:"رزرو لغو شده است", expired:"مهلت رزرو تمام شده است"
  };
  const text = (id, value) => { get(id).textContent = value; };
  function formatDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return "—";
    const result = new Date(value + "T12:00:00Z");
    return Number.isNaN(result.getTime()) ? "—" : date.format(result);
  }

  let lookup, timer, busy;
  function stop() { clearInterval(timer); timer = null; lookup = null; }
  async function check(credentials) {
    if (busy === credentials) return;
    busy = credentials;
    try {
      const {data, error} = await window.afraSupabase.rpc("lookup_public_reservation", credentials);
      if (lookup !== credentials) return;
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      booking.hidden = !row?.reservation_code;
      if (booking.hidden) {
        text("checkout-status", "رزروی با این کد پیگیری و شماره موبایل پیدا نشد.");
        stop();
        return;
      }
      text("checkout-status", labels[row.status] || "وضعیت رزرو نامشخص");
      text("stay-title", row.property_title || "جزئیات اقامتگاه");
      text("check-in", formatDate(row.check_in));
      text("check-out", formatDate(row.check_out));
      text("guests", row.guest_count == null ? "—" : number.format(row.guest_count) + " نفر");
      text("tracking", row.reservation_code);
      if (row.status === "pending" || row.status === "confirmed") {
        if (!timer) timer = setInterval(() => check(credentials), 15000);
      } else clearInterval(timer);
    } catch (_) {
      if (lookup === credentials) text("checkout-status", "دریافت وضعیت رزرو ممکن نشد. دوباره امتحان کنید.");
    } finally {
      if (busy === credentials) busy = null;
    }
  }
  form.addEventListener("input", () => { stop(); booking.hidden = true; });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    stop();
    booking.hidden = true;
    const code = digits(form.elements.code.value).trim().toUpperCase();
    const phone = digits(form.elements.phone.value).replace(/\D/g, "").replace(/^(?:0098|98)/, "0");
    if (!/^[A-Z0-9-]{2,40}$/.test(code) || phone.length < 8 || phone.length > 20) {
      text("checkout-status", "کد پیگیری و شماره موبایل ثبت‌شده را بررسی کنید.");
      return;
    }
    button.disabled = true;
    text("checkout-status", "در حال بررسی وضعیت رزرو…");
    lookup = {p_reservation_code:code, p_guest_phone:phone};
    try { await check(lookup); }
    finally { button.disabled = false; }
  });
  get("refresh").addEventListener("click", () => { if (lookup) check(lookup); });
  const code = new URLSearchParams(location.search).get("code");
  if (code) form.elements.code.value = code.slice(0, 40);
})();
