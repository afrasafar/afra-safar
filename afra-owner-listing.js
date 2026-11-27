/* Listing input shared by the property form and its MapLibre picker. */
(() => {
    "use strict";

    const field = id => document.getElementById(id);
    const value = id => field(id).value.trim();
    const regionCenter = {lat: 36.8, lng: 51.3, zoom: 7};

    function price(id, label) {
        const digits = value(id)
            .replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
            .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
            .replace(/[٬,،\s]/g, "");
        if (!/^\d{1,14}$/.test(digits) || Number(digits) === 0) {
            field(id).focus();
            throw new Error(label + " باید به تومان و بیشتر از صفر باشد.");
        }
        return Number(digits);
    }

    function create() {
        const cityInput = field("propertyCity");
        const mapPanel = field("propertyMapPanel");
        const openButton = field("openPropertyMap");
        const centerButton = field("choosePropertyMapCenter");
        const clearButton = field("clearPropertyMap");
        const status = field("propertyLocationStatus");
        let point = null;
        let map = null;
        let loading = 0;

        const typedCity = () =>
            window.AfraMapPlaces.findCity(cityInput.value) ||
            window.AfraMapPlaces.findCity(value("propertyLocation"));

        function updateStatus() {
            clearButton.hidden = !point;
            if (point) {
                status.textContent = "موقعیت حدودی روی نقشه انتخاب شد و پس از انتشار نمایش داده می‌شود.";
                return;
            }

            const city = typedCity();
            status.textContent = city
                ? "نشانگر در مرکز «" + city.city + "» نمایش داده می‌شود."
                : cityInput.value.trim() ? "این شهر در فهرست مرکزهای نقشه نیست. یک نقطه روی نقشه انتخاب کن." : "";
        }

        function selectPoint(coordinates) {
            if (field("propertyFormFields").inert) return;
            const valid = window.AfraMapPlaces.normalizePoint(coordinates.lat, coordinates.lng);
            if (!valid) {
                status.textContent = "نقطه‌ای داخل محدودهٔ ایران انتخاب کن.";
                return;
            }
            point = {lat: Number(valid.lat.toFixed(2)), lng: Number(valid.lng.toFixed(2))};
            map?.showPoint(point);
            updateStatus();
        }

        function closeMap() {
            loading++;
            map?.remove();
            map = null;
            field("propertyMapCanvas").replaceChildren();
            mapPanel.hidden = true;
            openButton.setAttribute("aria-expanded", "false");
            centerButton.disabled = true;
        }

        openButton.addEventListener("click", async () => {
            if (!mapPanel.hidden) {
                closeMap();
                updateStatus();
                return;
            }
            const request = ++loading;
            const canvas = field("propertyMapCanvas");
            mapPanel.hidden = false;
            openButton.setAttribute("aria-expanded", "true");
            status.textContent = "در حال بارگذاری نقشه…";
            try {
                const vector = window.AfraVectorMap;
                await vector.load();
                if (request !== loading) return;
                const position = point || typedCity();
                const center = position ? {...position, zoom: 11} : regionCenter;
                map = vector.mountPicker(canvas, center, selectPoint, () => {
                    status.textContent = "بارگذاری زمینهٔ نقشه کامل نشد. اتصال اینترنت را بررسی کن یا از موقعیت متنی استفاده کن.";
                });
                map.showPoint(point);
                centerButton.disabled = false;
                updateStatus();
            } catch (error) {
                if (request !== loading) return;
                console.warn("Could not open the listing map:", error);
                closeMap();
                status.textContent = "نقشه باز نشد. دوباره امتحان کن یا نام یک شهر شناخته‌شده را وارد کن.";
            }
        });

        field("closePropertyMap").addEventListener("click", () => {
            closeMap();
            updateStatus();
            openButton.focus();
        });
        centerButton.addEventListener("click", () => { if (map) selectPoint(map.center()); });
        clearButton.addEventListener("click", () => {
            point = null;
            map?.showPoint(null);
            updateStatus();
            openButton.focus();
        });
        for (const input of [cityInput, field("propertyLocation")]) {
            input.addEventListener("change", () => {
                const city = typedCity();
                if (map && !point && city) map.recenter({...city, zoom: 11});
                updateStatus();
            });
        }

        return {
            closeMap,
            reset() {
                point = null;
                closeMap();
                updateStatus();
            },
            read() {
                const title = value("propertyTitle");
                const description = value("propertyDescription");
                const city = value("propertyCity");
                const province = value("propertyProvince");
                const area = value("propertyLocation");
                const capacity = Number(value("propertyCapacity"));
                const bedroomText = value("propertyBedrooms");
                const bedrooms = bedroomText ? Number(bedroomText) : null;
                if (!title || !description || !city) throw new Error("نام اقامتگاه، توضیحات و شهر را وارد کن.");
                if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100) throw new Error("ظرفیت باید بین ۱ و ۱۰۰ نفر باشد.");
                if (bedrooms !== null && (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 100)) {
                    throw new Error("تعداد اتاق خواب باید عددی بین صفر و ۱۰۰ باشد.");
                }
                if (!point && !typedCity()) {
                    openButton.focus();
                    throw new Error("برای نمایش این شهر در جست‌وجو، موقعیت حدودی را روی نقشه انتخاب کن.");
                }
                const flags = [...field("propertyAmenities").querySelectorAll("input:checked")].map(input => input.value);
                if (!flags.includes("pool") && (flags.includes("heated_pool") || flags.includes("outdoor_pool"))) flags.push("pool");
                return {
                    listing: {
                        title, description, capacity,
                        category: value("propertyCategory"),
                        location: [...new Set([area, city, province].filter(Boolean))].join("، "),
                        price: price("propertyPrice", "قیمت اول هفته"),
                        weekend_price: price("propertyWeekendPrice", "قیمت آخر هفته"),
                        holiday_price: price("propertyHolidayPrice", "قیمت تعطیلات خاص")
                    },
                    specs: {city, province, area, bedrooms, lat: point?.lat ?? null, lng: point?.lng ?? null, features: flags}
                };
            }
        };
    }

    window.AfraOwnerListing = Object.freeze({create});
})();
