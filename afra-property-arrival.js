(() => {
  "use strict";

  function mount(container, api, propertySelect) {
    container.innerHTML = `<section class="ap-panel ap-stack">
      <h2>اطلاعات ورود مسافر</h2>
      <p class="ap-muted">آدرس دقیق و شمارهٔ تماس را اینجا وارد کنید. مسافرِ واردشده به حساب پس از تأیید پرداخت، این اطلاعات را در سند رزرو می‌بیند.</p>
      <form class="ap-stack" hidden>
        <label class="ap-field">آدرس دقیق<textarea name="address" maxlength="600"></textarea></label>
        <label class="ap-field">تلفن هماهنگی ورود<input name="phone" type="tel" dir="ltr" maxlength="24" autocomplete="tel"></label>
        <label class="ap-field">راهنمای ورود<textarea name="note" maxlength="500"></textarea></label>
        <button class="ap-btn" type="submit">ذخیرهٔ اطلاعات ورود</button>
      </form><p role="status"></p>
    </section>`;
    const form = container.querySelector("form");
    const status = container.querySelector("[role=status]");
    const button = form.querySelector("button");
    let loadSequence = 0;

    async function refresh() {
      const request = ++loadSequence;
      const propertyId = propertySelect.value;
      form.hidden = true;
      status.textContent = "در حال دریافت اطلاعات ورود…";
      try {
        const {data,error} = await api.from("afra_property_arrival")
          .select("exact_address,contact_phone,arrival_note").eq("property_id",propertyId).maybeSingle();
        if (request !== loadSequence) return;
        if (error) throw error;
        form.elements.address.value = data?.exact_address || "";
        form.elements.phone.value = data?.contact_phone || "";
        form.elements.note.value = data?.arrival_note || "";
        form.hidden = false;
        status.textContent = "";
      } catch (_) {
        if (request === loadSequence) status.textContent = "اطلاعات ورود دریافت نشد.";
      }
    }

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (button.disabled) return;
      button.disabled = true;
      const propertyId = propertySelect.value;
      try {
        const {error} = await api.from("afra_property_arrival").upsert({
          property_id:propertyId,exact_address:form.elements.address.value.trim(),
          contact_phone:form.elements.phone.value.trim(),arrival_note:form.elements.note.value.trim()
        }, {onConflict:"property_id"});
        if (error) throw error;
        if (propertySelect.value === propertyId) status.textContent = "اطلاعات ورود ذخیره شد.";
      } catch (_) {
        if (propertySelect.value === propertyId) status.textContent = "ذخیرهٔ اطلاعات ورود ممکن نشد.";
      } finally {
        button.disabled = false;
      }
    });

    propertySelect.addEventListener("change", refresh);
    void refresh();
  }

  window.AfraPropertyArrival = Object.freeze({mount});
})();
