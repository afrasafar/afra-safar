(() => {
  "use strict";

  const escape = value => String(value ?? "").replace(/[&<>"']/g, c => (
    {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]
  ));
  const labels = {pending:"در انتظار بررسی", reviewing:"در دست بررسی", rejected:"رد شده"};
  const number = new Intl.NumberFormat("fa-IR");

  async function mount(container, {api, kind, requesterId, reservations = []}) {
    const payout = kind === "payout";
    container.innerHTML = `<section class="ap-panel ap-stack">
      <h2>${payout ? "درخواست تسویه" : "درخواست لغو و بررسی استرداد"}</h2>
      <div class="ap-stack" data-requests></div>
      <form class="ap-stack" hidden>
        ${payout
          ? '<label class="ap-field">مبلغ درخواست به تومان<input name="amount" type="number" min="1" max="99999999999999" step="1" inputmode="numeric" required></label>'
          : '<label class="ap-field">رزرو پرداخت‌شده<select name="reservation" required><option value="">انتخاب رزرو</option>'
            + reservations.map(r => `<option value="${escape(r.id)}">${escape(r.reservation_code || r.id)}</option>`).join("") + '</select></label>'}
        <label class="ap-field">توضیح درخواست<textarea name="reason" minlength="5" maxlength="500" required></textarea></label>
        <button class="ap-btn" type="submit">ثبت درخواست</button>
        <p class="ap-muted">درخواست برای بررسی مدیر ثبت می‌شود. وضعیت مالی به‌محض ثبت درخواست تغییر نمی‌کند.</p>
      </form>
      <p role="status" data-request-status></p>
    </section>`;
    const form = container.querySelector("form");
    const status = container.querySelector("[data-request-status]");
    const history = container.querySelector("[data-requests]");

    async function refresh() {
      const {data, error} = await api.from("afra_finance_requests")
        .select("kind,reservation_id,amount_toman,state,admin_note,created_at")
        .eq("requester_id", requesterId).eq("kind", kind)
        .order("created_at",{ascending:false}).limit(40);
      if (error) {
        history.textContent = "دریافت درخواست‌های مالی در حال حاضر ممکن نیست.";
        return;
      }
      history.innerHTML = data?.length ? data.map(r => {
        const label = payout ? number.format(r.amount_toman) + " تومان"
          : reservations.find(x => x.id === r.reservation_id)?.reservation_code || "درخواست استرداد";
        return `<article class="ap-callout"><strong>${escape(label)} · ${escape(labels[r.state] || r.state)}</strong>
          <p>${escape(new Date(r.created_at).toLocaleDateString("fa-IR"))}</p>
          ${r.admin_note ? `<p>${escape(r.admin_note)}</p>` : ""}</article>`;
      }).join("") : "<p>هنوز درخواستی ثبت نشده است.</p>";
      form.hidden = !payout && !reservations.length;
    }

    form.addEventListener("submit", async event => {
      event.preventDefault();
      const button = form.querySelector("button");
      if (button.disabled) return;
      button.disabled = true;
      status.textContent = "در حال ثبت درخواست…";
      try {
        const {data,error} = await api.rpc("afra_submit_finance_request", {
          p_kind:kind,
          p_reservation_id:payout ? null : form.elements.reservation.value,
          p_amount_toman:payout ? Number(form.elements.amount.value) : null,
          p_reason:form.elements.reason.value.trim()
        });
        if (error || !data) throw error || new Error("شناسهٔ درخواست دریافت نشد.");
        form.reset();
        status.textContent = "درخواست برای بررسی ثبت شد.";
        await refresh();
      } catch (error) {
        status.textContent = "ثبت درخواست ممکن نشد. " + (error?.message || "");
      } finally {
        button.disabled = false;
      }
    });
    try { await refresh(); }
    catch (_) { history.textContent = "ارتباط برای دریافت درخواست‌ها برقرار نشد."; }
  }

  window.AfraFinanceRequests = Object.freeze({mount});
})();
