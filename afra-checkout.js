(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const form = get("lookup");
  const booking = get("booking");
  const button = form.querySelector("button");
  const mode = document.body.dataset.checkoutMode;
  const voucherLink = get("voucher-link");
  const printButton = get("print-voucher");
  let verifiedCredentials = null;
  let poll = null;
  const steps = [...booking.querySelectorAll(".steps li")];
  const currency = new Intl.NumberFormat("fa-IR");
  const date = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {dateStyle: "long", timeZone: "Asia/Tehran"});
  const digits = value => value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15));
  const money = value => value == null ? "—" : currency.format(value) + " تومان";
  const amount = value => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : null;
  const row = data => Array.isArray(data) ? data[0] : data;
  const text = (id, value) => { get(id).textContent = value ?? "—"; };

  function status(label, state = "") {
    const element = get("checkout-status");
    element.textContent = label;
    element.dataset.state = state;
  }

  function formatDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return "—";
    const parsed = new Date(value + "T12:00:00Z");
    return Number.isNaN(parsed.getTime()) ? "—" : date.format(parsed);
  }

  let submittedReservation = null;
  async function fetchReservation(api, credentials) {
    // Payment state uses the same normalization for stored and entered phones.
    const response = await api.rpc("get_reservation_payment_state", credentials);
    if (response.error) throw response.error;
    const payment = row(response.data);
    if (!payment?.reservation_code || payment.reservation_code !== credentials.p_reservation_code) {
      return {reservation: null};
    }
    return {reservation: {...payment, status: payment.reservation_status}, payment};
  }

  async function showArrival(api, credentials) {
    const panel = get("paid-arrival");
    if (!panel) return;
    try {
      const {data:session} = await api.auth.getSession();
      if (!session?.session) return;
      const result = await api.rpc("afra_get_paid_arrival", {p_code:credentials.p_reservation_code});
      const instructions = row(result.data);
      if (verifiedCredentials !== credentials || result.error || !instructions) return;
      if (!Object.values(instructions).some(Boolean)) return;
      text("paid-address", instructions.exact_address || "—");
      text("paid-phone", instructions.contact_phone || "—");
      text("paid-instructions", instructions.arrival_note || "—");
      panel.hidden = false;
    } catch (_) {
      // The verified voucher remains usable when optional arrival details are unavailable.
    }
  }

  function showRefreshFailure() {
    verifiedCredentials = null;
    if (get("paid-arrival")) get("paid-arrival").hidden = true;
    voucherLink.hidden = true;
    printButton.hidden = true;
    if (mode === "voucher") booking.hidden = true;
    if (submittedReservation) {
      text("payment-note", "درخواست ثبت شده است، اما وضعیت به‌روز دریافت نشد. از «تازه‌سازی وضعیت» دوباره تلاش کنید.");
    } else {
      status("وضعیت رزرو دریافت نشد. دوباره امتحان کنید.");
    }
  }

  function render({reservation, payment}) {
    if (!reservation?.reservation_code) {
      status("رزروی با این کد پیگیری و شماره موبایل پیدا نشد.");
      return;
    }
    const state = payment?.reservation_status || reservation.status;
    const confirmed = state === "confirmed";
    const paid = confirmed && payment?.payment_status === "paid" && amount(payment.payment_amount) > 0;
    if (mode === "voucher" && !paid) {
      form.hidden = false;
      booking.hidden = true;
      status("سند رزرو بعد از تأیید پرداخت در دسترس است.");
      return;
    }
    voucherLink.hidden = !paid || mode === "voucher";
    printButton.hidden = !paid || mode !== "voucher";
    const total = confirmed ? amount(payment?.payment_amount) : null;
    const deadline = confirmed && payment?.payment_deadline_at ? Date.parse(payment.payment_deadline_at) : NaN;
    booking.hidden = false;
    text("stay-title", reservation.property_title || "جزئیات اقامتگاه");
    text("check-in", formatDate(reservation.check_in));
    text("check-out", formatDate(reservation.check_out));
    text("guests", reservation.guest_count == null ? "—" : currency.format(reservation.guest_count) + " نفر");
    text("tracking", reservation.reservation_code);
    const subtotal = confirmed ? amount(payment?.payment_base_amount) : null;
    const discount = confirmed ? amount(payment?.discount_amount) : null;
    get("subtotal-row").hidden = subtotal == null;
    get("discount-row").hidden = discount == null;
    text("subtotal", money(subtotal));
    text("discount", money(discount));
    text("amount-label", paid ? "مبلغ ثبت‌شدهٔ رزرو" : "مبلغ قابل پرداخت");
    text("amount", money(total));
    const step = paid ? 2 : confirmed ? 1 : state === "pending" ? 0 : -1;
    steps.forEach((element, index) => {
      element.classList.toggle("done", step >= 0 && (paid || index < step));
      if (index === step) element.setAttribute("aria-current", "step");
      else element.removeAttribute("aria-current");
    });

    const states = {
      pending: "در انتظار تأیید میزبان",
      rejected: "درخواست رزرو رد شده است",
      cancelled: "رزرو لغو شده است",
      expired: "مهلت رزرو تمام شده است"
    };
    const paymentStates = {
      unpaid: "در انتظار پرداخت",
      receipt_submitted: "رسید در انتظار بررسی",
      paid: "رزرو شما قطعی شد",
      failed: "پرداخت ناموفق",
      expired: "مهلت پرداخت تمام شده است"
    };
    const paymentStatus = confirmed ? payment?.payment_status : "";
    const expired = paymentStatus === "unpaid" && Number.isFinite(deadline) && deadline <= Date.now();
    status(expired ? "مهلت واریز تمام شده است" : (paymentStatus === "paid" && !paid ? "مبلغ پرداخت تأیید نشد" : paymentStates[paymentStatus]) || states[state] || "وضعیت پرداخت در دسترس نیست", expired ? "expired" : paymentStatus);
    text("payment-note", state === "pending" ? "درخواست ثبت شده است. نتیجهٔ بررسی میزبان را از همین صفحه دنبال کنید."
      : paid ? "پرداخت این رزرو تأیید شده است."
      : paymentStatus === "receipt_submitted" ? "رسید قبلی در حال بررسی است."
      : "درگاه پرداخت آنلاین هنوز فعال نیست.");
  }

  function stopPolling() {
    clearTimeout(poll);
    poll = null;
  }

  async function check(event) {
    event?.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    stopPolling();
    verifiedCredentials = null;
    if (get("paid-arrival")) get("paid-arrival").hidden = true;
    voucherLink.hidden = true;
    printButton.hidden = true;
    const code = digits(form.elements.code.value).trim().toUpperCase();
    const phone = digits(form.elements.phone.value).replace(/\D/g, "").replace(/^(?:0098|98)/, "0");
    if (!submittedReservation) booking.hidden = true;
    if (!/^[A-Z0-9-]{2,40}$/.test(code) || phone.length < 8 || phone.length > 20) {
      status("کد پیگیری و شماره موبایل ثبت‌شده را بررسی کنید.");
      return;
    }
    button.disabled = true;
    form.elements.code.readOnly = true;
    form.elements.phone.readOnly = true;
    if (!submittedReservation) status("در حال بررسی وضعیت رزرو…");
    try {
      if (!window.afraSupabase) throw new Error("Supabase unavailable");
      const credentials = {p_reservation_code: code, p_guest_phone: phone};
      const result = await fetchReservation(window.afraSupabase, credentials);
      if (submittedReservation && !result.reservation) showRefreshFailure();
      else render(result);
      if (mode === "voucher" && !result.reservation) form.hidden = false;
      const payment = result.payment;
      if (payment?.reservation_status === "confirmed" && payment.payment_status === "paid" && amount(payment.payment_amount) > 0) {
        verifiedCredentials = credentials;
        void showArrival(window.afraSupabase, credentials);
      }
      if (mode !== "voucher" && (payment?.reservation_status === "pending" ||
          (payment?.reservation_status === "confirmed" && ["unpaid", "receipt_submitted"].includes(payment.payment_status)
           && (payment.payment_status === "receipt_submitted" || Date.parse(payment.payment_deadline_at) > Date.now())))) {
        poll = setTimeout(check, 15000);
      }
    } catch (_) {
      showRefreshFailure();
      if (form.hidden && mode === "voucher") form.hidden = false;
    } finally {
      button.disabled = false;
      form.elements.code.readOnly = false;
      form.elements.phone.readOnly = false;
    }
  }
  form.addEventListener("input", () => {
    if (button.disabled) return;
    stopPolling();
    verifiedCredentials = null;
    booking.hidden = true;
    status("برای ادامه، اطلاعات رزرو را بررسی کنید.");
  });
  form.addEventListener("submit", check);
  get("refresh").addEventListener("click", check);
  voucherLink.addEventListener("click", event => {
    if (!verifiedCredentials) {
      event.preventDefault();
      return;
    }
    try {
      const {p_reservation_code: code, p_guest_phone: phone} = verifiedCredentials;
      sessionStorage.setItem("afra-voucher-handoff", JSON.stringify({code, phone, at: Date.now()}));
    } catch (_) {
      // The voucher can still be verified by entering the booking details.
    }
  });
  printButton.addEventListener("click", () => {
    if (verifiedCredentials && mode === "voucher") window.print();
  });
  const prefillCode = new URLSearchParams(location.hash.slice(1)).get('code');
  if (prefillCode && /^[A-Z0-9-]{2,40}$/.test(prefillCode)) {
    form.elements.code.value = prefillCode;
    try { history.replaceState(history.state, '', location.pathname + location.search); } catch (_) {}
  }
  try {
    const handoffKey = mode === "voucher" ? "afra-voucher-handoff" : "afra-checkout-handoff";
    const raw = sessionStorage.getItem(handoffKey);
    sessionStorage.removeItem(handoffKey);
    const handoff = JSON.parse(raw);
    if (handoff && typeof handoff.code === "string" && typeof handoff.phone === "string"
        && Date.now() >= handoff.at && Date.now() - handoff.at < 120000) {
      form.elements.code.value = handoff.code;
      form.elements.phone.value = handoff.phone;
      form.hidden = true;
      if (mode !== "voucher") submittedReservation = {
        reservation_code: handoff.code,
        status: "pending",
        property_title: handoff.title,
        check_in: handoff.checkIn,
        check_out: handoff.checkOut,
        guest_count: handoff.guests
      };
      if (submittedReservation) render({reservation: submittedReservation});
      check();
    }
  } catch (_) {
    // The standalone lookup form remains available.
  }
})();
