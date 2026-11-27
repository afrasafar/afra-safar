/* Shared city-centre fallback for the owner form and public search. */
(() => {
"use strict";
const CITY_CENTRES = [
 ['بندر انزلی',37.473,49.463],['انزلی',37.473,49.463],['لاهیجان',37.207,50.003],['رشت',37.281,49.583],
 ['رودسر',37.137,50.287],['لنگرود',37.191,50.154],['فومن',37.224,49.311],['ماسوله',37.156,48.988],
 ['آستارا',38.429,48.872],['تالش',37.802,48.903],['سیاهکل',37.154,49.871],['آملش',37.096,50.189],
 ['چابکسر',36.975,50.575],['کلاچای',37.078,50.392],['رامسر',36.917,50.644],['تنکابن',36.815,50.874],
 ['شهسوار',36.815,50.874],['نوشهر',36.648,51.496],['چالوس',36.655,51.420],['کلاردشت',36.493,51.141],
 ['نمک آبرود',36.662,51.347],['نمک‌آبرود',36.662,51.347],['متل قو',36.704,51.194],
 ['سلمانشهر',36.704,51.194],['سلمان شهر',36.704,51.194],['عباس آباد',36.726,51.111],
 ['عباس‌آباد',36.726,51.111],['محمودآباد',36.632,52.257],['بابلسر',36.703,52.657],
 ['بابل',36.544,52.678],['آمل',36.469,52.352],['ساری',36.563,53.060],['نور',36.571,52.017],
 ['قائمشهر',36.465,52.867],['قائم شهر',36.465,52.867],['سوادکوه',36.08,53.06],
 ['گرگان',36.846,54.433],['بندر ترکمن',36.900,54.066],['تهران',35.689,51.389],
 ['جواهرده',36.856,50.486],['کتالم',36.886,50.711],['گیسوم',37.663,49.023],
 ['چمستان',36.482,52.120],['رویان',36.572,51.961],['ایزدشهر',36.602,52.159],['سرخرود',36.653,52.451],
 ['نشتارود',36.749,51.044],['سادات شهر',36.886,50.699],['سادات‌شهر',36.886,50.699],
 ['چوبر',37.091,49.126],['زیباکنار',37.417,49.792],['رضوانشهر',37.552,49.139]
].sort((a,b)=>b[0].length-a[0].length);
function normalizeMapText(value){return String(value||'').toLocaleLowerCase('fa').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200f\u00a0_\-]/g,' ').replace(/\s+/g,' ').trim();}
function mapPlaceWords(value){
 return normalizeMapText(String(value??'').normalize('NFKC').replace(/\p{M}/gu,''))
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
function normalizePoint(lat, lng) {
 const latitude = Number(lat), longitude = Number(lng);
 if (latitude < 24 || latitude > 40 || longitude < 44 || longitude > 64 ||
     !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
 return {lat:latitude,lng:longitude};
}
function findCity(value) {
 const words = mapPlaceWords(value);
 const match = words && CITY_CENTRES.find(([city]) => ` ${words} `.includes(` ${mapPlaceWords(city)} `));
 if (!match) return null;
 const [city, lat, lng] = match;
 return {city,lat,lng};
}
window.AfraMapPlaces = Object.freeze({findCity,normalizePoint});
})();
