/* Additional fields in the owner listing dialog. */
(() => {
  "use strict";

  const sections = [
    ["موقعیت و نقشه", [
      ["province", "استان"], ["city", "شهر"], ["area", "محله یا منطقه"],
      ["approximate_address", "نشانی حدودی بدون پلاک"],
      ["lat", "عرض جغرافیایی", "number", -90, 90, "any"],
      ["lng", "طول جغرافیایی", "number", -180, 180, "any"]
    ]],
    ["مشخصات تکمیلی", [
      ["bedrooms", "اتاق خواب", "number", 0], ["beds", "تعداد تخت", "number", 0],
      ["toilets", "سرویس بهداشتی", "number", 0], ["bathrooms", "حمام", "number", 0],
      ["building_area", "متراژ بنا (مترمربع)", "number", 0, null, "any"],
      ["land_area", "متراژ زمین (مترمربع)", "number", 0, null, "any"],
      ["building_type", "نوع ساختمان"], ["video_url", "لینک ویدئو (HTTPS)", "url"],
      ["standard_capacity", "ظرفیت استاندارد", "number", 1], ["max_capacity", "حداکثر ظرفیت", "number", 1]
    ]],
    ["تعرفه و تخفیف", [
      ["extra_guest_price", "هزینهٔ نفر اضافه (تومان)", "number", 0, 99999999999999],
      ["discount_percent", "درصد تخفیف", "number", 0, null, "any"],
      ["long_stay_discount_percent", "درصد تخفیف اقامت طولانی", "number", 0, 100, "any"]
    ]],
    ["ساعات و قوانین", [
      ["checkin_time", "ساعت ورود", "time"], ["checkout_time", "ساعت خروج", "time"],
      ["house_rules", "قوانین اقامتگاه", "textarea"], ["cancellation_policy", "شرایط کنسلی", "textarea"]
    ]]
  ];
  const features = {
    parking: "پارکینگ", internet: "اینترنت", cooling: "سرمایش", heating: "گرمایش",
    pool: "استخر", heated_pool: "استخر آب گرم", outdoor_pool: "استخر روباز", jacuzzi: "جکوزی",
    pets_allowed: "ورود حیوان خانگی", forest: "محیط جنگلی", coastal: "محیط ساحلی",
    mountain: "محیط کوهستانی", wooden_cottage: "سازهٔ چوبی", luxury: "لوکس",
    economic: "اقتصادی", instant_booking: "رزرو فوری"
  };
  const accept = ".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif";

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function button(text) {
    const el = node("button", "secondary-btn", text);
    el.type = "button";
    return el;
  }

  function create(root, safeImageUrl, validateImages) {
    const fields = new Map();
    const removed = new Set();
    let specs, originalCover, originalGallery, pendingUpload;
    let cover, extra, selectedPhotos;
    let disposed = false;
    let map;
    let mapRequest = 0;
    const previews = [];

    function section(label) {
      const set = node("fieldset", "afra-listing-section");
      set.append(node("legend", "", label));
      root.append(set);
      return set;
    }

    function field(target, [key, title, type = "text", min, max, step]) {
      const box = node("div", type === "textarea" ? "field full" : "field");
      const label = node("label", "", title);
      const input = node(type === "textarea" ? "textarea" : "input");
      input.id = "editSpec-" + key;
      label.htmlFor = input.id;
      if (type === "textarea") input.rows = 3;
      else input.type = type;
      if (type === "number") {
        if (min != null) input.min = min;
        if (max != null) input.max = max;
        input.step = step ?? 1;
      }
      const value = key === "amenities" ? (specs?.amenities || []).join("\n") : specs?.[key];
      input.value = value ?? "";
      fields.set(key, {input, initial: input.value});
      box.append(label, input);
      target.append(box);
    }

    function mountMap(set) {
      const controls = node("div", "form-actions");
      const toggle = button("انتخاب موقعیت روی نقشه");
      const center = button("انتخاب مرکز نقشه");
      const clear = button("پاک کردن مختصات");
      const status = node("p", "help");
      status.setAttribute("role", "status");
      const canvas = node("div", "ap-map afra-listing-map");
      canvas.id = "editSpecMap";
      center.hidden = canvas.hidden = true;
      toggle.setAttribute("aria-controls", canvas.id);
      toggle.setAttribute("aria-expanded", "false");
      controls.append(toggle, center, clear);
      set.append(controls, status, canvas);

      const lat = fields.get("lat").input;
      const lng = fields.get("lng").input;
      const point = () => lat.value && lng.value ? {lat: lat.valueAsNumber, lng: lng.valueAsNumber} : null;
      const choose = coords => {
        const valid = window.AfraMapPlaces.normalizePoint(coords.lat, coords.lng);
        if (!valid) { status.textContent = "نقطه‌ای داخل محدودهٔ ایران انتخاب کن."; return; }
        lat.value = valid.lat.toFixed(2);
        lng.value = valid.lng.toFixed(2);
        map?.showPoint(point());
        status.textContent = "موقعیت حدودی انتخاب شد.";
      };
      clear.onclick = () => { lat.value = lng.value = ""; map?.showPoint(null); status.textContent = "مختصات پاک شد."; };
      center.onclick = () => { if (map) choose(map.center()); };
      for (const input of [lat, lng]) input.addEventListener("change", () => map?.showPoint(point()));
      toggle.onclick = async () => {
        const request = ++mapRequest;
        if (!canvas.hidden) {
          map?.remove();
          map = null;
          canvas.replaceChildren();
          center.hidden = canvas.hidden = true;
          toggle.setAttribute("aria-expanded", "false");
          return;
        }
        canvas.hidden = false;
        toggle.setAttribute("aria-expanded", "true");
        status.textContent = "در حال بارگذاری نقشه…";
        try {
          await window.AfraVectorMap.load();
          if (disposed || request !== mapRequest) return;
          const position = point() || window.AfraMapPlaces.findCity(fields.get("city").input.value);
          const start = position ? {...position, zoom: 11} : {lat: 36.8, lng: 51.3, zoom: 7};
          map = window.AfraVectorMap.mountPicker(canvas, start, choose, () => {
            status.textContent = "نقشه کامل بارگذاری نشد. می‌توانی مختصات را دستی وارد کنی.";
          });
          map.showPoint(point());
          center.hidden = false;
          status.textContent = "روی نقشه بزن یا مرکز آن را انتخاب کن.";
        } catch {
          if (disposed || request !== mapRequest) return;
          canvas.hidden = true;
          toggle.setAttribute("aria-expanded", "false");
          status.textContent = "نقشه باز نشد. می‌توانی مختصات را دستی وارد کنی.";
        }
      };
    }

    function photo(url) {
      const img = node("img");
      img.src = url || "images/afra-placeholder.svg";
      img.alt = "";
      img.loading = "lazy";
      return img;
    }

    function photoInput(target, id, title, multiple) {
      const box = node("div", "field");
      const label = node("label", "", title);
      const input = node("input", "listing-photo-input");
      label.htmlFor = input.id = id;
      input.type = "file";
      input.accept = accept;
      input.multiple = multiple;
      input.setAttribute("aria-describedby", "editPhotoStatus");
      box.append(label, input);
      target.append(box);
      return input;
    }

    function readPhotos() {
      const coverFile = cover.files[0];
      const additions = Array.from(extra.files);
      const kept = originalGallery.filter(url => !removed.has(url));
      if (additions.length > 10 || kept.length + additions.length > Math.max(10, originalGallery.length)) {
        throw new Error("حداکثر ۱۰ عکس می‌توانی به گالری اضافه کنی. در صورت نیاز، چند عکس قبلی را بردار.");
      }
      const files = coverFile ? [coverFile, ...additions] : additions;
      if (files.length) validateImages(files);
      return {coverFile, kept, files};
    }

    function mountPhotos() {
      const panel = section("عکس اصلی و گالری");
      const area = node("div", "listing-photo-fields");
      panel.append(area);
      if (originalCover) {
        const before = node("div", "owner-edit-photos");
        before.append(photo(safeImageUrl(originalCover)));
        area.append(node("h3", "", "عکس اصلی فعلی"), before);
      }
      cover = photoInput(area, "editSpecCover", "جایگزینی عکس اصلی", false);
      const previous = node("div", "owner-edit-photos");
      if (originalGallery.length) area.append(node("h3", "", "عکس‌های فعلی گالری"), previous);
      extra = photoInput(area, "editSpecGallery", "افزودن عکس به گالری", true);
      selectedPhotos = node("div", "owner-edit-photos");
      const status = node("p", "photo-error");
      status.id = "editPhotoStatus";
      status.setAttribute("aria-live", "polite");
      const clear = button("پاک کردن انتخاب عکس‌های جدید");
      clear.hidden = true;
      area.append(node("p", "help", "JPG، PNG، WebP یا AVIF تا ۸ مگابایت برای هر عکس و حداکثر ۱۰ عکس گالری."), selectedPhotos, status, clear);

      function refreshPhotos() {
        previews.splice(0).forEach(url => URL.revokeObjectURL(url));
        selectedPhotos.replaceChildren();
        status.textContent = "";
        clear.hidden = !cover.files.length && !extra.files.length;
        cover.setCustomValidity("");
        extra.setCustomValidity("");
        try {
          for (const file of readPhotos().files) {
            const url = URL.createObjectURL(file);
            previews.push(url);
            selectedPhotos.append(photo(url));
          }
        } catch (error) {
          status.textContent = error.message;
          (extra.files.length ? extra : cover).setCustomValidity(error.message);
        }
      }

      originalGallery.forEach((url, index) => {
        const tile = node("div", "owner-edit-photo");
        const toggle = button("برداشتن");
        const label = () => toggle.setAttribute("aria-label", toggle.textContent + " عکس " + (index + 1) + " گالری");
        label();
        toggle.onclick = () => {
          if (removed.has(url)) removed.delete(url); else removed.add(url);
          tile.dataset.removed = removed.has(url);
          toggle.textContent = removed.has(url) ? "برگرداندن" : "برداشتن";
          label();
          refreshPhotos();
        };
        tile.append(photo(safeImageUrl(url)), toggle);
        previous.append(tile);
      });
      clear.onclick = () => { cover.value = extra.value = ""; refreshPhotos(); cover.focus(); };
      for (const input of [cover, extra]) input.addEventListener("change", refreshPhotos);
    }

    return {
      async load(db, property) {
        const [details, pictures] = await Promise.all([
          db.from("afra_property_specs").select("*").eq("property_id", property.id).maybeSingle(),
          db.from("property_images").select("image_url,sort_order").eq("property_id", property.id)
            .order("sort_order", {ascending: true}).order("id", {ascending: true})
        ]);
        if (disposed) return;
        if (details.error || pictures.error) throw details.error || pictures.error;
        specs = details.data;
        originalCover = property.image_url ?? null;
        originalGallery = [...new Set((pictures.data || []).map(row => row.image_url)
          .filter(url => url && url !== originalCover))];
        root.replaceChildren();
        sections.forEach(([title, items], index) => {
          const set = section(title);
          const grid = node("div", "form-grid");
          set.append(grid);
          items.forEach(item => field(grid, item));
          if (index === 0) mountMap(set);
        });
        const set = section("امکانات اقامتگاه");
        const checkboxes = node("div", "afra-listing-amenities");
        for (const [key, title] of Object.entries(features)) {
          const label = node("label");
          const input = node("input");
          input.type = "checkbox";
          input.checked = specs?.[key] === true;
          fields.set(key, {input, initial: input.checked});
          label.append(input, document.createTextNode(title));
          checkboxes.append(label);
        }
        set.append(checkboxes);
        field(set, ["amenities", "امکانات دیگر (هر مورد در یک خط)", "textarea"]);
        mountPhotos();
      },
      read() {
        const changes = {};
        for (const [key, {input, initial}] of fields) {
          const value = input.type === "checkbox" ? input.checked : input.value;
          if (value === initial) continue;
          if (key === "amenities") {
            const list = value.split("\n").map(line => line.trim()).filter(Boolean);
            if (list.length > 80 || list.some(item => item.length > 200)) {
              throw new Error("حداکثر ۸۰ امکان دیگر وارد کن. هر مورد حداکثر ۲۰۰ نویسه.");
            }
            changes[key] = list;
          } else if (input.type === "number") {
            changes[key] = value === "" ? null : input.valueAsNumber;
          } else {
            changes[key] = typeof value === "string" ? value.trim() || null : value;
          }
        }
        if (Object.hasOwn(changes, "lat") || Object.hasOwn(changes, "lng")) {
          if (Boolean(fields.get("lat").input.value) !== Boolean(fields.get("lng").input.value)) {
            throw new Error("هر دو مختصات نقشه را وارد یا پاک کن.");
          }
        }
        if (changes.video_url && !/^https:\/\//i.test(changes.video_url)) throw new Error("لینک ویدئو باید با HTTPS شروع شود.");
        if (changes.discount_percent >= 100) throw new Error("درصد تخفیف باید کمتر از ۱۰۰ باشد.");
        const photos = readPhotos();
        return {version: specs?.updated_at ?? null, hasSpecs: Boolean(specs), specs: changes,
          photos: photos.files.length || removed.size ? photos : null};
      },
      async preparePhotos(photos, upload) {
        if (!photos) return null;
        if (photos.files.length) {
          const same = pendingUpload && pendingUpload.files.length === photos.files.length &&
            photos.files.every((file, i) => pendingUpload.files[i] === file);
          if (!same) {
            const id = crypto.randomUUID();
            pendingUpload = {id, files: photos.files, uploaded: await upload(photos.files, id)};
          }
        }
        const urls = photos.files.length ? pendingUpload.uploaded.map(image => image.url) : [];
        return {payload: {
          upload_id: photos.files.length ? pendingUpload.id : null,
          original_gallery: originalGallery,
          cover: photos.coverFile ? urls[0] : originalCover,
          gallery: [...photos.kept, ...urls.slice(photos.coverFile ? 1 : 0)]
        }};
      },
      async discardUploads(remove) {
        if (!pendingUpload) return;
        const {uploaded} = pendingUpload;
        pendingUpload = null;
        await remove(uploaded);
      },
      committed() { pendingUpload = null; },
      dispose() {
        disposed = true;
        mapRequest++;
        map?.remove();
        previews.splice(0).forEach(url => URL.revokeObjectURL(url));
        root.replaceChildren();
      }
    };
  }

  window.AfraOwnerEditor = Object.freeze({create});
})();
