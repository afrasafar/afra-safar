(() => {
  "use strict";
  const modules = [
    ["home-intro","متن معرفی صفحهٔ اصلی"],
    ["site-faq","سؤال متداول تکمیلی"],
    ["travel-guide","مقالهٔ کوتاه مجله"]
  ];
  const api = () => window.afraSupabase;
  const row = (key, readPublished) => {
    let query = api().from("afra_site_content").select("headline,body,published").eq("content_key",key);
    if (readPublished) query = query.eq("published",true);
    return query.maybeSingle();
  };

  async function edit(container) {
    container.innerHTML = `<section class="ap-panel ap-stack">
      <h2>ویرایش متن صفحات عمومی</h2>
      <label class="ap-field">بخش<select id="afra-content-select"></select></label>
      <form class="ap-stack" hidden>
        <label class="ap-field">عنوان<input name="headline" required minlength="3" maxlength="140"></label>
        <label class="ap-field">متن<textarea name="body" rows="7" minlength="3" maxlength="5000" required></textarea></label>
        <label class="ap-check"><input name="published" type="checkbox">انتشار در سایت</label>
        <button type="submit" class="ap-btn">ذخیره محتوا</button>
      </form>
      <p role="status"></p>
    </section>`;
    const chooser = container.querySelector("select");
    const form = container.querySelector("form");
    const button = form.querySelector("button");
    const status = container.querySelector("[role=status]");
    for (const [key,label] of modules) chooser.add(new Option(label,key));
    let sequence = 0;

    async function refresh() {
      const request = ++sequence;
      form.hidden = true;
      status.textContent = "در حال دریافت محتوا…";
      try {
        const {data,error} = await row(chooser.value,false);
        if (request !== sequence) return;
        if (error) throw error;
        form.elements.headline.value = data?.headline || "";
        form.elements.body.value = data?.body || "";
        form.elements.published.checked = Boolean(data?.published);
        form.hidden = false;
        status.textContent = "";
      } catch (_) {
        if (request === sequence) status.textContent = "ویرایش محتوا در دسترس نیست.";
      }
    }

    chooser.addEventListener("change", refresh);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (button.disabled) return;
      button.disabled = true;
      chooser.disabled = true;
      try {
        const {error} = await api().from("afra_site_content").upsert({
          content_key:chooser.value,headline:form.elements.headline.value.trim(),
          body:form.elements.body.value.trim(),published:form.elements.published.checked,
          updated_at:new Date().toISOString()
        }, {onConflict:"content_key"});
        if (error) throw error;
        status.textContent = "محتوا ذخیره شد.";
      } catch (_) { status.textContent = "ذخیرهٔ محتوا انجام نشد."; }
      finally { button.disabled = false; chooser.disabled = false; }
    });
    await refresh();
  }

  async function show(key, mount) {
    if (!api()) return;
    try {
      const {data,error} = await row(key,true);
      if (!data || error) return;
      if (key === "home-intro") {
        document.querySelector(".afra-hero-eyebrow").textContent = data.headline;
        document.querySelector(".hero-description").textContent = data.body;
      } else {
        const article = document.createElement("article");
        article.className = "ap-panel ap-site-content";
        const heading = document.createElement("h2");
        heading.textContent = data.headline;
        const paragraph = document.createElement("p");
        paragraph.textContent = data.body;
        article.append(heading,paragraph);
        mount.appendChild(article);
      }
    } catch (_) {
      // The built-in content is displayed when the optional public content is unavailable.
    }
  }

  window.AfraSiteContent = Object.freeze({edit,show});
})();
