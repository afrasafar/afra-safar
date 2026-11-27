(() => {
  const numbers = new Intl.NumberFormat('fa-IR');
  function row(label, value) {
    const amount = value != null && Number.isFinite(Number(value))
      ? numbers.format(Number(value)) + ' تومان' : 'استعلام قیمت';
    return '<div><dt>' + label + '</dt><dd>' + amount + '</dd></div>';
  }
  window.afraCardRates = property => {
    // Match the default nightly rates used by private.afra_nightly_prices.
    const weekend = property.weekend_price ?? property.spec?.weekend_price ?? property.price;
    const holiday = property.holiday_price ?? property.spec?.holiday_price ?? weekend;
    return '<dl class="afra-card-rates" aria-label="نرخ هر شب اقامت">' +
      row('اول هفته', property.price) + row('آخر هفته', weekend) +
      row('تعطیلات خاص', holiday) + '</dl>';
  };
})();

// The in-flow content retains each card's responsive footprint. The photo face
// uses the same property data and occupies that footprint without resizing it.
window.afraPhotoCard = function (p, image, href, favoriteAttr, selected, badge = '') {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fa = value => Number(value).toLocaleString('fa-IR');
  const specs = p.spec || {};
  const facts = [[specs.beds,'تخت'],[specs.bathrooms,'حمام'],[specs.building_area,'مترمربع']]
    .filter(([v]) => v != null && Number(v) > 0).map(([v,label]) => fa(v)+' '+label);
  if (!facts.length && p.capacity) facts.push('ظرفیت '+fa(p.capacity)+' نفر');
  const nightly = p.price == null ? 'استعلام قیمت' : fa(p.price)+' تومان';
  return `<div class="af-photo">
    <a class="af-cover" href="${esc(href)}" aria-label="مشاهدهٔ ${esc(p.title)}"><img src="${esc(image)}" loading="lazy" alt="" onerror="this.onerror=null;this.src='images/afra-placeholder.svg'"></a>
    <div class="af-top"><span class="af-pill">اول هفته · ${nightly}</span><button type="button" class="af-heart" ${favoriteAttr}="${esc(p.id)}" aria-label="علاقه‌مندی · ${esc(p.title)}" aria-pressed="${!!selected}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg></button></div>
    <div class="af-caption"><div class="af-name"><a href="${esc(href)}">${esc(p.title || 'اقامتگاه')}</a>${p.ratingCount>0 ? '<span>★ '+fa(Number(p.averageRating).toFixed(1))+'</span>' : ''}</div>
    <div class="af-location">${esc(p.location || [specs.city,specs.province].filter(Boolean).join('، '))}</div>
    <div class="af-facts">${facts.join(' · ')}${badge ? ' · '+esc(badge) : ''}</div>
    ${afraCardRates(p)}<a class="af-reserve" href="${esc(href)}">مشاهده و رزرو</a></div></div>`;
};
