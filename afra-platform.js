/* Afra Safar — platform additions (RTL, accessible, classic dark-mode).
   Existing public booking/auth flows are not replaced. No client-side payment verification. */
(function platform(ownerView) {
'use strict';
const $ = (s,root=ownerView?.element || document)=>root.querySelector(s);
const $$ = (s,root=ownerView?.element || document)=>Array.from(root.querySelectorAll(s));
const html = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = value => (Number(value)||0).toLocaleString('fa-IR');
const money = v => Number(v)>0?fmt(v)+' تومان':'قیمت اعلام نشده';
const ledgerMoney = v => v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?fmt(v)+' تومان':'مبلغ ثبت نشده';
const q = (name)=>new URLSearchParams(location.search).get(name)||'';
const db = () => typeof window.afraSupabase!=='undefined' && window.afraSupabase && typeof window.afraSupabase.from==='function' ? window.afraSupabase : null;
const newDate = () => {const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const jDate = value => window.AfraJalali?.formatISO(value) || value || '—';
const safeImg = value => {const s=String(value||'').trim();return (/^https?:\/\/[^\s]+$/i.test(s)||/^images\/[\w.\-/]+$/i.test(s)||/^assets\/[\w.\-/]+$/i.test(s)) ? html(s): 'assets/placeholder.svg';};
const urlProperty = p => {
 const query = new URLSearchParams({id:p.id});
 if (p.searchDateRange) {
  query.set('checkin', p.searchDateRange.checkin);
  query.set('checkout', p.searchDateRange.checkout);
 }
 return 'property.html?' + query.toString();
};
const currentFile = location.pathname.split('/').pop()||'index.html';
const root = ownerView?.element || $('#ap-root');
const moduleId = root?.getAttribute('data-module')||'';
const toastRoot = document.createElement('div');toastRoot.className='ap-toast';toastRoot.hidden=true;toastRoot.setAttribute('role','status');
function toast(message,error=false){toastRoot.textContent=message;toastRoot.classList.toggle('error',error);toastRoot.hidden=false;clearTimeout(toast._timer);toast._timer=setTimeout(()=>toastRoot.hidden=true,5500);}
function banner(text,kind='notice'){return `<div class="${kind==='error'?'ap-error':kind==='success'?'ap-success':'ap-callout'}">${html(text)}</div>`;}
const menu=[['index.html','خانه'],['search.html','جست‌وجوی پیشرفته'],['categories.html','دسته‌بندی‌ها'],['map.html','نقشه'],['guest-dashboard.html','حساب مسافر'],['become-host.html','میزبان شوید'],['support.html','پشتیبانی']];
function nav(){
 // The homepage has its own fully interactive header. Do not overlay a second
 // travel bar over its links and hamburger button (previous mobile click bug).
 if(currentFile==='index.html' || document.body.dataset.page==='guest')return;
 if(document.body.dataset.page==='owner' || $('.ap-travelbar'))return;
 const bar=document.createElement('nav');bar.className='ap-travelbar';bar.setAttribute('aria-label','دسترسی سریع افرا سفر');
 const hasNativeBrand=Array.from(document.querySelectorAll('header.brand,header .brand,header .logo,header .afv-brand,.topbar>.brand')).some(el=>el.querySelector('img.afra-brand-img')&&!el.closest('footer,.ap-travelbar'));
 const brandMarkup=hasNativeBrand?'':`<a class="ap-travelbar__logo afra-brand-glass" href="index.html"><img class="afra-leaf-img afra-brand-img" src="images/afra-safar-logo.png?v=fix20261119" width="36" height="40" alt="" aria-hidden="true"><span><strong>افراسفر</strong><small>سفر.آرامش.خاطره</small></span></a>`;
 bar.innerHTML=(brandMarkup||'<span class="ap-nav-title">دسترسی سریع</span>')+'<button type="button" class="ap-nav-toggle" aria-expanded="false" aria-controls="ap-navigation-links"><span>منو</span><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button><div id="ap-navigation-links" class="ap-nav-links">'+menu.slice(1).map(([href,title])=>`<a href="${href}" ${currentFile===href?'aria-current="page"':''}>${title}</a>`).join('')+'</div>';
 const toggle=bar.querySelector('.ap-nav-toggle'),links=bar.querySelector('.ap-nav-links'),mobile=matchMedia('(max-width: 767px)');
 const setOpen=open=>{bar.classList.toggle('ap-nav-open',open);toggle.setAttribute('aria-expanded',String(open));links.inert=mobile.matches&&!open;};
 toggle.addEventListener('click',()=>setOpen(!bar.classList.contains('ap-nav-open')));
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&bar.classList.contains('ap-nav-open')){setOpen(false);toggle.focus();}});
 document.addEventListener('click',event=>{if(!bar.contains(event.target))setOpen(false);});
 const sync=()=>setOpen(false);mobile.addEventListener('change',sync);sync();
 const b=document.body;b.insertBefore(bar,b.firstChild);
}
function foot(){return `<footer class="ap-footer ap-container"><a href="index.html">صفحه اصلی</a><a href="about.html">درباره ما</a><a href="contact.html">تماس</a><a href="rules.html">قوانین</a><a href="privacy.html">حریم خصوصی</a><a href="faq.html">سؤالات متداول</a><p>© افرا سفر · اعتبار قیمت، موجودی و رزرو تنها پس از تأیید سامانه و میزبان مشخص می‌شود.</p></footer>`;}
function shell(title,lead,inner,eyebrow='افرا سفر'){
 if(['owner','guest'].includes(document.body.dataset.page)){
   const heading=ownerView?.heading || document.querySelector('.app-header .page-title');
   heading.querySelector('h1').textContent=title;
   heading.querySelector('p').textContent=lead;
   root.innerHTML=inner;
   return;
 }
 root.classList.add('ap-page');root.innerHTML=`<div class="ap-container"><header class="ap-intro"><div><span class="ap-eyebrow">${html(eyebrow)}</span><h1>${html(title)}</h1><p>${html(lead)}</p></div><a href="index.html" class="ap-btn secondary">بازگشت به خانه</a></header>${inner}</div>${foot()}`;
}
function loading(){return `<div class="ap-empty ap-loader">در حال دریافت اطلاعات از سایت…</div>`;}
function missingDb(){return banner('اتصال پایگاه داده در دسترس نیست. فایل supabase.js این بسته باید در کنار صفحات باشد. اتصال اینترنت و تنظیمات پروژه را بررسی کنید.','error');}
async function user(){
 const client=db();
 if(document.body.dataset.page==='guest'){
   if(!client) throw new Error('ارتباط با سرویس حساب برقرار نشد.');
   const {data,error}=await client.auth.getSession();
   if(error) throw error;
   return data.session?.user || null;
 }
 if(!client) {
   if(ownerView || document.body.dataset.page==='owner') throw new Error('اتصال به سرویس حساب برقرار نشد. دوباره تلاش کن.');
   return null;
 }
 let result;
 try { result=await client.auth.getUser(); }
 catch(error) {
   if(ownerView || document.body.dataset.page==='owner') throw error;
   return null;
 }
 const {data,error}=result;
 if(error && (ownerView || document.body.dataset.page==='owner') &&
    error.name!=='AuthSessionMissingError' && error.code!=='session_not_found') {
   throw new Error('بررسی حساب انجام نشد. اتصال اینترنت را بررسی کن و دوباره تلاش کن.');
 }
 return error ? null : data?.user || null;
}
function loginNeeded(){
 if(ownerView || document.body.dataset.page==='owner') return banner('برای ادامه وارد حساب مالک شو.')+'<p><a class="ap-btn" href="owner-login.html">ورود مالک</a></p>';
 return banner('برای دسترسی به این قسمت ابتدا با حساب خود وارد شوید.')+'<p style="margin-top:13px"><a class="ap-btn" href="auth.html?next='+encodeURIComponent(currentFile+location.search)+'">ورود / ثبت‌نام</a></p>';}
function linkList(items){return `<div class="ap-cards">${items.map(([href,title,desc])=>`<a class="ap-linkcard" href="${href}"><strong>${html(title)}</strong><span>${html(desc)}</span></a>`).join('')}</div>`;}
function field(label,id,type='text',value='',extras=''){return `<label class="ap-field">${html(label)}<input id="${id}" name="${id}" type="${type}" value="${html(value)}" ${extras}></label>`;}
function section(title,content){return `<section class="ap-panel ap-section"><h2>${html(title)}</h2>${content}</section>`;}
async function optionalTable(table,fields='*') {if(!db())return null;try{let {data,error}=await db().from(table).select(fields);if(error){console.info(table,'not available:',error.message);return null}return data||[]}catch(e){console.warn(table,e);return null}}
let propertiesCache=null;
async function properties(){
 if(propertiesCache)return propertiesCache;
 if(!db())throw new Error('فایل supabase.js یافت نشد.');
 const {data,error}=await db().from('properties').select('id,title,location,category,capacity,price,weekend_price,holiday_price,description,image_url,is_active,created_at,owner_id').eq('is_active',true).order('created_at',{ascending:false});
 if(error)throw error;
 const list=(data||[]).map(p=>({...p,spec:{},averageRating:0,ratingCount:0}));
 const ids=new Map(list.map((p,i)=>[String(p.id),i]));
 const [specs,reviews]=await Promise.all([optionalTable('afra_property_specs'),optionalTable('afra_reviews','property_id,score,moderation_status')]);
 for(const s of specs||[]){const idx=ids.get(String(s.property_id));if(idx!==undefined)list[idx].spec=s;}
 const sums=new Map();for(const r of reviews||[]){if(r.moderation_status!=='approved')continue;const key=String(r.property_id);const a=sums.get(key)||{total:0,count:0};a.total+=Number(r.score)||0;a.count++;sums.set(key,a);}
 for(const p of list){const s=sums.get(String(p.id));if(s){p.averageRating=s.total/s.count;p.ratingCount=s.count;}}
 propertiesCache=list;return list;
}
const TYPES=[['villa','ویلا'],['pool','استخردار'],['forest','کلبه جنگلی'],['luxury','لوکس']];
const EXTRAS=[['pool','استخر'],['heated_pool','استخر آب گرم'],['outdoor_pool','استخر روباز'],['jacuzzi','جکوزی'],['coastal','ساحلی'],['forest','جنگلی'],['mountain','کوهستانی'],['luxury','لوکس'],['wooden_cottage','کلبه چوبی'],['economic','اقتصادی'],['pets_allowed','ورود حیوان خانگی'],['parking','پارکینگ'],['internet','اینترنت'],['cooling','سرمایش'],['heating','گرمایش'],['instant_booking','رزرو فوری'],['discounted','تخفیف‌دار'],['high_rating','امتیاز بالا']];
const specTruth=(p,key)=>{
 const s=p.spec||{};
 switch(key){
 case 'pool':return !!s.pool||p.category==='pool';case 'heated_pool':return !!s.heated_pool;
 case 'outdoor_pool':return !!s.outdoor_pool;case 'jacuzzi':return !!s.jacuzzi;
 case 'coastal':return !!s.coastal||(s.terrain||'')==='coastal';case 'forest':return !!s.forest||p.category==='forest';
 case 'mountain':return !!s.mountain;case 'luxury':return !!s.luxury||p.category==='luxury';
 case 'wooden_cottage':return !!s.wooden_cottage;case 'economic':return !!s.economic;
 case 'pets_allowed':return !!s.pets_allowed;case 'parking':return !!s.parking;
 case 'internet':return !!s.internet;case 'cooling':return !!s.cooling;
 case 'heating':return !!s.heating;case 'instant_booking':return !!s.instant_booking;
 case 'discounted':return (Number(s.discount_percent)||0)>0;
 case 'high_rating':return p.ratingCount>0&&p.averageRating>=4;
 default:return false;}
};
const labelType=cat=>TYPES.find(([a])=>cat===a)?.[1]||'اقامتگاه';
function stayCard(p){const s=p.spec||{},discount=Number(s.discount_percent)||0;const id=html(p.id);
 return `<article class="ap-stay"><a class="ap-stay__photo" href="${urlProperty(p)}"><img alt="${html(p.title)}" loading="lazy" src="${safeImg(p.image_url)}"><span class="ap-stay__badge">${discount>0?'٪'+fmt(discount)+' تخفیف':html(labelType(p.category))}</span></a><div class="ap-stay__body"><div class="ap-stay__meta">⌖ ${html(p.location||[s.city,s.province].filter(Boolean).join('، ')||'شهر ثبت نشده')}</div><h3><a href="${urlProperty(p)}">${html(p.title)}</a></h3><div class="ap-stay__meta">👤 ${fmt(p.capacity)} نفر ${s.bedrooms?' · 🛏️ '+fmt(s.bedrooms)+' اتاق':''} ${p.ratingCount?' · ⭐ '+html(p.averageRating.toFixed(1)):' · بدون امتیاز ثبت‌شده'}</div><div class="ap-stay__actions">${afraCardRates(p)}<small class="ap-muted">هر شب</small><div class="ap-inline-actions"><button type="button" class="ap-stay__fav" aria-label="افزودن به علاقه‌مندی‌ها" aria-pressed="false" >♡</button><a href="${urlProperty(p)}" class="ap-btn small">جزئیات</a></div></div></div>${afraPhotoCard(p,/^(https?:\/\/|images\/|assets\/)/i.test(p.image_url||"") ? p.image_url : "images/afra-placeholder.svg",urlProperty(p),"data-fav",safeLocalFavorites().includes(String(p.id)),discount>0?fmt(discount)+"٪ تخفیف":"")}</article>`;
}
function safeLocalFavorites(){try{const value=JSON.parse(localStorage.getItem('afra-platform-favorites')||'[]');return Array.isArray(value)?[...new Set(value.filter(id=>(typeof id==='string'&&id.trim())||(typeof id==='number'&&Number.isFinite(id))).map(String))]:[]}catch{return []}}
function localFavSet(ids){try{localStorage.setItem('afra-platform-favorites',JSON.stringify(ids))}catch(_){}}
async function toggleFavorite(id,btn){const me=await user();if(me&&db()){
 let {data}=await db().from('afra_favorites').select('property_id').eq('user_id',me.id).eq('property_id',id);
 if(data?.length){const {error}=await db().from('afra_favorites').delete().eq('user_id',me.id).eq('property_id',id);if(error){toast('ذخیره علاقه‌مندی ممکن نشد؛ migration را اجرا کنید.',true);return}btn?.setAttribute('aria-pressed','false');toast('از علاقه‌مندی‌ها حذف شد');}
 else{const {error}=await db().from('afra_favorites').insert({user_id:me.id,property_id:id});if(error){toast('ذخیره علاقه‌مندی ممکن نشد؛ migration را اجرا کنید.',true);return}btn?.setAttribute('aria-pressed','true');toast('به علاقه‌مندی‌ها افزوده شد');}
 }else{const f=new Set(safeLocalFavorites());const active=!f.has(id);if(active)f.add(id);else f.delete(id);localFavSet([...f]);btn?.setAttribute('aria-pressed',String(active));toast(active?'به علاقه‌مندی‌های این مرورگر افزوده شد':'از علاقه‌مندی‌ها حذف شد');}}
function bindFavorite(rootEl=document){rootEl.addEventListener('click',e=>{const btn=e.target.closest('[data-fav]');if(btn){e.preventDefault();toggleFavorite(btn.dataset.fav,btn);}});$$('[data-fav]',rootEl).forEach(btn=>{btn.setAttribute('aria-pressed',String(safeLocalFavorites().includes(btn.dataset.fav)))});}
function filtersHTML(){return `<form id="ap-filters" class="ap-panel ap-stack" aria-label="فیلترهای جست‌وجو"><div class="ap-row"><h2 style="margin:0">فیلترها</h2><button type="reset" class="ap-btn small secondary">پاک‌کردن</button></div><div class="ap-form-grid">${field('استان','f-province','text',q('province'),'placeholder="مثلاً مازندران"')}${field('شهر','f-city','text',q('city')||q('destination'),'placeholder="مثلاً رامسر"')}${field('منطقه / روستا','f-area','text',q('area'),'placeholder="نام منطقه"')}${field('نام اقامتگاه','f-title','search',q('name'),'placeholder="جست‌وجوی عنوان"')}${field('حداقل قیمت (تومان)','f-min','number',q('min'),'min="0" step="100000"')}${field('حداکثر قیمت (تومان)','f-max','number',q('max'),'min="0" step="100000"')}${field('تعداد مسافر','f-guests','number',q('guests'),'min="1" max="50"')}${field('حداقل اتاق خواب','f-bedrooms','number',q('bedrooms'),'min="0" max="50"')}${field('حداقل تخت','f-beds','number',q('beds'),'min="0" max="50"')}${field('تاریخ ورود','f-in','date',q('checkin'))}${field('تاریخ خروج','f-out','date',q('checkout'))}</div><label class="ap-field">نوع اقامتگاه<select id="f-type"><option value="">همه انواع</option>${TYPES.map(([v,t])=>`<option value="${v}" ${q('type')===v?'selected':''}>${t}</option>`).join('')}</select></label><div class="ap-filter-section"><h3>امکانات و ویژگی‌ها</h3><p class="ap-muted">فیلتر امکانات فقط آگهی‌هایی را برمی‌گرداند که ویژگی انتخابی در آن‌ها ثبت شده باشد.</p><div class="ap-check-list">${EXTRAS.map(([v,t])=>`<label class="ap-check"><input data-feature="${v}" type="checkbox" ${q(v)==='1'?'checked':''}>${t}</label>`).join('')}</div></div><div class="ap-callout">نتایج با تغییر هر فیلتر به‌روز می‌شوند. موجود بودن تاریخ پس از بررسی تقویم رزرو قطعی می‌شود.</div></form>`;}
function matches(p,state){const s=p.spec||{},norm=normalizeMapText;
 if(state.province&&!norm(s.province||p.location).includes(norm(state.province))&&!norm(p.location).includes(norm(state.province)))return false;
 if(state.city&&!norm(s.city||p.location).includes(norm(state.city))&&!norm(p.location).includes(norm(state.city)))return false;
 if(state.area&&!norm(s.area||p.location).includes(norm(state.area))&&!norm(p.location).includes(norm(state.area)))return false;
 if(state.title&&!norm(p.title).includes(norm(state.title)))return false;
 if(state.type&&p.category!==state.type)return false;
 if(Number(state.min)>0&&Number(p.price)<Number(state.min))return false;
 if(Number(state.max)>0&&Number(p.price)>Number(state.max))return false;
 if(Number(state.guests)>0&&Number(p.capacity)<Number(state.guests))return false;
 if(Number(state.bedrooms)>0&&Number(s.bedrooms||0)<Number(state.bedrooms))return false;
 if(Number(state.beds)>0&&Number(s.beds||0)<Number(state.beds))return false;
 return state.features.every(f=>specTruth(p,f));
}
function readFilters(){const v=id=>$('#'+id)?.value||'';return {province:v('f-province'),city:v('f-city'),area:v('f-area'),title:v('f-title'),min:v('f-min'),max:v('f-max'),guests:v('f-guests'),bedrooms:v('f-bedrooms'),beds:v('f-beds'),type:v('f-type'),checkin:v('f-in'),checkout:v('f-out'),features:$$('[data-feature]:checked').map(e=>e.dataset.feature),sort:v('ap-sort')};}
function sortList(list,sort){return [...list].sort((a,b)=>{const as=a.spec||{},bs=b.spec||{};switch(sort){case 'cheap':return Number(a.price)-Number(b.price);case 'expensive':return Number(b.price)-Number(a.price);case 'popular':return Number(bs.view_count||0)-Number(as.view_count||0);case 'rating':return b.averageRating-a.averageRating;case 'discount':return Number(bs.discount_percent||0)-Number(as.discount_percent||0);default:return String(b.created_at||'').localeCompare(String(a.created_at||''));}})}
function syncQuery(s){const u=new URL(location.href);for(const key of [...u.searchParams.keys()])u.searchParams.delete(key);
 const vals={province:s.province,city:s.city,area:s.area,name:s.title,min:s.min,max:s.max,guests:s.guests,bedrooms:s.bedrooms,beds:s.beds,type:s.type,checkin:s.checkin,checkout:s.checkout};
 Object.entries(vals).forEach(([k,v])=>{if(v)u.searchParams.set(k,v)});s.features.forEach(f=>u.searchParams.set(f,'1'));try{history.replaceState(null,'',u.pathname+u.search)}catch(_){/* about:blank/embedded previews */}}
// Public map: show the approximate coordinates supplied for the listing.
// When there is no point, a clearly labelled *city centre* is used (not a property address).
// The map itself must remain usable even if the database or location data is unavailable.
function locateForMap(p){
 const s=p.spec||{},places=window.AfraMapPlaces;
 const point=places.normalizePoint(s.lat,s.lng);
 if(point)return {...point,approx:false,key:`property:${point.lat},${point.lng}`};
 for(const value of [s.city,p.location,s.area]){
  const city=places.findCity(value);
  if(city)return {...city,approx:true,key:`city:${city.lat},${city.lng}`};
 }
 return null;
}
let activeMap=null, mapSequence=0;
function hideMap(){mapSequence++;if(activeMap){activeMap.remove();activeMap=null;}const el=$('#ap-map');if(el){el.hidden=true;el.replaceChildren();}}
async function showMap(list){
 const el=$('#ap-map');if(!el)return;
 const ticket=++mapSequence;
 if(activeMap){activeMap.remove();activeMap=null;}
 el.hidden=false;el.replaceChildren();
 const groups=new Map();let noPosition=0,registeredCount=0,cityCount=0;
 for(const property of list){
  const pos=locateForMap(property);if(!pos){noPosition++;continue;}
  const groupKey=pos.key;
  if(!groups.has(groupKey))groups.set(groupKey,{...pos,properties:[]});
  groups.get(groupKey).properties.push(property);
  if(pos.approx)cityCount++;else registeredCount++;
 }
 const positions=Array.from(groups.values()),centre=positions.length?[positions[0].lat,positions[0].lng]:[36.8,51.3];
 const info=document.createElement('div');info.className='ap-map-status';info.setAttribute('role','status');
 const counts=[
  registeredCount&&`${fmt(registeredCount)} اقامتگاه با موقعیت تقریبی ثبت‌شده`,
  cityCount&&`${fmt(cityCount)} اقامتگاه در مرکز شهر`,
  noPosition&&`${fmt(noPosition)} اقامتگاه بدون موقعیت قابل نمایش`
 ].filter(Boolean);
 info.textContent=counts.length?counts.join(' · '):'اقامتگاهی مطابق فیلترها برای نمایش روی نقشه پیدا نشد.';
 const note=document.createElement('p');note.className='ap-geo-note';note.textContent='نشانگر خط‌چین مرکز شهر را نشان می‌دهد. نشانگر خط‌پیوسته موقعیت تقریبی ثبت‌شده برای اقامتگاه است.';
 const mount=document.createElement('div');mount.id='ap-leaflet';mount.className='ap-map';
 const fallback=document.createElement('div');fallback.className='ap-map-fallback';
 el.append(info,mount,note,fallback);
 try{
  await window.AfraVectorMap.load();
  if(ticket!==mapSequence||el.hidden)return;
  activeMap=window.AfraVectorMap.mount(mount,positions,centre);
 }catch(e){
  if(ticket!==mapSequence||el.hidden)return;
  console.warn('Afra map could not start:',e);
  mount.remove();fallback.textContent=/webgl/i.test(e?.message||'')
   ?'نمایش نقشهٔ تعاملی در این مرورگر ممکن نشد. فهرست اقامتگاه‌ها در پایین در دسترس است.'
   :'بارگذاری نقشه ممکن نشد. اتصال اینترنت را بررسی کنید.';
  const retry=document.createElement('button');retry.type='button';retry.className='ap-btn';retry.textContent='تلاش دوباره';retry.addEventListener('click',()=>showMap(list));fallback.appendChild(retry);
 }

}
async function filterAvailableProperties(client, candidates, checkin, checkout, isCurrent) {
 const available = [];
 for (let offset = 0; offset < candidates.length && isCurrent(); offset += 4) {
  const batch = candidates.slice(offset, offset + 4);
  const results = await Promise.all(batch.map(async property => {
   const [bookings, blocks] = await Promise.all([
    client.rpc('get_public_booked_dates', {p_property_id: property.id}),
    client.from('afra_property_blocks').select('property_id')
     .eq('property_id', property.id).lt('start_date', checkout).gt('end_date', checkin).limit(1)
   ]);
   if (bookings.error || blocks.error || !Array.isArray(bookings.data) || !Array.isArray(blocks.data)) {
    throw new Error('Availability could not be verified.');
   }
   const booked = bookings.data.some(row => row.check_in && row.check_out
    && String(row.check_in).slice(0, 10) < checkout && String(row.check_out).slice(0, 10) > checkin);
   return !booked && blocks.data.length === 0;
  }));
  available.push(...batch.filter((_, index) => results[index]));
 }
 return available;
}

async function searchPage(onlyMap=false){shell(onlyMap?'نقشه اقامتگاه‌ها':'جست‌وجوی پیشرفته اقامتگاه‌ها','مقصد، بودجه، امکانات و شرایط اقامت را تنظیم کن تا گزینه‌های واقعی موجود در سایت نمایش داده شوند.',`<div class="ap-main-layout"><aside class="ap-side" id="ap-side">${filtersHTML()}</aside><section><div class="ap-result-head"><div><h2 id="ap-count" style="margin:0">در حال جست‌وجو…</h2><small class="ap-muted">قیمت هر شب به تومان است.</small></div><div class="ap-inline-actions"><button class="ap-btn secondary ap-mobile-filter" id="ap-toggle-filters" type="button" aria-controls="ap-side" aria-expanded="false">فیلترها</button><button class="ap-btn secondary" id="ap-toggle-map" type="button" aria-controls="ap-map" aria-pressed="${onlyMap}">${onlyMap?'بستن نقشه':'نمایش روی نقشه'}</button><button class="ap-btn secondary" id="ap-save-search" type="button">ذخیره جست‌وجو</button><label class="ap-field">مرتب‌سازی<select id="ap-sort"><option value="new">جدیدترین</option><option value="cheap">ارزان‌ترین</option><option value="expensive">گران‌ترین</option><option value="popular">محبوب‌ترین</option><option value="rating">بالاترین امتیاز</option><option value="discount">بیشترین تخفیف</option></select></label></div></div><div id="ap-map" hidden aria-label="نمایش نقشه اقامتگاه‌ها"></div><div id="ap-results" class="ap-results-grid">${loading()}</div></section></div>`,'جست‌وجو و فیلترها');
 $('#ap-toggle-filters').addEventListener('click',()=>{const open=$('#ap-side').classList.toggle('ap-open');$('#ap-toggle-filters').setAttribute('aria-expanded',String(open));});
 const target=$('#ap-results');let all=[],dataError=null,mapOn=onlyMap;
 try{all=await properties();}catch(e){dataError=e;console.warn('Afra properties:',e);}
 const requestedType = q('type');
 let unsupportedType = !!requestedType && !TYPES.some(([type]) => type === requestedType);
 let latestResults = null;
 let searchSequence = 0;
 function showResults(list, range = null) {
  if (range) list = list.map(property => ({...property, searchDateRange:range, detailsHref:urlProperty({...property, searchDateRange:range})}));
  latestResults = list;
  $('#ap-count').textContent=fmt(list.length)+' اقامتگاه مطابق فیلترها';
  target.innerHTML=list.length?list.map(stayCard).join(''):banner('اقامتگاهی مطابق این شرایط پیدا نشد. یک یا چند فیلتر را حذف کنید.');
  if(mapOn)showMap(list);
 }
 async function refresh(){
  const ticket = ++searchSequence;
  const isCurrent = () => ticket === searchSequence;
  const state = readFilters();
  latestResults = null;
  if (mapOn) hideMap();
  if (unsupportedType) {
   $('#ap-count').textContent='این نوع اقامتگاه در دسترس نیست';
   target.innerHTML=banner('این دسته فعلاً در افراسفر عرضه نمی‌شود. نوع دیگری انتخاب کنید یا فیلترها را پاک کنید.');
   return;
  }
  if (state.checkin && state.checkout && state.checkout <= state.checkin) {
   $('#ap-count').textContent='تاریخ خروج باید پس از ورود باشد';
   target.innerHTML=banner('تاریخ خروج را اصلاح کنید.','error');
   return;
  }
  if (Number(state.min) > 0 && Number(state.max) > 0 && Number(state.min) > Number(state.max)) {
   $('#ap-count').textContent='بازهٔ قیمت را بررسی کنید';
   target.innerHTML=banner('حداقل قیمت باید کمتر یا مساوی حداکثر قیمت باشد.','error');
   return;
  }
  syncQuery(state);
  if (dataError) {
   $('#ap-count').textContent='اطلاعات اقامتگاه‌ها در دسترس نیست';
   target.innerHTML=banner('بارگذاری اقامتگاه‌ها ناموفق بود: '+dataError.message,'error');
   return;
  }
  const list = sortList(all.filter(p => matches(p, state)), state.sort);
  if (!state.checkin || !state.checkout || !list.length) {
   showResults(list);
   if (!!state.checkin !== !!state.checkout) $('#ap-count').textContent='برای بررسی موجودی، هر دو تاریخ را انتخاب کنید';
   return;
  }
  $('#ap-count').textContent='در حال بررسی موجودی اقامتگاه‌ها…';
  target.innerHTML=loading();
  try {
   const available = await filterAvailableProperties(db(), list, state.checkin, state.checkout, isCurrent);
   if (isCurrent()) showResults(available, {checkin:state.checkin, checkout:state.checkout});
  } catch (error) {
   if (!isCurrent()) return;
   console.warn('Afra availability:', error);
   $('#ap-count').textContent='موجودی اقامتگاه‌ها تأیید نشد';
   target.innerHTML=banner('بررسی موجودی برای این بازه ناموفق بود. جست‌وجو را دوباره امتحان کنید.','error');
  }
 }
 const form=$('#ap-filters');let deb;
 const refreshNow=()=>{clearTimeout(deb);refresh();};
 form.addEventListener('input',()=>{clearTimeout(deb);deb=setTimeout(refresh,170);});
 form.addEventListener('change',event=>{if(event.target.id==='f-type')unsupportedType=false;refreshNow();});
 form.addEventListener('submit',e=>{e.preventDefault();refreshNow();});
 form.addEventListener('reset',e=>{e.preventDefault();unsupportedType=false;$$('input',form).forEach(x=>{if(x.type==='checkbox')x.checked=false;else x.value='';});$$('select',form).forEach(x=>x.selectedIndex=0);refreshNow();});
 $('#ap-sort').addEventListener('change',refreshNow);
 $('#ap-save-search').addEventListener('click',async()=>{const me=await user();if(!me){toast('برای ثبت تاریخچه، ابتدا وارد حساب شوید.',true);return;}const query=Object.fromEntries(new URLSearchParams(location.search).entries());const {error}=await db().from('afra_search_history').insert({user_id:me.id,query_params:query});toast(error?'ثبت جست‌وجو نیاز به اجرای SQL توسعه دارد.':'جست‌وجوی شما ذخیره شد.',!!error);});
 $('#ap-toggle-map').addEventListener('click',()=>{
  mapOn=!mapOn;const button=$('#ap-toggle-map');button.textContent=mapOn?'بستن نقشه':'نمایش روی نقشه';button.setAttribute('aria-pressed',String(mapOn));
  if(mapOn && latestResults)showMap(latestResults);else hideMap();
 });
 bindFavorite(target);refresh();
}
function cardLanding(title,lead,cards,eyebrow){shell(title,lead,linkList(cards),eyebrow)}
function categoryPage(){cardLanding('انواع اقامتگاه‌ها','دسته‌بندی مورد نظر را انتخاب کن؛ نتایج جست‌وجو متناسب با همان دسته فیلتر می‌شوند.',[...TYPES.map(([key,label])=>['search.html?type='+key,label,'مشاهده اقامتگاه‌های این دسته']),['search.html?pool=1','استخردار','جست‌وجوی استخر'],['search.html?discounted=1','تخفیف‌دار','تخفیف‌های واقعی ثبت‌شده']],'دسته‌بندی اقامتگاه');}
function citiesPage(){cardLanding('شهرها و مقصدهای گردشگری','با انتخاب شهر مستقیماً به فیلتر جست‌وجوی مرتبط برو.',[['search.html?city=رامسر','رامسر','مازندران'],['search.html?city=چالوس','چالوس','مازندران'],['search.html?city=نوشهر','نوشهر','مازندران'],['search.html?city=تنکابن','تنکابن','مازندران'],['search.html?city=رشت','رشت','گیلان'],['search.html?city=لاهیجان','لاهیجان','گیلان'],['search.html?city=نمک‌آبرود','نمک‌آبرود','مازندران'],['search.html?city=متل قو','متل قو','مازندران']],'مقصدها');}
function regionsPage(){cardLanding('مناطق گردشگری','نوع طبیعت و منطقه را انتخاب کن.',[['search.html?coastal=1','نزدیک دریا','ساحلی'],['search.html?forest=1','کنار جنگل','جنگلی'],['search.html?mountain=1','کوهستان','کوهستانی'],['search.html?area=روستا','روستاها','منطقه‌های روستایی']],'مناطق گردشگری');}
function marketingPage(which){const pages={
 'about':['درباره افرا سفر','افرا سفر بستری برای جست‌وجو و ثبت درخواست رزرو اقامتگاه است. اطلاعات اقامتگاه‌ها توسط میزبان‌ها ثبت و پس از بررسی منتشر می‌شوند.'],
 'contact':['تماس با افرا سفر','برای پیگیری رزرو، کد رهگیری را از صفحه سفرهای من همراه داشته باشید. برای درخواست پشتیبانی از فرم زیر استفاده کنید.'],
 'rules':['قوانین و مقررات','ارسال درخواست رزرو به‌تنهایی به معنای قطعی‌شدن اقامت نیست. شرایط کنسلی هر اقامتگاه و وضعیت پرداخت باید پیش از واریز بررسی شوند. تا زمان اعلام قطعی‌شدن، آدرس دقیق اقامتگاه در اختیار مسافر قرار نمی‌گیرد.'],
 'privacy':['حریم خصوصی','اطلاعات تماس و رزرو فقط در بخش‌های ضروری و طبق مجوزهای کاربران استفاده می‌شوند. افرا سفر هرگز اطلاعات کارت بانکی را داخل این صفحات ذخیره نمی‌کند.'],
 'faq':['پرسش‌های پرتکرار','پاسخ به مراحل جست‌وجو، رزرو و لغو درخواست.'],
 'magazine':['مجله سفر','ایده‌ها و راهنمای سفر به مناطق شمال ایران.'],
 'journal':['راهنمای انتخاب اقامتگاه','پیش از رزرو ظرفیت واقعی، موقعیت تقریبی، قوانین لغو، امکانات و ساعت تحویل را بررسی کنید.'],
 'become-host':['میزبان افرا سفر شوید','اقامتگاه خود را ثبت کن تا بعد از بررسی هویت و اطلاعات اقامتگاه امکان رزرو فراهم شود.'],
 'last-minute':['پیشنهادهای لحظه آخری','فهرست تخفیف‌های واقعی ثبت‌شده توسط میزبان‌ها، بدون نمایش پیشنهاد ساختگی.'],
 'discounts':['کدهای تخفیف','تخفیف‌ها در مرحله محاسبه مبلغ نهایی و فقط در صورت اعتبارسنجی سرور اعمال می‌شوند.'],
 'referrals':['معرفی دوستان','طرح معرفی دوستان فعلاً فعال نیست. در حال حاضر کد معرفی صادر نمی‌شود و رزروها از این طرح امتیاز یا تخفیف نمی‌گیرند.']};
 const [title,lead]=pages[which];let body='';
 if(which==='faq')body=`<div class="ap-faq">${[['چطور درخواست رزرو ثبت کنم؟','پس از جست‌وجو، صفحه اقامتگاه را باز کنید؛ تاریخ‌های آزاد و ظرفیت را بررسی و درخواست را ثبت کنید.'],['آیا رزرو بلافاصله قطعی است؟','خیر. درخواست ابتدا توسط میزبان بررسی می‌شود و قطعی‌شدن فقط پس از تأیید پرداخت اعلام می‌شود.'],['پیگیری رزرو چگونه است؟','در صفحه سفرهای من، کد رزرو و شماره موبایل ثبت‌شده را وارد کنید.'],['قوانین کنسلی چیست؟','قوانین و مبلغ استرداد وابسته به شرایط همان اقامتگاه و وضعیت پرداخت است. تا تعیین ضوابط نهایی، لغو آنلاین و بازگشت وجه خودکار فعال نیست.'],['تخفیف‌ها چگونه اعمال می‌شوند؟','کد تخفیف باید توسط سیستم رزرو و در سرور اعتبارسنجی شود.']].map(([a,b])=>`<details><summary>${a}</summary><p>${b}</p></details>`).join('')}</div>`;
 else if(which==='magazine')body=linkList([['journal-villa.html','چک‌لیست رزرو مطمئن','اطلاعات مهم پیش از پرداخت'],['cities.html','شهرهای شمال','انتخاب مقصد براساس شهر'],['regions.html','سبک‌های سفر','اقامتگاه جنگلی و ساحلی']]);
 else if(which==='journal')body=`<ol>
   <li>تعداد مهمان‌ها، ظرفیت آگهی و شرایط مهمان اضافه را با هم تطبیق دهید.</li>
   <li>تاریخ ورود و خروج را انتخاب کنید و از میزبان درباره ساعت تحویل و تخلیه بپرسید.</li>
   <li>امکانات ضروری را در توضیحات آگهی و عکس‌ها بررسی کنید. اگر موردی ثبت نشده، پیش از رزرو از میزبان بپرسید.</li>
   <li>مبلغ کل، مهلت پرداخت و شرایط لغو را پیش از واریز از صفحهٔ پیگیری رزرو یا پشتیبانی بررسی کنید.</li>
   <li>کد پیگیری را ذخیره کنید تا بتوانید تأیید میزبان و وضعیت پرداخت را ببینید.</li>
 </ol><div class="ap-inline-actions"><a class="ap-btn" href="search.html">جست‌وجوی اقامتگاه</a><a class="ap-btn secondary" href="my-reservations.html">پیگیری رزرو</a></div>`;
 else if(which==='contact')body=`<p><a class="ap-btn" href="support.html">ثبت درخواست پشتیبانی</a></p><p class="ap-muted">شماره تماس یا نشانی رسمی را در محتوای سایت خودتان درج کنید؛ در این نسخه اطلاعات تماس تأییدنشده ساخته نشده است.</p>`;
 else if(which==='become-host')body=linkList([['owner-register.html','ثبت‌نام میزبان','ورود اطلاعات هویتی و اقامتگاه'],['owner-login.html','ورود میزبان','ورود با حساب فعلی'],['owner-dashboard.html','پنل میزبان','مدیریت اقامتگاه‌ها'],['host-calendar.html','تقویم میزبان','مدیریت تاریخ‌های بسته‌شده']]);
 else if(which==='last-minute')body='<div id="ap-marketing-list" class="ap-results-grid">'+loading()+'</div>';
 else if(which==='discounts')body=linkList([['search.html?discounted=1','اقامتگاه‌های تخفیف‌دار','مشاهده پیشنهادهای موجود'],['my-reservations.html','پیگیری رزرو','نمایش اطلاعات مبلغ و تخفیف ثبت‌شده']]);
 else if(which==='referrals')body=linkList([['guest-dashboard.html','حساب کاربری','مدیریت مشخصات'],['support.html','پشتیبانی','سؤال درباره شرایط جشنواره‌ها']]);
 else if(which==='rules')body=`<div class="ap-faq">${[['مرحله درخواست','درخواست توسط میزبان بررسی می‌شود؛ تا پیش از تأیید نهایی، رزرو قطعی نیست.'],['قیمت و پرداخت','قیمت در زمان ثبت درخواست استعلام می‌شود؛ فقط نتیجه معتبر درگاه و سرور ملاک پرداخت است.'],['کنسلی و بازپرداخت','مبلغ استرداد تابع شرایط اقامتگاه و قرارداد است و باید قبل از پرداخت روشن باشد.'],['حریم خصوصی','جزئیات تماس و آدرس دقیق با کنترل سطح دسترسی ارائه می‌شوند.']].map(([a,b])=>`<details><summary>${a}</summary><p>${b}</p></details>`).join('')}</div>`;
 shell(title,lead,`<section class="ap-panel">${body||'<p class="ap-muted">اطلاعات این صفحه باید بر اساس قوانین و شرایط رسمی کسب‌وکار تکمیل و تأیید شود.</p>'}</section>`,which==='magazine'?'مجله':'راهنما');
 if(which==='faq'||which==='magazine')void window.AfraSiteContent?.show(which==='faq'?'site-faq':'travel-guide',root.querySelector('.ap-container'));
 if(which==='last-minute'){properties().then(p=>{const l=p.filter(x=>Number(x.spec?.discount_percent)>0).sort((a,b)=>Number(b.spec.discount_percent)-Number(a.spec.discount_percent));$('#ap-marketing-list').innerHTML=l.length?l.map(stayCard).join(''):banner('در حال حاضر تخفیف ثبت‌شده و قابل نمایش وجود ندارد.');bindFavorite($('#ap-marketing-list'));}).catch(e=>$('#ap-marketing-list').innerHTML=banner(e.message,'error'));}}
async function authPage(mode=moduleId) {
 const inline=document.body.dataset.page==='guest';
 const signup=mode==='register';
 const next = q('next');
 const validNext = next && /^[a-z0-9_-][a-z0-9_.-]*\.html(?:\?[^#]*)?$/i.test(next);
 const suffix = validNext ? '?next=' + encodeURIComponent(next) : '';
 const go = async () => {
   const {data,error}=await db().auth.getSession();
   if(error || !data.session) throw new Error('نشست ورود ذخیره نشد. اجازهٔ ذخیره‌سازی مرورگر را بررسی کن.');
   if(inline) return renderGuestPanel();
   location.assign(validNext ? next : 'guest-dashboard.html');
 };
 const emailField = id => field('آدرس ایمیل',id,'email','','required dir="ltr" autocomplete="email"');
 shell(signup ? 'ثبت‌نام مهمان' : 'ورود به افرا سفر',
   signup ? 'کد تأیید حساب به آدرس ایمیلت فرستاده می‌شود.' : 'با ایمیل و رمز عبور وارد حساب شو.',
   `<section class="ap-panel">
    <form class="ap-stack" id="ap-email-form">
      ${signup ? field('نام و نام خانوادگی','ap-name','text','','required autocomplete="name" maxlength="100"') : ''}
      ${emailField('ap-email')}
      ${field('رمز عبور','ap-password','password','',signup ? 'required minlength="8" autocomplete="new-password"' : 'required autocomplete="current-password"')}
      <button class="ap-btn" type="submit">${signup ? 'ثبت‌نام و ارسال کد ایمیل' : 'ورود'}</button>
    </form>
    ${signup ? `<p><button type="button" class="ap-btn ghost" id="ap-open-code">قبلاً کد ایمیل گرفته‌ام</button></p>
    <div id="ap-code-panel" hidden><form id="ap-code-form" class="ap-stack">
      ${emailField('ap-code-email')}
      ${field('کد تأیید ایمیل','ap-code','text','','required dir="ltr" inputmode="numeric" autocomplete="one-time-code" minlength="6" maxlength="10"')}
      <button type="submit" class="ap-btn">تأیید ایمیل و ورود</button>
    </form><p><button type="button" class="ap-btn ghost" id="ap-resend">ارسال مجدد کد به ایمیل</button></p></div>` : ''}
    <div id="ap-email-msg" role="status" aria-live="polite"></div>
    <p><a href="${signup ? 'auth.html' : 'register.html'}${suffix}">${signup ? 'ورود به حساب مهمان' : 'ساخت حساب مهمان'}</a></p>
    <a href="${signup ? 'owner-register.html' : 'owner-login.html'}">${signup ? 'ثبت‌نام مالک' : 'ورود مالک'}</a>
   </section>`, 'حساب کاربری');
 if(inline){
   const switchLink=root.querySelector('a[href^="register.html"],a[href^="auth.html"]');
   switchLink.onclick=e=>{e.preventDefault();authPage(signup?'auth':'register')};
 }
 const status = $('#ap-email-msg');
 function openCode(email) {
   $('#ap-code-panel').hidden = false;
   $('#ap-code-email').value = email;
   (email ? $('#ap-code') : $('#ap-code-email')).focus();
 }
 let busy = false;
 async function request(button, work) {
   if (busy) return;
   if (!db()) {status.innerHTML = missingDb(); return;}
   busy = true;
   button.disabled = true;
   status.textContent = 'در حال بررسی…';
   try { await work(db().auth); }
   catch (error) {status.innerHTML = banner(error.message || 'ارتباط برقرار نشد. دوباره تلاش کن.', 'error');}
   finally {busy = false; button.disabled = false;}
 }
 $('#ap-email-form').addEventListener('submit', event => {
   event.preventDefault();
   const email = $('#ap-email').value.trim(), password = $('#ap-password').value;
   request(event.currentTarget.querySelector('button'), async auth => {
     const result = signup
       ? await auth.signUp({email,password,options:{data:{account_type:'guest',full_name:$('#ap-name').value.trim()}}})
       : await auth.signInWithPassword({email,password});
     if (result.error) throw result.error;
     if (!signup || result.data.session) return go();
     $('#ap-password').value = '';
     openCode(email);
     status.textContent = 'کد تأیید را از ایمیلت وارد کن. پوشهٔ هرزنامه را هم بررسی کن.';
   });
 });
 if (!signup) return;
 $('#ap-open-code').onclick = () => openCode($('#ap-email').value.trim());
 $('#ap-code-form').addEventListener('submit', event => {
   event.preventDefault();
   const email = $('#ap-code-email').value.trim();
   const token = $('#ap-code').value.trim().replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
   if (!/^\d{6,10}$/.test(token)) {status.textContent = 'کد عددی داخل ایمیل را وارد کن.'; return;}
   request(event.currentTarget.querySelector('button'), async auth => {
     const {error} = await auth.verifyOtp({email,token,type:'email'});
     if (error) throw error;
     await go();
   });
 });
 $('#ap-resend').onclick = event => {
   if (!$('#ap-code-email').reportValidity()) return;
   request(event.currentTarget, async auth => {
     const {error} = await auth.resend({type:'signup',email:$('#ap-code-email').value.trim()});
     if (error) throw error;
     $('#ap-code').value = '';
     status.textContent = 'درخواست ارسال مجدد ثبت شد. ایمیلت را بررسی کن.';
   });
 };
 if (location.hash === '#verify-email') {
   let email = '';
   try {email = sessionStorage.getItem('afra-guest-verification-email') || '';sessionStorage.removeItem('afra-guest-verification-email');} catch {}
   openCode(email);
 }
}
async function dashboardPage(){shell('پنل مسافر','حساب خود، علاقه‌مندی‌ها و مسیر پیگیری رزروها را مدیریت کن.',`<div id="ap-dashboard" class="ap-stack">${loading()}</div>`,'حساب کاربری');const me=await user();const box=$('#ap-dashboard');if(!me)return authPage('auth');
 const {data:profileData}=await db().from('afra_profiles').select('full_name,phone,city').eq('user_id',me.id).maybeSingle();const profile=profileData||{};
 box.innerHTML=`<div class="ap-grid four"><div class="ap-stat"><strong>👤</strong><small>حساب فعال</small></div><div class="ap-stat"><strong>♡</strong><small>علاقه‌مندی‌ها</small></div><div class="ap-stat"><strong>🧾</strong><small>پیگیری کد رزرو</small></div><div class="ap-stat"><strong>✉</strong><small>پشتیبانی</small></div></div><section class="ap-panel"><h2>اطلاعات پروفایل</h2><p class="ap-muted">شناسه کاربری: <code dir="ltr">${html(me.id)}</code></p><form id="ap-profile-form" class="ap-form-grid">${field('نام و نام خانوادگی','ap-fullname','text',profile.full_name||me.user_metadata?.full_name||'','maxlength="90"')}${field('شماره تماس','ap-contact','tel',profile.phone||me.phone||'','maxlength="22"')}${field('شهر','ap-profilecity','text',profile.city||'','maxlength="60"')}<div style="align-self:end"><button class="ap-btn" type="submit">ذخیره پروفایل</button></div></form><p id="ap-profile-message" role="status"></p></section>${linkList([['my-searches.html','جست‌وجوهای ذخیره‌شده','فیلترهای اخیر خود'],['my-reviews.html','ثبت نظر پس از اقامت','بازخورد اقامت‌های تکمیل‌شده'],['account-bookings.html','سفرهای من','درخواست‌های ثبت‌شده با حساب کاربری'],['notifications.html','اعلان‌های من','پیام‌های داخلی سایت'],['my-reservations.html','پیگیری با کد','رزروهای ثبت‌شده بدون حساب'],['favorites.html','علاقه‌مندی‌ها','اقامتگاه‌های نشان‌شده'],['wallet.html','کیف پول من','موجودی، گردش کیف پول و پرداخت‌های رزرو'],['reviews.html','نظرات من','مشاهده نظرات ثبت‌شده'],['support.html','تیکت پشتیبانی','ارسال درخواست کمک'],['messages.html','پیام‌ها','گفت‌وگوهای دارای دسترسی']])}<button type="button" class="ap-btn secondary" id="ap-signout" style="justify-self:start">خروج از حساب</button>`;
 $('#ap-profile-form').addEventListener('submit',async e=>{e.preventDefault();const payload={user_id:me.id,full_name:$('#ap-fullname').value.trim(),phone:$('#ap-contact').value.trim(),city:$('#ap-profilecity').value.trim()};const {error}=await db().from('afra_profiles').upsert(payload,{onConflict:'user_id'});$('#ap-profile-message').innerHTML=error?banner('ذخیره انجام نشد. ابتدا SQL توسعه را روی دیتابیس اجرا کنید. '+error.message,'error'):banner('اطلاعات پروفایل ذخیره شد.','success');});
 $('#ap-signout').addEventListener('click',async()=>{await db()?.auth.signOut();location.href='index.html';});}
async function favoritePage(){shell('علاقه‌مندی‌های من','اقامتگاه‌های منتخب را برای مقایسه و رزرو سریع پیدا کن.',`<div id="ap-favorites" class="ap-results-grid">${loading()}</div>`,'پنل مسافر');const me=await user();let ids=safeLocalFavorites();if(me&&db()){const {data,error}=await db().from('afra_favorites').select('property_id').eq('user_id',me.id);if(!error)ids=[...new Set([...ids,...(data||[]).map(r=>r.property_id)])];}
 try{const p=(await properties()).filter(x=>ids.includes(String(x.id)));$('#ap-favorites').innerHTML=p.length?p.map(stayCard).join(''):banner('هنوز اقامتگاهی به علاقه‌مندی‌ها اضافه نکرده‌ای.');bindFavorite($('#ap-favorites'));}catch(e){$('#ap-favorites').innerHTML=banner(e.message,'error');}}
async function supportPage(){
 shell('پشتیبانی افرا سفر','درخواست‌ها و پاسخ‌های مدیریت تنها در حساب خودتان نمایش داده می‌شوند.',`<div class="ap-grid two"><section class="ap-panel"><h2>ثبت درخواست</h2><form id="ap-ticket" class="ap-stack">${field('موضوع','ap-ticket-title','text','','required minlength="5" maxlength="120"')}<label class="ap-field">نوع درخواست<select id="ap-ticket-type"><option value="booking">رزرو</option><option value="payment">پرداخت</option><option value="host">میزبانی</option><option value="complaint">شکایت</option><option value="other">سایر</option></select></label><label class="ap-field">شرح<textarea id="ap-ticket-body" required minlength="10" maxlength="4000"></textarea></label><button class="ap-btn" type="submit">ارسال درخواست</button><div id="ap-ticket-msg" role="status"></div></form></section><section class="ap-panel"><div class="ap-row"><h2>درخواست‌های من</h2><button id="ap-ticket-refresh" type="button" class="ap-btn small secondary">تازه‌سازی</button></div><div id="ap-tickets">${loading()}</div></section></div>`,'پشتیبانی');
 const me=await user();if(!me){$('#ap-ticket-msg').innerHTML=loginNeeded();$('#ap-ticket').querySelector('button').disabled=true;$('#ap-tickets').innerHTML=loginNeeded();return;}
 async function reload(){const {data,error}=await db().from('afra_support_tickets').select('id,subject,category,message,status,admin_reply,created_at,updated_at').eq('user_id',me.id).order('created_at',{ascending:false}).limit(100);$('#ap-tickets').innerHTML=error?banner('خواندن درخواست‌ها ممکن نشد: '+error.message,'error'):(data?.length?`<div class="ap-stack">${data.map(t=>`<article class="ap-callout"><div class="ap-row"><strong>${html(t.subject)}</strong><span class="ap-pill">${html(t.status)}</span></div><p>${html(t.message)}</p>${t.admin_reply?`<div class="ap-panel"><strong>پاسخ پشتیبانی</strong><p>${html(t.admin_reply)}</p></div>`:'<small class="ap-muted">هنوز پاسخی ثبت نشده است.</small>'}<small class="ap-muted">${new Date(t.created_at).toLocaleString('fa-IR')}</small></article>`).join('')}</div>`:banner('هنوز درخواستی ثبت نشده است.'));}
 await reload();$('#ap-ticket-refresh').addEventListener('click',reload);
 $('#ap-ticket').addEventListener('submit',async e=>{e.preventDefault();const btn=e.target.querySelector('button[type="submit"]');btn.disabled=true;const payload={user_id:me.id,subject:$('#ap-ticket-title').value.trim(),category:$('#ap-ticket-type').value,message:$('#ap-ticket-body').value.trim()};const {error}=await db().from('afra_support_tickets').insert(payload);btn.disabled=false;$('#ap-ticket-msg').innerHTML=error?banner('ارسال ناموفق: '+error.message,'error'):banner('درخواست ثبت شد.','success');if(!error){e.target.reset();await reload();}});
}
async function walletPage(){
 shell('کیف پول من','موجودی، گردش کیف پول و پرداخت‌های رزرو خود را ببین.',`<div id="ap-wallet">${loading()}</div>`,'مالی مسافر');
 const me=await user(),box=$('#ap-wallet');
 if(!me)return authPage('auth');
 const [balance,entries]=await Promise.all([
   db().from('afra_my_guest_wallet').select('balance_toman').single(),
   db().from('afra_guest_wallet_entries').select('description,amount_toman,created_at').eq('user_id',me.id).order('created_at',{ascending:false}).limit(100)
 ]);
 const summary=section('موجودی کیف پول',balance.error?banner('دریافت موجودی ممکن نشد.','error'):'<strong>'+ledgerMoney(balance.data.balance_toman)+'</strong>');
 const history=section('گردش کیف پول',entries.error?banner('دریافت گردش کیف پول ممکن نشد.','error'):entries.data.length?
   entries.data.map(entry=>'<article class="ap-callout"><strong>'+html(entry.description)+'</strong><p><bdi>'+ledgerMoney(entry.amount_toman)+'</bdi> · '+html(new Date(entry.created_at).toLocaleDateString('fa-IR'))+'</p></article>').join(''):'<p>هنوز تراکنشی در کیف پول شما ثبت نشده است.</p>');
 box.innerHTML=summary+history;
 const {data,error}=await db().from('reservations')
  .select('reservation_code,payment_amount,payment_reference,payment_paid_at')
  .eq('guest_user_id',me.id).eq('payment_status','paid').order('payment_paid_at',{ascending:false}).limit(100);
 if(error){box.insertAdjacentHTML('beforeend',banner('خواندن سابقهٔ پرداخت ممکن نشد.','error'));return;}
 const rows=data||[];
 box.innerHTML+=section('آخرین پرداخت‌ها',rows.length?`<div class="ap-stack">${rows.map(r=>`<article class="ap-callout">
  <strong dir="ltr">${html(r.reservation_code||'—')}</strong>
  <p>${ledgerMoney(r.payment_amount)} · ${r.payment_paid_at?html(new Date(r.payment_paid_at).toLocaleDateString('fa-IR')):'—'}</p>
  ${r.payment_reference?`<p>مرجع پرداخت: <bdi>${html(r.payment_reference)}</bdi></p>`:''}</article>`).join('')}</div>`:'<p>پرداخت تأییدشده‌ای ثبت نشده است.</p>')
  +'<p><a class="ap-btn secondary" href="account-bookings.html">رزروها و درخواست استرداد</a></p>';
}
async function reviewsPage(){
 shell('نظرات مسافران','فقط نظرهای تأییدشده مربوط به اقامت‌های تأیید و پرداخت‌شده منتشر می‌شوند.',`<div id="ap-reviews">${loading()}</div>`,'اعتماد و شفافیت');
 const el=$('#ap-reviews');if(!db()){el.innerHTML=missingDb();return;}
 const {data,error}=await db().from('afra_reviews').select('id,property_id,score,body,created_at').eq('moderation_status','approved').order('created_at',{ascending:false}).limit(100);
 if(error){el.innerHTML=banner('خواندن نظرات ممکن نشد: '+error.message,'error');return;}
 const rows=data||[];if(!rows.length){el.innerHTML=banner('هنوز نظر تأییدشده‌ای برای نمایش ثبت نشده است.');return;}
 const ids=rows.map(r=>r.id);const replies=await db().from('afra_review_replies').select('review_id,body').in('review_id',ids);
 const byId=new Map((replies.data||[]).map(r=>[r.review_id,r.body]));
 el.innerHTML=`<div class="ap-grid autofit">${rows.map(r=>`<article class="ap-panel"><span class="ap-rating">${'★'.repeat(Math.max(1,Math.min(5,Number(r.score)||1)))}</span><p>${html(r.body)}</p>${byId.has(r.id)?`<div class="ap-callout"><strong>پاسخ میزبان</strong><p>${html(byId.get(r.id))}</p></div>`:''}<small class="ap-muted">${new Date(r.created_at).toLocaleDateString('fa-IR')}</small><p><a class="ap-btn small secondary" href="property.html?id=${encodeURIComponent(r.property_id)}">جزئیات اقامتگاه</a></p></article>`).join('')}</div>`;
}
async function comparePage(){shell('مقایسه اقامتگاه‌ها','برای مقایسه، ابتدا اقامتگاه‌ها را در فهرست علاقه‌مندی‌ها ذخیره کن.',`<div id="ap-compare">${loading()}</div>`,'مقایسه');try{const ids=safeLocalFavorites();const r=(await properties()).filter(x=>ids.includes(String(x.id))).slice(0,4);$('#ap-compare').innerHTML=r.length?`<div class="ap-table-wrap ap-panel"><table class="ap-table"><thead><tr><th>ویژگی</th>${r.map(x=>`<th>${html(x.title)}</th>`).join('')}</tr></thead><tbody>${[['شهر',x=>html(x.location||'ثبت نشده')],['قیمت هر شب',x=>money(x.price)],['ظرفیت',x=>fmt(x.capacity)+' نفر'],['اتاق خواب',x=>html(x.spec?.bedrooms??'ثبت نشده')],['استخر',x=>specTruth(x,'pool')?'بله':'ثبت نشده'],['تخفیف',x=>Number(x.spec?.discount_percent||0)?fmt(x.spec.discount_percent)+'٪':'ثبت نشده'],['جزئیات',x=>`<a class="ap-btn small" href="${urlProperty(x)}">مشاهده</a>`]].map(([key,fn])=>`<tr><th>${key}</th>${r.map(x=>`<td>${fn(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:banner('برای مقایسه، ابتدا اقامتگاه‌ها را به علاقه‌مندی‌ها اضافه کنید.');}catch(e){$('#ap-compare').innerHTML=banner(e.message,'error');}}
async function bookingPage(){
 const id=q('id');
 shell('درخواست رزرو با حساب مسافر','تاریخ و تعداد مسافران را وارد کن تا نرخ شب‌ها محاسبه شود. پس از ثبت درخواست می‌توانی وضعیت بررسی و پرداخت را دنبال کنی.',`<div id="ap-booking" class="ap-stack">${loading()}</div>`,'رزرو اقامتگاه');
 const box=$('#ap-booking');
 if(!id){box.innerHTML=banner('اقامتگاهی انتخاب نشده است.')+'<a class="ap-btn" href="search.html">جست‌وجوی اقامتگاه</a>';return;}
 if(!db()){box.innerHTML=missingDb();return;}
 const me=await user();if(!me){box.innerHTML=loginNeeded();return;}
 try{
  const {data:p,error}=await db().from('properties').select('id,title,location,capacity,price,is_active').eq('id',id).eq('is_active',true).single();
  if(error)throw error;
  const {data:profile}=await db().from('afra_profiles').select('full_name,phone').eq('user_id',me.id).maybeSingle();
  const initialName=profile?.full_name||me.user_metadata?.full_name||'';
  const initialPhone=profile?.phone||me.phone||me.user_metadata?.phone||'';
  box.innerHTML=`<section class="ap-panel"><h2>${html(p.title)}</h2><p class="ap-muted">${html(p.location||'')} · ظرفیت ${fmt(p.capacity)} نفر · قیمت پایه ${money(p.price)} برای هر شب</p>
    <form id="ap-new-booking" class="ap-form-grid">
    ${field('نام و نام خانوادگی مسافر','ap-book-name','text',initialName,'required minlength="2" maxlength="100" autocomplete="name"')}
    ${field('شماره تماس','ap-book-phone','tel',initialPhone,'required minlength="7" maxlength="20" autocomplete="tel"')}
    ${field('تاریخ ورود (شمسی)','ap-book-in','date',q('checkin'),'required min="'+newDate()+'"')}
    ${field('تاریخ خروج (شمسی)','ap-book-out','date',q('checkout'),'required min="'+newDate()+'"')}
    ${field('تعداد نفرات','ap-book-guests','number',q('guests')||String(Math.min(2,Number(p.capacity)||1)),'required min="1" max="'+Number(p.capacity)+'"')}
    <label class="ap-field wide">پیام به میزبان (اختیاری)<textarea id="ap-book-note" maxlength="1000" placeholder="درخواست یا توضیحات لازم"></textarea></label>
    <div class="wide"><p id="ap-book-quote" role="status"></p><details id="ap-book-nights" hidden><summary>ریز قیمت شب‌ها</summary><ul></ul></details></div>
    <button class="ap-btn" type="submit">ثبت درخواست رزرو</button><div id="ap-book-result" class="wide" role="status"></div></form>
    <p class="ap-muted">نرخ پایه، آخر هفته، تعطیلات و تاریخ‌های ویژه در برآورد لحاظ می‌شود. مبلغ نهایی با تأیید درخواست ثبت می‌شود.</p></section>`;
  const form=$('#ap-new-booking');
  let quoteSequence=0;
  async function quote(){
   const request=++quoteSequence;
   const checkIn=$('#ap-book-in').value,checkOut=$('#ap-book-out').value;
   const output=$('#ap-book-quote'),details=$('#ap-book-nights');
   details.hidden=true;
   if(!checkIn||!checkOut||checkOut<=checkIn){output.textContent='';return;}
   output.textContent='در حال محاسبهٔ قیمت اقامت…';
   try{
    const {data,error}=await db().rpc('get_property_price_quote',{
     p_property_id:p.id,p_check_in:checkIn,p_check_out:checkOut
    });
    if(request!==quoteSequence)return;
    const total=Number(data?.total);
    if(error||data?.currency!=='TOMAN'||!Number.isSafeInteger(total)||total<=0||!Array.isArray(data.days))throw new Error('Invalid quote');
    const labels={weekday:'نرخ پایه',weekend:'آخر هفته',holiday:'تعطیلات خاص',special:'نرخ ویژهٔ تاریخ'};
    const nights=data.days.map(day=>{
     const item=document.createElement('li');
     item.textContent=jDate(day.date)+' · '+(labels[day.type]||'نرخ شب')+' · '+money(day.amount);
     return item;
    });
    details.querySelector('ul').replaceChildren(...nights);
    details.hidden=false;
    output.textContent='برآورد '+fmt(nights.length)+' شب: '+money(total);
   }catch(_){
    if(request===quoteSequence)output.textContent='قیمت این بازه دریافت نشد. تاریخ‌ها را دوباره بررسی کن.';
   }
  }
  form.addEventListener('change',event=>{
   if(event.target.matches('#ap-book-in,#ap-book-out'))void quote();
  });
  void quote();
  form.addEventListener('submit',async e=>{
   e.preventDefault();const name=$('#ap-book-name').value.trim(),phone=$('#ap-book-phone').value.trim(),a=$('#ap-book-in').value,b=$('#ap-book-out').value,guests=Number($('#ap-book-guests').value);
   const output=$('#ap-book-result');if(!name||name.length<2||phone.length<7||!a||!b||b<=a||a<newDate()||!Number.isInteger(guests)||guests<1||guests>Number(p.capacity)){output.innerHTML=banner('نام، تماس، تاریخ یا تعداد نفرات معتبر نیست.','error');return;}
   const button=form.querySelector('button[type="submit"]');button.disabled=true;
   try{
    const {data,error}=await db().rpc('create_public_reservation',{p_property_id:p.id,p_guest_name:name,p_guest_phone:phone,p_check_in:a,p_check_out:b,p_guest_count:guests,p_guest_message:$('#ap-book-note').value.trim()||null});
    if(error)throw error;
    const result=Array.isArray(data)?data[0]:data;
    if(!result?.reservation_code)throw new Error('کد ثبت درخواست از سرویس رزرو دریافت نشد. برای جلوگیری از ثبت دوباره، ابتدا حساب رزروها را بررسی کنید.');
    window.AfraReservationFlow.openCheckout({
     code:result.reservation_code,phone,title:p.title,checkIn:a,checkOut:b,guests
    });
   }catch(err){output.innerHTML=banner('ثبت درخواست ناموفق: '+(err?.message||'خطای نامشخص'),'error');}
   finally{button.disabled=false;}
  });
 }catch(e){box.innerHTML=banner('امکان دریافت اطلاعات اقامتگاه وجود ندارد: '+e.message,'error')+'<a href="search.html" class="ap-btn">بازگشت به جست‌وجو</a>';}
}
async function accountBookingsPage(){
 shell('رزروهای حساب من','رزروهای واقعی متصل به حساب ورود شما، شامل وضعیت درخواست و پرداخت، در این صفحه نشان داده می‌شوند.',`<div id="ap-accountbookings" class="ap-stack">${loading()}</div><div id="ap-refund-requests"></div>`,'حساب مسافر');
 const me=await user(),box=$('#ap-accountbookings');if(!me){box.innerHTML=loginNeeded();return;}
 const {data,error}=await db().from('reservations').select('id,reservation_code,property_id,check_in,check_out,guest_count,status,payment_status,payment_amount,payment_deadline_at,created_at').eq('guest_user_id',me.id).order('created_at',{ascending:false}).limit(100);
 if(error){box.innerHTML=banner('خواندن رزروها ممکن نشد: '+error.message,'error');return;}
 const rows=data||[];box.innerHTML=rows.length?rows.map(r=>`<article class="ap-panel"><div class="ap-row"><h3>کد ${html(r.reservation_code||r.id)}</h3><span class="ap-pill">${html(r.status)} · ${html(r.payment_status)}</span></div>
 <p>ورود ${html(jDate(r.check_in))} · خروج ${html(jDate(r.check_out))} · ${fmt(r.guest_count)} نفر</p>
 <p>${r.payment_amount!==null&&r.payment_amount!==undefined?'مبلغ ثبت‌شده در سیستم: '+money(r.payment_amount):'مبلغ قطعی هنوز ثبت نشده است.'}</p>
 ${r.payment_deadline_at?`<p class="ap-muted">مهلت پرداخت: ${new Date(r.payment_deadline_at).toLocaleString('fa-IR')}</p>`:''}
 <div class="ap-inline-actions"><a class="ap-btn small secondary" href="property.html?id=${encodeURIComponent(r.property_id)}">اقامتگاه</a>
 <a class="ap-btn small secondary" href="messages.html?reservation_id=${encodeURIComponent(r.id)}">پیام به میزبان</a>
 <a class="ap-btn small secondary" href="my-reservations.html?code=${encodeURIComponent(r.reservation_code||'')}">پیگیری با کد</a>
 ${r.status==='confirmed'&&r.payment_status==='unpaid'&&r.reservation_code?`<a class="ap-btn small" href="payment.html#code=${encodeURIComponent(r.reservation_code)}">وضعیت پرداخت</a>`:''}
 ${r.status==='pending'&&r.payment_status==='unpaid'?`<button class="ap-btn small secondary" type="button" data-cancel-pending="${html(r.id)}">لغو درخواست در انتظار</button>`:'<a class="ap-btn small secondary" href="support.html">پیگیری لغو و بازپرداخت</a>'}</div></article>`).join(''):banner('درخواستی به این حساب متصل نشده است. رزروهای قدیمی که بدون ورود ثبت شده‌اند را می‌توان از صفحه «پیگیری با کد» دنبال کرد.')+'<p><a class="ap-btn" href="my-reservations.html">پیگیری رزرو قدیمی</a></p>';
 const paidReservations=rows.filter(r=>r.status==='confirmed'&&r.payment_status==='paid');
 void window.AfraFinanceRequests.mount($('#ap-refund-requests'),{
  api:db(),kind:'refund',requesterId:me.id,reservations:paidReservations
 });
 box.addEventListener('click', async event => {
  const button = event.target.closest('[data-cancel-pending]');
  if (!button || button.disabled || !confirm('درخواست رزرو لغو شود؟')) return;
  button.disabled = true;
  try {
   const {data, error} = await db().rpc('cancel_pending_guest_reservation', {p_reservation_id:button.dataset.cancelPending});
   if (error) throw error;
   toast(data === true ? 'درخواست رزرو لغو شد.' : 'درخواست دیگر قابل لغو نیست.', data !== true);
   await accountBookingsPage();
  } catch (_) {
   toast('لغو درخواست انجام نشد. دوباره تلاش کنید یا با پشتیبانی تماس بگیرید.', true);
   button.disabled = false;
  }
 });
}
async function notificationsPage(){
 shell('اعلان‌های من','اعلان‌ها به حساب خودتان متصل‌اند؛ موارد خوانده‌نشده را می‌توانید علامت بزنید.',`<section class="ap-panel"><div class="ap-row"><h2>آخرین اعلان‌ها</h2><button type="button" id="ap-notices-refresh" class="ap-btn secondary small">تازه‌سازی</button></div><div id="ap-notices">${loading()}</div></section>`,'اعلان‌ها');
 const me=await user(),box=$('#ap-notices');if(!me){box.innerHTML=loginNeeded();return;}
 async function refresh(){const {data,error}=await db().from('afra_notifications').select('id,title,body,created_at,read_at').eq('user_id',me.id).order('created_at',{ascending:false}).limit(100);box.innerHTML=error?banner('خواندن اعلان‌ها ممکن نشد: '+error.message,'error'):(data?.length?data.map(r=>`<article class="ap-callout" style="margin-bottom:12px"><div class="ap-row"><h3>${html(r.title)}</h3>${r.read_at?'<span class="ap-muted">خوانده‌شده</span>':`<button type="button" class="ap-btn small secondary" data-read-notice="${html(r.id)}">علامت‌گذاری خوانده‌شده</button>`}</div><p>${html(r.body||'')}</p><small class="ap-muted">${new Date(r.created_at).toLocaleString('fa-IR')}</small></article>`).join(''):banner('اعلانی وجود ندارد.'));}
 await refresh();$('#ap-notices-refresh').addEventListener('click',refresh);
 box.addEventListener('click',async e=>{const btn=e.target.closest('[data-read-notice]');if(!btn)return;btn.disabled=true;const {error}=await db().from('afra_notifications').update({read_at:new Date().toISOString()}).eq('id',btn.dataset.readNotice).eq('user_id',me.id);if(error){toast('ثبت وضعیت خواندن ممکن نشد: '+error.message,true);btn.disabled=false;return;}await refresh();});
}

function paymentPage(kind){const title=kind==='payment'?'پرداخت رزرو':kind==='result'?'نتیجه پرداخت':'سند رزرو';shell(title,'وضعیت پرداخت و سند رزرو فقط باید از داده تأیید‌شده سمت سرور دریافت شوند.',`<section class="ap-panel">${banner(kind==='payment'?'در این بسته هیچ درگاه بانکی به‌صورت نمایشی یا ناامن فعال نشده است. برای پرداخت، ابتدا رزرو تأییدشده و مسیر معتبر درگاه باید در سمت سرور ایجاد شود.':kind==='result'?'از روی پارامترهای مرورگر نمی‌توان موفقیت پرداخت را تأیید کرد. نتیجه معتبر فقط از سرور و گزارش رسمی درگاه است.':'صدور سند معتبر پس از رزرو قطعی و ثبت پرداخت تأییدشده انجام می‌شود.')}<div class="ap-inline-actions"><a class="ap-btn" href="my-reservations.html">بررسی آخرین وضعیت رزرو</a><a class="ap-btn secondary" href="support.html">پشتیبانی</a></div></section>`,'پرداخت امن');}
async function hostCalendarPage(){shell('تقویم میزبان','تاریخ‌های غیرقابل رزرو را فقط برای اقامتگاه‌های متعلق به خودت ثبت کن.',`<div id="ap-hostcal">${loading()}</div>`,'پنل میزبان');const me=await user(),box=$('#ap-hostcal');if(!me){box.innerHTML=loginNeeded();return;}const {data:rows,error}=await db().from('properties').select('id,title').eq('owner_id',me.id);if(error){box.innerHTML=banner(error.message,'error');return;}if(!rows?.length){box.innerHTML=banner('هنوز اقامتگاهی برای این حساب ثبت نشده است.')+'<a href="owner-dashboard.html" class="ap-btn">پنل میزبان</a>';return;}
 box.innerHTML=`<section class="ap-panel"><h2>بستن تاریخ</h2><form class="ap-form-grid" id="ap-block-form"><label class="ap-field">اقامتگاه<select id="ap-block-property">${rows.map(p=>`<option value="${html(p.id)}">${html(p.title)}</option>`).join('')}</select></label>${field('از تاریخ','ap-block-start','date','','required')}${field('تا تاریخ (انحصاری)','ap-block-end','date','','required')}<label class="ap-field wide">علت مسدودکردن<input id="ap-block-reason" maxlength="180" placeholder="مثلاً تعمیرات یا استفاده شخصی"></label><button type="submit" class="ap-btn">ثبت بازه مسدود</button></form><p id="ap-block-msg" role="status"></p></section><section class="ap-panel"><h2>بازه‌های بسته‌شده</h2><div id="ap-block-list">${loading()}</div></section><section class="ap-panel"><h2>قیمت ویژه هر شب</h2><form id="ap-rate-form" class="ap-form-grid">${field('تاریخ','ap-rate-date','date','','required')}${field('قیمت آن شب (تومان)','ap-rate-price','number','','min="0" required step="10000"')}${field('توضیح','ap-rate-note','text','','maxlength="160"')}<button class="ap-btn" type="submit">ذخیره قیمت</button></form><div id="ap-rate-msg" role="status"></div><div id="ap-rate-list" style="margin-top:12px">${loading()}</div></section><section class="ap-panel"><h2>درخواست‌های رزرو با حساب کاربری</h2><div id="ap-host-orders">${loading()}</div></section>`;
 async function reload(){const id=$('#ap-block-property').value;const {data,error}=await db().from('afra_property_blocks').select('id,start_date,end_date,reason').eq('property_id',id).order('start_date',{ascending:false});$('#ap-block-list').innerHTML=error?banner('برای مدیریت تقویم، migration دیتابیس را اجرا کنید.','error'):(data?.length?data.map(b=>`<div class="ap-row" style="padding:9px;border-bottom:1px solid var(--ap-line)"><span>${html(jDate(b.start_date))} تا ${html(jDate(b.end_date))} — ${html(b.reason||'بدون توضیح')}</span><button type="button" class="ap-btn small secondary" data-unblock="${html(b.id)}">بازکردن تاریخ</button></div>`).join(''):banner('بازه‌ای مسدود نشده است.'));}
 $('#ap-block-property').addEventListener('change',()=>{reload();loadRates();});$('#ap-block-form').addEventListener('submit',async e=>{e.preventDefault();const a=$('#ap-block-start').value,b=$('#ap-block-end').value;if(!a||!b||b<=a){$('#ap-block-msg').innerHTML=banner('تاریخ پایان باید پس از شروع باشد.','error');return;}const {error}=await db().from('afra_property_blocks').insert({property_id:$('#ap-block-property').value,start_date:a,end_date:b,reason:$('#ap-block-reason').value.trim()});$('#ap-block-msg').innerHTML=error?banner(error.message,'error'):banner('تاریخ‌ها مسدود شدند.','success');if(!error){e.target.reset();reload();}});$('#ap-block-list').addEventListener('click',async e=>{const b=e.target.closest('[data-unblock]');if(!b)return;if(!confirm('این بازه را دوباره باز می‌کنی؟'))return;const {error}=await db().from('afra_property_blocks').delete().eq('id',b.dataset.unblock);if(error)toast(error.message,true);else reload()});reload();async function loadRates(){const property=$('#ap-block-property').value;const {data,error}=await db().from('afra_special_rates').select('property_id,stay_date,night_price,note').eq('property_id',property).order('stay_date',{ascending:true}).limit(100);$('#ap-rate-list').innerHTML=error?banner('قیمت‌های ویژه بعد از اجرای SQL فعال می‌شوند.','error'):(data?.length?data.map(x=>`<div class="ap-row" style="border-bottom:1px solid var(--ap-line);padding:7px"><span>${html(jDate(x.stay_date))} · ${money(x.night_price)} · ${html(x.note||'')}</span><button class="ap-btn small secondary" data-delete-rate="${html(x.stay_date)}">حذف</button></div>`).join(''):banner('برای این اقامتگاه، قیمت روزانه ویژه‌ای ثبت نشده است.'));}
$('#ap-rate-form').addEventListener('submit',async e=>{e.preventDefault();const payload={property_id:$('#ap-block-property').value,stay_date:$('#ap-rate-date').value,night_price:Number($('#ap-rate-price').value),note:$('#ap-rate-note').value.trim()};const {error}=await db().from('afra_special_rates').upsert(payload,{onConflict:'property_id,stay_date'});$('#ap-rate-msg').innerHTML=error?banner(error.message,'error'):banner('قیمت ویژه ذخیره شد.','success');if(!error){e.target.reset();loadRates();}});
$('#ap-rate-list').addEventListener('click',async e=>{const btn=e.target.closest('[data-delete-rate]');if(!btn)return;if(!confirm('قیمت ویژه این روز حذف شود؟'))return;const {error}=await db().from('afra_special_rates').delete().eq('property_id',$('#ap-block-property').value).eq('stay_date',btn.dataset.deleteRate);if(error)toast(error.message,true);else loadRates();});loadRates();async function loadHostOrders(){
 const {data,error}=await db().from('reservations').select('id,reservation_code,property_id,check_in,check_out,guest_count,payment_amount,status,payment_status,guest_user_id,created_at').in('property_id',rows.map(x=>x.id)).order('created_at',{ascending:false}).limit(100);
 const panel=$('#ap-host-orders');
 panel.innerHTML=error?banner('خواندن درخواست‌های رزرو ناموفق بود: '+error.message,'error'):(data?.length?data.map(r=>`<article style="padding:12px;border-bottom:1px solid var(--ap-line)">
 <div class="ap-row"><strong>${html(r.reservation_code||r.id)} · ${html(r.status)}</strong><span>${r.payment_amount!==null&&r.payment_amount!==undefined?money(r.payment_amount):'مبلغ نهایی ثبت نشده است'}</span></div>
 <p class="ap-muted">${html(jDate(r.check_in))} تا ${html(jDate(r.check_out))} · ${fmt(r.guest_count)} نفر · پرداخت: ${html(r.payment_status)}</p>
 <div class="ap-inline-actions">${r.guest_user_id?`<a class="ap-btn small secondary" href="messages.html">گفت‌وگو با مسافر</a>`:''}
 ${r.status==='pending'?`<button type="button" class="ap-btn small" data-host-approval="${html(r.id)}" data-yes="1">تأیید امن رزرو</button><button type="button" class="ap-btn small secondary" data-host-approval="${html(r.id)}" data-yes="0">رد درخواست</button>`:''}</div></article>`).join(''):banner('درخواستی برای اقامتگاه‌های شما ثبت نشده است.'));
}
const pendingHostActions = new Set();
$('#ap-host-orders').addEventListener('click', async event => {
 const button = event.target.closest('[data-host-approval]');
 if (!button) return;
 const id = button.dataset.hostApproval;
 if (pendingHostActions.has(id)) return;
 const approve = button.dataset.yes === '1';
 if (!confirm(approve ? 'درخواست رزرو تأیید شود؟ تاریخ‌ها در دیتابیس بررسی می‌شوند.' : 'این درخواست رد شود؟')) return;

 pendingHostActions.add(id);
 button.disabled = true;
 try {
  const client = db();
  const result = approve
   ? await client.rpc('confirm_owner_reservation', {p_reservation_id: id})
   : await client.from('reservations').update({status: 'rejected'})
    .eq('id', id).eq('status', 'pending').in('property_id', rows.map(property => property.id))
    .select('id').maybeSingle();

  if (result.error) throw result.error;
  const data = Array.isArray(result.data) ? result.data[0] : result.data;
  if ((approve ? data?.reservation_id : data?.id) !== id) {
   toast('وضعیت درخواست تغییر کرده یا عملیات تأیید نشد.', true);
   await loadHostOrders();
   return;
  }
  toast(approve ? 'درخواست رزرو تأیید شد.' : 'درخواست رزرو رد شد.');
  await loadHostOrders();
 } catch (error) {
  toast('تغییر وضعیت انجام نشد: ' + (error?.message || 'خطای ارتباط با سرور'), true);
 } finally {
  pendingHostActions.delete(id);
  button.disabled = false;
 }
});
loadHostOrders();
}
async function hostFinancePage(which='finance'){shell(which==='performance'?'آمار عملکرد میزبان':'درآمد و تسویه میزبان','گزارش‌ها فقط از داده ثبت‌شده و قابل‌خواندن برای میزبان محاسبه می‌شوند.',`<div id="ap-hostfin">${loading()}</div>`,'پنل میزبان');const me=await user(),box=$('#ap-hostfin');if(!me){box.innerHTML=loginNeeded();return;}const {data:p,error}=await db().from('properties').select('id,title').eq('owner_id',me.id);if(error){box.innerHTML=banner(error.message,'error');return;}const ids=(p||[]).map(x=>x.id);if(!ids.length){box.innerHTML=banner('اقامتگاهی متعلق به این حساب ثبت نشده است.');return;}const {data:bookings,error:be}=await db().from('reservations').select('id,property_id,payment_amount,payment_status,status,created_at,check_in,check_out,payment_paid_at').in('property_id',ids);if(be){box.innerHTML=banner('گزارش رزروها برای حساب شما قابل خواندن نیست.','error')+linkList([['owner-dashboard.html','پنل میزبان','مدیریت کنونی اقامتگاه‌ها'],['owner-reservations.html','درخواست‌های موجود','سامانه فعلی رزرو']]);return;}
 const [balance, ledger] = await Promise.all([
  db().from('afra_wallet_balances').select('balance_toman').eq('account_type','owner').eq('owner_user_id',me.id).maybeSingle(),
  db().from('afra_wallet_transactions').select('entry_type,amount_toman,created_at')
   .eq('account_type','owner').eq('owner_user_id',me.id).order('created_at',{ascending:false}).limit(30)
 ]);
 const entryNames = {booking_credit:'سهم رزرو',booking_refund:'برگشت سهم رزرو',manual_adjustment:'اصلاح مانده'};
 const entries = ledger.error ? banner('سوابق کیف پول دریافت نشد.','error')
  : (ledger.data?.length ? `<ul>${ledger.data.map(entry=>`<li>${html(entryNames[entry.entry_type] || 'ثبت مالی')} · ${money(entry.amount_toman)} · ${html(new Date(entry.created_at).toLocaleDateString('fa-IR'))}</li>`).join('')}</ul>` : '<p>گردشی ثبت نشده است.</p>');
 const walletPanel = section('کیف پول مالک', (balance.error
  ? banner('ماندهٔ کیف پول دریافت نشد.','error')
  : `<p><strong>${money(balance.data?.balance_toman ?? 0)}</strong> · ماندهٔ ثبت‌شده پس از کسر کارمزد ۱۰٪ افراسفر</p>`)
  + '<p class="ap-muted">ماندهٔ دفتر مالی؛ تاریخ برنامه‌ریزی‌شده در جدول رزروها دیده می‌شود. وضعیت واریز بانکی هنوز ثبت نمی‌شود.</p><h3>۳۰ گردش آخر</h3>'+entries);
 const rows=bookings||[],paid=rows.filter(x=>x.payment_status==='paid'),total=paid.reduce((s,x)=>s+Number(x.payment_amount||0),0);box.innerHTML=walletPanel+`<div class="ap-grid four"><div class="ap-stat"><strong>${fmt(ids.length)}</strong><small>اقامتگاه‌ها</small></div><div class="ap-stat"><strong>${fmt(rows.length)}</strong><small>درخواست رزرو</small></div><div class="ap-stat"><strong>${fmt(paid.length)}</strong><small>پرداخت‌های تأییدشده</small></div><div class="ap-stat"><strong>${money(total)}</strong><small>مبلغ کل پرداخت‌شده</small></div></div>${section('سوابق رزرو',rows.length?`<div class="ap-table-wrap"><table class="ap-table"><thead><tr><th>تاریخ</th><th>وضعیت رزرو</th><th>پرداخت</th><th>مبلغ</th><th>تاریخ برنامه‌ریزی‌شدهٔ تسویه</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${new Date(x.created_at).toLocaleDateString('fa-IR')}</td><td>${html(x.status)}</td><td>${html(x.payment_status)}</td><td>${money(x.payment_amount)}</td><td>${html(window.AfraSettlement.label(x))}</td></tr>`).join('')}</tbody></table></div>`:'هنوز رزروی ثبت نشده است.')}${banner('ماندهٔ کیف پول از دفتر مالی سامانه خوانده می‌شود. این گزارش برای مشاهدهٔ مانده و سوابق است.')}`; if(which==='finance'){
  const requests=document.createElement('div');
  box.appendChild(requests);
  void window.AfraFinanceRequests.mount(requests,{api:db(),kind:'payout',requesterId:me.id});
 }
}
function hostRoutePage(which){const pages={add:['افزودن اقامتگاه','ثبت مشخصات، تصاویر و قیمت در پنل میزبان فعلی انجام می‌شود.'],manage:['مدیریت اقامتگاه','ویرایش آگهی، عکس‌ها و غیرفعال‌سازی در پنل میزبان فعلی در دسترس است.']};const [a,b]=pages[which];cardLanding(a,b,[['property-settings.html','تکمیل امکانات اقامتگاه','نوع امکانات و موقعیت تقریبی'],[which==='add'?'owner-dashboard.html#new-listing':'owner-dashboard.html',which==='add'?'ثبت اقامتگاه جدید':'ورود به پنل میزبان','مدیریت اقامتگاه‌ها'],['host-calendar.html','تقویم میزبان','مسدودکردن روزها'],['owner-reservations.html','درخواست‌های رزرو','تأیید یا رد درخواست'],['host-finance.html','گزارش مالی','داده‌های پرداخت تأییدشده']],'میزبانی');}
async function adminPage(which){shell('مدیریت '+({'users':'کاربران','hosts':'میزبان‌ها','properties':'اقامتگاه‌ها','bookings':'رزروها','payments':'پرداخت‌ها','discounts':'تخفیف‌ها','content':'محتوا','support':'پشتیبانی','reviews':'نظرات'}[which]||''),'دسترسی مدیر با تابع امن is_admin و سیاست‌های RLS دیتابیس کنترل می‌شود.',`<div id="ap-admin">${loading()}</div>`,'پنل مدیریت');const box=$('#ap-admin'),me=await user();if(!me){box.innerHTML=loginNeeded();return;}const {data:isAdmin,error:adminError}=await db().rpc('is_admin');if(adminError||isAdmin!==true){box.innerHTML=banner('این حساب مجوز مدیریت ندارد. مجوز از جدول admins و تابع is_admin بررسی می‌شود.','error');return;}
 if(which==='content'){await window.AfraSiteContent.edit(box);return;}
 if(which==='discounts'){await adminListingDiscounts(box);return;}
 const map={users:['afra_profiles','user_id,full_name,phone,city,created_at'],hosts:['owner_profiles','*'],properties:['properties','id,title,location,category,is_active,created_at'],bookings:['reservations','id,reservation_code,property_id,status,payment_status,created_at'],payments:['reservations','id,reservation_code,payment_status,payment_amount,payment_reference,created_at'],support:['afra_support_tickets','id,subject,category,status,created_at'],reviews:['afra_reviews','id,property_id,score,body,moderation_status,created_at']};
 const links=[['admin.html','داشبورد فعلی','مدیریت درخواست‌ها و آگهی‌ها'],['admin-users.html','کاربران','لیست پروفایل'],['admin-hosts.html','میزبان‌ها','تأیید میزبان'],['admin-properties.html','اقامتگاه‌ها','آگهی‌ها'],['admin-bookings.html','رزروها','وضعیت رزرو'],['admin-payments.html','پرداخت‌ها','سوابق درگاه'],['admin-discounts.html','تخفیف‌ها','نرخ تخفیف هر اقامتگاه'],['admin-support.html','پشتیبانی','درخواست‌ها'],['admin-reviews.html','نظرات','بررسی و تأیید']];
 if(which==='support'){
  box.innerHTML=`<section class="ap-panel"><div class="ap-row"><h2>تیکت‌های پشتیبانی</h2><button class="ap-btn small secondary" id="ap-admin-refresh" type="button">تازه‌سازی</button></div><div id="ap-admin-tickets">${loading()}</div></section>`;
  async function reloadTickets(){const {data,error}=await db().from('afra_support_tickets').select('id,user_id,subject,category,message,status,admin_reply,created_at').order('created_at',{ascending:false}).limit(100);const target=$('#ap-admin-tickets');if(error){target.innerHTML=banner(error.message,'error');return;}target.innerHTML=data?.length?data.map(t=>`<article class="ap-callout" style="margin:12px 0"><h3>${html(t.subject)} · ${html(t.status)}</h3><small class="ap-muted">کاربر ${html(t.user_id)} · ${new Date(t.created_at).toLocaleString('fa-IR')}</small><p>${html(t.message)}</p><form class="ap-stack" data-ticket="${html(t.id)}"><label class="ap-field">پاسخ مدیریت<textarea name="reply" maxlength="4000" placeholder="پاسخ رسمی پشتیبانی">${html(t.admin_reply||'')}</textarea></label><label class="ap-field">وضعیت<select name="status">${[['open','باز'],['in_progress','در حال بررسی'],['closed','بسته']].map(([v,title])=>`<option value="${v}" ${t.status===v?'selected':''}>${title}</option>`).join('')}</select></label><button class="ap-btn small" type="submit">ذخیره پاسخ و وضعیت</button><div class="ap-ticket-result" role="status"></div></form></article>`).join(''):banner('تیکتی ثبت نشده است.');}
  await reloadTickets();$('#ap-admin-refresh').addEventListener('click',reloadTickets);
  box.addEventListener('submit',async event=>{const form=event.target.closest('form[data-ticket]');if(!form)return;event.preventDefault();const btn=form.querySelector('button[type="submit"]');btn.disabled=true;const {error}=await db().from('afra_support_tickets').update({admin_reply:form.elements.reply.value.trim()||null,status:form.elements.status.value,updated_at:new Date().toISOString()}).eq('id',form.dataset.ticket);btn.disabled=false;form.querySelector('.ap-ticket-result').innerHTML=error?banner('ثبت پاسخ ناموفق: '+error.message,'error'):banner('پاسخ و وضعیت ذخیره شد.','success');});
  return;
 }

 const [table,cols]=map[which];const {data,error}=await db().from(table).select(cols).limit(100);box.innerHTML=`<div class="ap-panel" style="margin-bottom:20px">${linkList(links)}</div>${error?banner('امکان خواندن جدول وجود ندارد: '+error.message,'error'):`<section class="ap-panel"><h2>آخرین رکوردها (حداکثر ۱۰۰)</h2>${(data||[]).length?`<div class="ap-table-wrap"><table class="ap-table"><thead><tr>${Object.keys(data[0]).map(k=>`<th>${html(k)}</th>`).join('')}</tr></thead><tbody>${data.map(r=>`<tr>${Object.values(r).map(v=>`<td>${html(typeof v==='object'?JSON.stringify(v):v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:banner('رکوردی ثبت نشده است.')}</section>`}${which==='reviews'?'<div class="ap-panel"><h2>تأیید / رد نظر</h2><form id="ap-review-mod" class="ap-form-grid"><label class="ap-field">شناسه نظر<input id="ap-mod-id" required placeholder="UUID"></label><label class="ap-field">تصمیم<select id="ap-mod-status"><option value="approved">تأیید</option><option value="rejected">رد</option></select></label><button class="ap-btn" type="submit">ثبت تصمیم</button></form><div id="ap-mod-msg"></div></div>':''}${banner('برای عملیات حساس مانند تأیید پرداخت، احراز هویت و استرداد وجه، فقط ابزارهای امن سروری قابل استفاده‌اند. این صفحات اجازه جعل تراکنش ندارند.')}`;if(which==='reviews'&&!error){$('#ap-review-mod').addEventListener('submit',async e=>{e.preventDefault();const {error}=await db().from('afra_reviews').update({moderation_status:$('#ap-mod-status').value,moderated_at:new Date().toISOString()}).eq('id',$('#ap-mod-id').value.trim());$('#ap-mod-msg').innerHTML=error?banner(error.message,'error'):banner('وضعیت نظر به‌روزرسانی شد.','success');});}}
async function adminListingDiscounts(box){
 const {data,error}=await db().from('properties').select('id,title,is_active').order('title').limit(1000);
 if(error){box.innerHTML=banner('فهرست اقامتگاه‌ها دریافت نشد.','error');return;}
 if(!data?.length){box.innerHTML=banner('هنوز اقامتگاهی ثبت نشده است.');return;}
 box.innerHTML=`<section class="ap-panel ap-stack"><h2>تخفیف هر اقامتگاه</h2>
  <label class="ap-field">اقامتگاه<select id="afra-discount-property">${data.map(p=>`<option value="${html(p.id)}">${html(p.title)}${p.is_active?'':' · غیرفعال'}</option>`).join('')}</select></label>
  <form id="afra-discount-form" class="ap-stack" hidden>
   <label class="ap-field">درصد تخفیف<input name="percent" type="number" min="0" max="99" step="0.01" inputmode="decimal" required></label>
   <p class="ap-muted">صفر تخفیف را غیرفعال می‌کند. نرخ جدید برای قیمت‌گذاری درخواست‌های بعدی به کار می‌رود.</p>
   <button class="ap-btn" type="submit">ذخیره درصد تخفیف</button>
  </form><p role="status"></p></section>`;
 const chooser=$('#afra-discount-property',box), form=$('#afra-discount-form',box);
 const message=$('[role="status"]',box), button=$('button',form);
 let sequence=0;
 async function refresh(){
  const request=++sequence;
  form.hidden=true;
  const {data,error}=await db().from('afra_property_specs').select('discount_percent').eq('property_id',chooser.value).maybeSingle();
  if(request!==sequence)return;
  if(error){message.textContent='تخفیف این اقامتگاه دریافت نشد.';return;}
  form.elements.percent.value=data?.discount_percent??0;
  message.textContent='';
  form.hidden=false;
 }
 chooser.addEventListener('change',refresh);
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(button.disabled)return;
  button.disabled=true;chooser.disabled=true;
  try{
   const {error}=await db().from('afra_property_specs').upsert({
    property_id:chooser.value,discount_percent:Number(form.elements.percent.value),updated_at:new Date().toISOString()
   },{onConflict:'property_id',defaultToNull:false});
   if(error)throw error;
   message.textContent='درصد تخفیف ذخیره شد.';
  }catch(_){message.textContent='ذخیرهٔ نرخ تخفیف ممکن نشد.';}
  finally{button.disabled=false;chooser.disabled=false;}
 });
 await refresh();
}

// Dedicated administrator-only bank transfer verification. No browser-side paid updates.
async function adminPaymentsPage(){
 shell('مدیریت پرداخت‌ها','مرحله اول: ثبت دریافت رسید کارت‌به‌کارت؛ مرحله دوم: بررسی تراکنش بانکی و تأیید واریز.',`<div id="ap-payments-admin" class="ap-payments-admin">${loading()}</div>`,'پنل مدیریت');
 const box=$('#ap-payments-admin');
 if(!db()){box.innerHTML=missingDb();return;}
 const me=await user();if(!me){box.innerHTML=loginNeeded();return;}
 const {data:isAdmin,error:adminError}=await db().rpc('is_admin');
 if(adminError||isAdmin!==true){box.innerHTML=banner('دسترسی به تأیید پرداخت فقط برای مدیر مجاز است.','error');return;}
 box.innerHTML=`<div class="ap-payments-links"><a class="ap-btn secondary small" href="admin.html">داشبورد مدیریت</a><a class="ap-btn secondary small" href="admin-bookings.html">سوابق رزروها</a></div>
 <div class="ap-callout ap-payment-notice"><strong>پرداخت کارت‌به‌کارت؛ ۳۰ دقیقه واریز + ۴۰ دقیقه بررسی</strong><p>مسافر از لحظه تأیید درخواست، ۳۰ دقیقه فرصت واریز و ارسال رسید دارد. وقتی تصویر رسید را در کانال رسمی پشتیبانی دریافت کردید، با دکمه «رسید دریافت شد» دریافت آن را ثبت کنید تا فرصت بررسی ۴۰ دقیقه‌ای شروع شود. رسید به‌تنهایی اثبات واریز نیست؛ بعد از تطبیق با تراکنش واقعی بانک، «تأیید نهایی واریز» را بزنید. اگر بررسی بیش از ۴۰ دقیقه طول بکشد، رزرو دارای رسید منقضی نمی‌شود و برای پیگیری مدیر باقی می‌ماند.</p></div>
 <section class="ap-panel ap-payments-board"><div class="ap-payments-titlebar"><div><h2>بررسی پرداخت رزروها</h2><p class="ap-muted">ثبت رسید و تأیید واریز دو اقدام مجزا هستند و فقط برای مدیر سایت نمایش داده می‌شوند.</p></div><button type="button" class="ap-btn secondary" id="ap-payments-refresh">↻ تازه‌سازی</button></div>
 <div id="ap-payments-stats" class="ap-payments-stats" aria-label="آمار پرداخت‌ها"></div>
 <div class="ap-payments-filter"><label class="ap-field">وضعیت نمایش<select id="ap-payments-filter"><option value="review">اقدام لازم</option><option value="receipt">رسیدهای در انتظار بررسی</option><option value="unpaid">در انتظار دریافت رسید</option><option value="paid">پرداخت‌های تأییدشده</option><option value="all">تمام رزروها</option></select></label><label class="ap-field">جست‌وجوی کد رزرو یا اقامتگاه<input id="ap-payments-search" type="search" autocomplete="off" placeholder="مثلاً AFRA-..."></label></div>
 <div id="ap-payments-list" class="ap-payments-list" aria-live="polite">${loading()}</div></section>
 <div id="ap-payments-feedback" role="status" aria-live="polite"></div>
 <dialog id="ap-receipt-confirm" class="ap-payments-dialog" aria-labelledby="ap-receipt-dialog-title"><form id="ap-receipt-form" class="ap-stack"><div class="ap-payments-dialog-head"><h2 id="ap-receipt-dialog-title">ثبت دریافت رسید</h2><button type="button" class="ap-payments-close" id="ap-receipt-cancel-top" aria-label="بستن پنجره">×</button></div><div id="ap-receipt-selected" class="ap-payment-summary"></div><div class="ap-callout ap-payment-warning">این مرحله فقط دریافت تصویر رسید را ثبت می‌کند و <strong>پرداخت را تأیید نمی‌کند</strong>. مهلت بررسی مدیر از همین لحظه ۴۰ دقیقه خواهد بود؛ حتی پس از پایان این مهلت، رزرو دارای رسید برای تصمیم مدیر باقی می‌ماند.</div><label class="ap-payment-check"><input id="ap-receipt-checked" type="checkbox" required> <span>تصویر رسید مربوط به همین کد رزرو را واقعاً از طریق پشتیبانی دریافت و بررسی اولیه کرده‌ام.</span></label><label class="ap-field">برای ثبت دریافت، کد کامل رزرو را وارد کنید<input id="ap-receipt-code" type="text" autocomplete="off" spellcheck="false" dir="ltr" required placeholder="AFRA-..."></label><div id="ap-receipt-dialog-error" role="alert"></div><div class="ap-payments-dialog-actions"><button type="button" class="ap-btn secondary" id="ap-receipt-cancel">انصراف</button><button type="submit" class="ap-btn" id="ap-receipt-submit" disabled>ثبت دریافت رسید و آغاز بررسی ۴۰ دقیقه‌ای</button></div></form></dialog>
 <dialog id="ap-payments-confirm" class="ap-payments-dialog" aria-labelledby="ap-payments-dialog-title"><form id="ap-payments-form" class="ap-stack"><div class="ap-payments-dialog-head"><h2 id="ap-payments-dialog-title">تأیید دریافت وجه</h2><button type="button" class="ap-payments-close" id="ap-payments-cancel-top" aria-label="بستن پنجره">×</button></div><div id="ap-payments-selected" class="ap-payment-summary"></div><div class="ap-callout ap-payment-warning">این عملیات وضعیت پرداخت را در دیتابیس به <code>paid</code> تغییر می‌دهد. تنها بعد از مشاهده تراکنش قطعی در حساب بانکی انجام شود.</div><label class="ap-payment-check"><input id="ap-payments-checked" type="checkbox" required> <span>ورود وجه، کد رزرو و مبلغ را با گردش واقعی حساب بانکی تطبیق داده‌ام.</span></label><label class="ap-field">برای تأیید، کد کامل رزرو را وارد کنید<input id="ap-payments-code" type="text" autocomplete="off" spellcheck="false" dir="ltr" required placeholder="AFRA-..."></label><div id="ap-payments-dialog-error" role="alert"></div><div class="ap-payments-dialog-actions"><button type="button" class="ap-btn secondary" id="ap-payments-cancel">انصراف</button><button type="submit" class="ap-btn" id="ap-payments-submit" disabled>تأیید نهایی واریز</button></div></form></dialog>`;
 const $box=s=>$(s,box);
 const stats=$box('#ap-payments-stats'),list=$box('#ap-payments-list'),feedback=$box('#ap-payments-feedback');
 const selector=$box('#ap-payments-filter'),search=$box('#ap-payments-search');
 const dialog=$box('#ap-payments-confirm'),form=$box('#ap-payments-form'),check=$box('#ap-payments-checked'),typed=$box('#ap-payments-code'),submit=$box('#ap-payments-submit');
 const receiptDialog=$box('#ap-receipt-confirm'),receiptForm=$box('#ap-receipt-form'),receiptCheck=$box('#ap-receipt-checked'),receiptCode=$box('#ap-receipt-code'),receiptSubmit=$box('#ap-receipt-submit');
 let records=[],selected=null,sending=false,selectedReceipt=null,receiptSending=false,requestSeq=0;
 const resName={pending:'در انتظار بررسی',confirmed:'تأییدشده',rejected:'ردشده',cancelled:'لغوشده',expired:'منقضی‌شده'};
 const payName={unpaid:'پرداخت‌نشده',receipt_submitted:'رسید ثبت‌شده',paid:'واریز تأیید شد',failed:'ناموفق'};
 const readableTime=x=>{if(!x)return '—';const d=new Date(x);return Number.isNaN(d.getTime())?'—':d.toLocaleString('fa-IR');};
 const hasPrice=r=>Number.isFinite(Number(r.payment_amount))&&Number(r.payment_amount)>0;
 const timePending=r=>!!r.payment_deadline_at&&new Date(r.payment_deadline_at).getTime()>Date.now();
 const canRecordReceipt=r=>r.status==='confirmed'&&r.payment_status==='unpaid'&&hasPrice(r)&&timePending(r);
 const canConfirmPayment=r=>r.status==='confirmed'&&r.payment_status==='receipt_submitted'&&hasPrice(r);
 const eligible=r=>canRecordReceipt(r)||canConfirmPayment(r);
 const price=r=>Number(r.payment_amount)>0?money(r.payment_amount):'مبلغ ثبت نشده';
 const badge=r=>r.payment_status==='paid'?'ap-payment-paid':eligible(r)?'ap-payment-waiting':'ap-payment-disabled';
 function render(){
  const counts={receipt:records.filter(canConfirmPayment).length,unpaid:records.filter(canRecordReceipt).length,paid:records.filter(r=>r.payment_status==='paid').length,total:records.length};
  stats.innerHTML=`<div class="ap-stat"><strong>${fmt(counts.unpaid)}</strong><small>منتظر ثبت رسید</small></div><div class="ap-stat"><strong>${fmt(counts.receipt)}</strong><small>رسیدهای نیازمند بررسی</small></div><div class="ap-stat"><strong>${fmt(counts.paid)}</strong><small>پرداخت‌های تأییدشده</small></div><div class="ap-stat"><strong>${fmt(counts.total)}</strong><small>رزروهای خوانده‌شده</small></div>`;
  const term=search.value.trim().toLowerCase();const filtered=records.filter(r=>(selector.value==='all'||(selector.value==='paid'?r.payment_status==='paid':selector.value==='receipt'?canConfirmPayment(r):selector.value==='unpaid'?canRecordReceipt(r):eligible(r)))&&(!term||[r.reservation_code,r.property_title,r.guest_name].some(x=>String(x||'').toLowerCase().includes(term))));
  list.innerHTML=filtered.length?filtered.map(r=>{
   const deadline=r.payment_deadline_at?new Date(r.payment_deadline_at).getTime():NaN;
   const reviewDue=r.receipt_review_deadline_at?new Date(r.receipt_review_deadline_at).getTime():NaN;
   const afterDepositDeadline=r.status==='confirmed'&&r.payment_status==='unpaid'&&Number.isFinite(deadline)&&deadline<=Date.now();
   const reviewOverdue=canConfirmPayment(r)&&Number.isFinite(reviewDue)&&reviewDue<=Date.now();
   const receiptAction=canRecordReceipt(r),finalAction=canConfirmPayment(r);
   return `<article class="ap-payment-item" data-payment-id="${html(r.id)}"><div class="ap-payment-item-head"><div><div class="ap-payment-code" dir="ltr">${html(r.reservation_code||r.id)}</div><h3>${html(r.property_title||'اقامتگاه ثبت‌شده')}</h3></div><span class="ap-payment-status ${badge(r)}">${html(payName[r.payment_status]||r.payment_status||'نامشخص')}</span></div>
    <div class="ap-payment-item-grid"><div><small>مبلغ قابل پرداخت</small><strong class="ap-payment-amount">${price(r)}</strong></div><div><small>وضعیت رزرو</small><strong>${html(resName[r.status]||r.status||'—')}</strong></div><div><small>نام مسافر</small><strong>${html(r.guest_name||'—')}</strong></div><div><small>تاریخ ورود تا خروج</small><strong>${html(jDate(r.check_in))} تا ${html(jDate(r.check_out))}</strong></div><div><small>مهلت واریز (۳۰ دقیقه)</small><strong>${html(readableTime(r.payment_deadline_at))}</strong></div><div><small>ثبت دریافت رسید</small><strong>${html(readableTime(r.receipt_submitted_at))}</strong></div><div><small>مهلت بررسی رسید (۴۰ دقیقه)</small><strong class="${reviewOverdue?'ap-payment-urgent':''}">${html(readableTime(r.receipt_review_deadline_at))}</strong></div><div><small>تأیید واریز در سیستم</small><strong>${html(readableTime(r.payment_paid_at))}</strong></div></div>
    ${afterDepositDeadline?'<p class="ap-payment-warning-inline">مهلت ۳۰ دقیقه‌ای ثبت دریافت رسید تمام شده است؛ این رزرو دیگر از مسیر عادی قابل ثبت رسید نیست.</p>':''}
    ${reviewOverdue?'<p class="ap-payment-warning-inline ap-payment-urgent-notice" role="status">⚠️ مهلت ۴۰ دقیقه‌ای بررسی رسید گذشته است. این رزرو خودکار منقضی نمی‌شود؛ لطفاً در اولویت بررسی بانک قرار دهید.</p>':''}
    <div class="ap-payment-item-actions">${receiptAction?`<button type="button" class="ap-btn ap-payment-receipt" data-receipt-payment="${html(r.id)}">📩 رسید دریافت شد</button>`:''}${finalAction?`<button type="button" class="ap-btn ap-payment-review" data-verify-payment="${html(r.id)}">✓ بررسی و تأیید نهایی واریز</button>`:''}${!receiptAction&&!finalAction?`<span class="ap-muted">${r.payment_status==='paid'?'پرداخت قبلاً تأیید شده است.':r.payment_status==='receipt_submitted'?'رسید در صف بررسی قرار دارد.':'این رزرو اکنون قابل اقدام پرداخت نیست.'}</span>`:''}</div></article>`;
  }).join(''):`<div class="ap-empty">${selector.value==='review'?'در حال حاضر رزروی با اقدام قابل انجام وجود ندارد.':'موردی مطابق فیلتر و جست‌وجو پیدا نشد.'}</div>`;
 }
 async function reload(){const seq=++requestSeq;const btn=$box('#ap-payments-refresh');btn.disabled=true;list.innerHTML=loading();feedback.innerHTML='';
  try{
   const {data,error}=await db().from('reservations').select('id,reservation_code,property_id,guest_name,check_in,check_out,status,payment_status,payment_amount,payment_deadline_at,receipt_submitted_at,receipt_review_deadline_at,payment_paid_at,payment_method,created_at').order('created_at',{ascending:false}).limit(150);
   if(error)throw error;
   const rows=data||[],ids=[...new Set(rows.map(r=>r.property_id).filter(Boolean))],titles={};
   if(ids.length){const p=await db().from('properties').select('id,title').in('id',ids);if(!p.error)(p.data||[]).forEach(x=>titles[x.id]=x.title);}
   if(seq!==requestSeq)return;
   records=rows.map(r=>({...r,property_title:titles[r.property_id]||'اقامتگاه'}));render();
  }catch(e){list.innerHTML=banner('دریافت رزروها موفق نبود: '+(e?.message||'خطای ارتباط'),'error');}
  finally{if(seq===requestSeq)btn.disabled=false;}
 }
 function closeReceiptDialog(){if(receiptSending)return;if(receiptDialog.open)receiptDialog.close();selectedReceipt=null;}
 function validReceipt(){const valid=!!selectedReceipt&&receiptCheck.checked&&receiptCode.value.trim().toUpperCase()===String(selectedReceipt.reservation_code||'').toUpperCase()&&!receiptSending;receiptSubmit.disabled=!valid;return valid;}
 $box('#ap-receipt-cancel').addEventListener('click',closeReceiptDialog);$box('#ap-receipt-cancel-top').addEventListener('click',closeReceiptDialog);
 receiptDialog.addEventListener('cancel',e=>{if(receiptSending)e.preventDefault();else selectedReceipt=null;});
 receiptCheck.addEventListener('change',validReceipt);receiptCode.addEventListener('input',validReceipt);
 list.addEventListener('click',e=>{const btn=e.target.closest('[data-receipt-payment]');if(!btn)return;
  const row=records.find(x=>x.id===btn.dataset.receiptPayment);if(!row||!canRecordReceipt(row))return;
  selectedReceipt=row;receiptCheck.checked=false;receiptCode.value='';$box('#ap-receipt-dialog-error').innerHTML='';
  $box('#ap-receipt-selected').innerHTML=`<div>رزرو <b dir="ltr">${html(row.reservation_code)}</b></div><div>اقامتگاه: <strong>${html(row.property_title)}</strong></div><div>مبلغ اعلام‌شده: <strong>${price(row)}</strong></div><div>مهلت دریافت رسید: <strong>${html(readableTime(row.payment_deadline_at))}</strong></div>`;
  validReceipt();receiptDialog.showModal();receiptCheck.focus();
 });
 receiptForm.addEventListener('submit',async e=>{e.preventDefault();if(!validReceipt())return;
  receiptSending=true;receiptSubmit.disabled=true;$box('#ap-receipt-dialog-error').innerHTML='';
  try{
   const {data:latest,error:lookupError}=await db().from('reservations').select('id,reservation_code,status,payment_status,payment_amount,payment_deadline_at').eq('id',selectedReceipt.id).maybeSingle();
   if(lookupError||!latest||!canRecordReceipt(latest)||latest.reservation_code!==selectedReceipt.reservation_code)throw new Error('مهلت ثبت رسید تمام شده یا وضعیت رزرو تغییر کرده است. تازه‌سازی کنید.');
   const {data:ok,error}=await db().rpc('admin_mark_card_transfer_receipt_received',{p_reservation_id:selectedReceipt.id});
   if(error)throw error;if(ok!==true)throw new Error('ثبت دریافت رسید از سوی سرور پذیرفته نشد؛ ممکن است مهلت واریز پایان یافته باشد.');
   receiptDialog.close();selectedReceipt=null;
   await reload();feedback.innerHTML=banner('دریافت رسید ثبت شد و مهلت بررسی ۴۰ دقیقه‌ای شروع شد. این مرحله تأیید پرداخت نیست؛ تراکنش را در بانک بررسی کنید.','success');
  }catch(err){$box('#ap-receipt-dialog-error').innerHTML=banner('ثبت رسید ناموفق بود: '+(err?.message||'خطای سرور'),'error');}
  finally{receiptSending=false;validReceipt();}
 });
 function closeDialog(){if(sending)return;if(dialog.open)dialog.close();selected=null;}
 function validConfirm(){const valid=!!selected&&check.checked&&typed.value.trim().toUpperCase()===String(selected.reservation_code||'').toUpperCase()&&!sending;submit.disabled=!valid;return valid;}
 $box('#ap-payments-cancel').addEventListener('click',closeDialog);$box('#ap-payments-cancel-top').addEventListener('click',closeDialog);
 dialog.addEventListener('cancel',e=>{if(sending)e.preventDefault();else selected=null;});
 check.addEventListener('change',validConfirm);typed.addEventListener('input',validConfirm);
 list.addEventListener('click',e=>{const btn=e.target.closest('[data-verify-payment]');if(!btn)return;
  const row=records.find(x=>x.id===btn.dataset.verifyPayment);if(!row||!canConfirmPayment(row))return;
  selected=row;check.checked=false;typed.value='';$box('#ap-payments-dialog-error').innerHTML='';
  $box('#ap-payments-selected').innerHTML=`<div>رزرو <b dir="ltr">${html(row.reservation_code)}</b></div><div>اقامتگاه: <strong>${html(row.property_title)}</strong></div><div>مبلغ برای تطبیق با بانک: <strong>${price(row)}</strong></div><div>وضعیت کنونی: <strong>${html(payName[row.payment_status]||'—')}</strong></div>`;
  validConfirm();dialog.showModal();check.focus();
 });
 form.addEventListener('submit',async e=>{e.preventDefault();if(!validConfirm())return;
  sending=true;submit.disabled=true;$box('#ap-payments-dialog-error').innerHTML='';
  try{
   const {data:latest,error:lookupError}=await db().from('reservations').select('id,reservation_code,status,payment_status,payment_amount').eq('id',selected.id).maybeSingle();
   if(lookupError||!latest||!canConfirmPayment(latest)||latest.reservation_code!==selected.reservation_code){throw new Error('وضعیت رزرو تغییر کرده است. صفحه را تازه‌سازی و دوباره بررسی کنید.');}
   const {data:ok,error}=await db().rpc('admin_mark_reservation_paid',{p_reservation_id:selected.id});
   if(error)throw error;if(ok!==true)throw new Error('سرور تأیید پرداخت را نپذیرفت؛ ممکن است وضعیت رزرو تغییر کرده باشد.');
   dialog.close();selected=null;feedback.innerHTML=banner('تأیید واریز در سامانه ثبت شد.','success');
   await reload();feedback.innerHTML=banner('واریز تأیید و در سامانه ثبت شد.','success');
  }catch(err){$box('#ap-payments-dialog-error').innerHTML=banner('تأیید ناموفق بود: '+(err?.message||'خطای سرور'),'error');}
  finally{sending=false;validConfirm();}
 });
 selector.addEventListener('change',render);search.addEventListener('input',render);$box('#ap-payments-refresh').addEventListener('click',reload);
 // Keep receipt and deposit deadline warnings current while the administration panel remains open.
 const deadlineRefresh=setInterval(()=>{if(!document.hidden&&records.length)render();},30000);
 window.addEventListener('pagehide',()=>clearInterval(deadlineRefresh),{once:true});
 await reload();
}

async function messagesPage(){
 shell('گفت‌وگوی مسافر و میزبان','گفت‌وگوها به رزرو واقعی متصل‌اند و فقط مسافر و میزبان همان رزرو به پیام‌ها دسترسی دارند.',`<div id="ap-msg" class="ap-stack">${loading()}</div>`,'پیام‌ها');
 const me=await user(),el=$('#ap-msg');if(!me){el.innerHTML=loginNeeded();return;}
 let activeId=q('thread'),requestedReservation=q('reservation_id');
 if(requestedReservation){
  if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(requestedReservation)){el.innerHTML=banner('شناسه رزرو نامعتبر است.','error');return;}
  const existing=await db().from('afra_conversations').select('id').eq('reservation_id',requestedReservation).maybeSingle();
  if(!existing.error&&existing.data)activeId=existing.data.id;
  else{
   const r=await db().from('reservations').select('id,property_id,status,guest_user_id').eq('id',requestedReservation).maybeSingle();
   if(r.error||!r.data){el.innerHTML=banner('این رزرو برای حساب شما در دسترس نیست. برای رزروهای قدیمی از صفحه پیگیری رزرو استفاده کنید.','error');return;}
   if(r.data.guest_user_id!==me.id || !['pending','confirmed'].includes(r.data.status)){el.innerHTML=banner('ایجاد گفت‌وگوی جدید فقط برای مسافر صاحب درخواست فعال امکان‌پذیر است.','error');return;}
   const p=await db().from('properties').select('id,owner_id').eq('id',r.data.property_id).maybeSingle();
   if(p.error||!p.data?.owner_id||p.data.owner_id===me.id){el.innerHTML=banner('میزبان معتبری برای این اقامتگاه تعیین نشده است.','error');return;}
   const created=await db().from('afra_conversations').insert({reservation_id:r.data.id,property_id:r.data.property_id,guest_user_id:me.id,owner_user_id:p.data.owner_id}).select('id').single();
   if(created.error){const retry=await db().from('afra_conversations').select('id').eq('reservation_id',requestedReservation).maybeSingle();if(retry.error||!retry.data){el.innerHTML=banner('شروع گفت‌وگو ناموفق بود: '+created.error.message,'error');return;}activeId=retry.data.id;}
   else activeId=created.data.id;
  }
 }
 const {data:threads,error}=await db().from('afra_conversations').select('id,property_id,reservation_id,guest_user_id,owner_user_id,created_at').order('created_at',{ascending:false}).limit(100);
 if(error){el.innerHTML=banner('دریافت گفت‌وگوها ممکن نشد: '+error.message,'error');return;}
 const rows=threads||[];if(!rows.length){el.innerHTML=banner('هنوز گفت‌وگویی در حساب شما موجود نیست. ابتدا یک رزرو با همین حساب ثبت کنید.')+'<p><a href="account-bookings.html" class="ap-btn">رزروهای حساب من</a></p>';return;}
 if(!rows.some(x=>x.id===activeId))activeId=rows[0].id;
 const {data:places}=await db().from('properties').select('id,title').in('id',[...new Set(rows.map(x=>x.property_id))]);
 const titles=new Map((places||[]).map(x=>[x.id,x.title]));
 const threadLinks=rows.map(t=>`<button class="ap-btn ${t.id===activeId?'':'secondary'}" type="button" data-conv="${html(t.id)}" aria-pressed="${String(t.id===activeId)}">${html(titles.get(t.property_id)||'اقامتگاه')} · ${t.guest_user_id===me.id?'گفت‌وگو با میزبان':'گفت‌وگو با مسافر'}</button>`).join('');
 el.innerHTML=`<div class="ap-grid two" style="align-items:start"><section class="ap-panel"><h2>گفت‌وگوهای من</h2><div class="ap-stack" id="ap-threads">${threadLinks}</div><p class="ap-muted">پیام‌ها فقط برای طرفین همین رزرو نمایش داده می‌شوند.</p></section>
 <section class="ap-panel"><h2>پیام‌های گفت‌وگو</h2><div id="ap-message-list" class="ap-stack" aria-live="polite">${loading()}</div><form id="ap-send" class="ap-stack" style="margin-top:14px"><label class="ap-field">متن پیام<textarea id="ap-send-body" required minlength="1" maxlength="3000"></textarea></label><div class="ap-inline-actions"><button class="ap-btn" type="submit">ارسال پیام</button><button class="ap-btn secondary" type="button" id="ap-refresh">به‌روزرسانی پیام‌ها</button></div><div id="ap-send-status" role="status"></div></form></section></div>`;
 const messageList = $('#ap-message-list');
 const field = $('#ap-send-body');
 const feedback = $('#ap-send-status');
 const drafts = new Map();
 let requestSequence = 0;
 let messagesRequest = null;
 let sending = false;

 async function loadMessages() {
  const thread = activeId;
  if (messagesRequest?.thread === thread) return;
  const request = {thread, sequence: ++requestSequence};
  messagesRequest = request;
  try {
   const {data,error} = await db().from('afra_messages').select('id,sender_user_id,body,created_at')
    .eq('conversation_id',thread).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(200);
   if (request.sequence !== requestSequence || thread !== activeId) return;
   if (error) throw error;
   const rows = (data || []).slice().reverse();
   const markup = rows.length ? rows.map(m=>`<article class="ap-chat-bubble ${m.sender_user_id===me.id?'mine':''}"><p>${html(m.body)}</p><small>${html(new Date(m.created_at).toLocaleString('fa-IR'))}</small></article>`).join('') : banner('پیامی ثبت نشده است.');
   if (messageList.innerHTML !== markup) messageList.innerHTML = markup;
  } catch (_) {
   if (request.sequence === requestSequence && thread === activeId) {
    messageList.innerHTML = banner('خواندن پیام‌ها ممکن نشد. دوباره تلاش کنید.','error');
   }
  } finally {
   if (messagesRequest === request) messagesRequest = null;
  }
 }

 $('#ap-threads').addEventListener('click', event => {
  const item = event.target.closest('[data-conv]');
  if (!item || item.dataset.conv === activeId) return;
  drafts.set(activeId, field.value);
  activeId = item.dataset.conv;
  field.value = drafts.get(activeId) || '';
  feedback.textContent = '';
  messageList.innerHTML = loading();
  $$('[data-conv]',$('#ap-threads')).forEach(link => {
   const selected = link.dataset.conv === activeId;
   link.classList.toggle('secondary', !selected);
   link.setAttribute('aria-pressed', String(selected));
  });
  loadMessages();
 });
 $('#ap-refresh').addEventListener('click', loadMessages);
 const autoRefresh = setInterval(() => {
  if (!document.hidden) loadMessages();
 }, 12000);
 window.addEventListener('pagehide', () => clearInterval(autoRefresh), {once:true});

 $('#ap-send').addEventListener('submit', async event => {
  event.preventDefault();
  if (sending) return;
  const thread = activeId;
  const draft = field.value;
  const body = draft.trim();
  if (!body || body.length > 3000) {
   feedback.innerHTML = banner('متن پیام معتبر نیست.','error');
   return;
  }
  const button = event.target.querySelector('button[type="submit"]');
  sending = true;
  button.disabled = true;
  try {
   const {error} = await db().from('afra_messages').insert({conversation_id:thread,sender_user_id:me.id,body});
   if (error) throw error;
   if (thread === activeId) {
    if (field.value === draft) field.value = '';
    feedback.innerHTML = banner('پیام ثبت شد.','success');
    messagesRequest = null;
    loadMessages();
   } else if (drafts.get(thread) === draft) {
    drafts.delete(thread);
   }
  } catch (_) {
   if (thread === activeId) feedback.innerHTML = banner('ارسال پیام انجام نشد. دوباره تلاش کنید.','error');
   else toast('ارسال پیام در گفت‌وگوی قبلی انجام نشد.', true);
  } finally {
   sending = false;
   button.disabled = false;
  }
 });
 await loadMessages();
}
async function mySearchesPage(){shell('جست‌وجوهای ذخیره‌شده','فیلترهای مورد علاقه خود را دوباره باز کن.',`<div id="ap-searches">${loading()}</div>`,'حساب مسافر');const me=await user(),el=$('#ap-searches');if(!me){el.innerHTML=loginNeeded();return;}const {data,error}=await db().from('afra_search_history').select('id,query_params,created_at').eq('user_id',me.id).order('created_at',{ascending:false}).limit(50);el.innerHTML=error?banner('لیست جست‌وجوها پس از اجرای SQL توسعه فعال می‌شود.','error'):(data?.length?data.map(item=>{const qp=new URLSearchParams(item.query_params||{}).toString();return `<div class="ap-panel ap-row"><div><strong>${new Date(item.created_at).toLocaleString('fa-IR')}</strong><p class="ap-muted">${html(Object.values(item.query_params||{}).join(' • ')||'بدون فیلتر')}</p></div><a class="ap-btn" href="search.html?${html(qp)}">تکرار جست‌وجو</a></div>`;}).join(''):banner('جست‌وجوی ذخیره‌شده‌ای وجود ندارد.'));}
async function myReviewsPage(){
 shell('ثبت نظر پس از اقامت','ثبت نظر فقط پس از اقامت پرداخت‌شده و پایان‌یافته با همان حساب مجاز است.',`<div id="ap-myreviews">${loading()}</div>`,'نظرات مسافر');
 const me=await user(),el=$('#ap-myreviews');if(!me){el.innerHTML=loginNeeded();return;}
 const [r,e]=await Promise.all([
  db().from('reservations').select('id,reservation_code,property_id,check_out').eq('guest_user_id',me.id).eq('status','confirmed').eq('payment_status','paid').lte('check_out',newDate()).order('check_out',{ascending:false}),
  db().from('afra_reviews').select('id,reservation_id,score,body,moderation_status,created_at').eq('guest_user_id',me.id).order('created_at',{ascending:false})
 ]);
 if(r.error||e.error){el.innerHTML=banner('خواندن سوابق نظر یا رزرو انجام نشد: '+(r.error?.message||e.error?.message),'error');return;}
 const reviews=e.data||[];const used=new Set(reviews.map(x=>x.reservation_id));const eligible=(r.data||[]).filter(x=>!used.has(x.id));
 el.innerHTML=eligible.length?`<section class="ap-panel"><h2>نظر جدید</h2><form id="ap-review-form" class="ap-stack">
 <label class="ap-field">اقامت انجام‌شده<select id="ap-r-booking">${eligible.map(x=>`<option value="${html(x.id)}">${html(x.reservation_code||x.id)} · خروج ${html(jDate(x.check_out))}</option>`).join('')}</select></label>
 <div class="ap-form-grid">${[['score','امتیاز کلی'],['cleanliness','تمیزی'],['amenities_score','امکانات'],['location_score','موقعیت'],['host_score','برخورد میزبان'],['value_score','ارزش نسبت به قیمت']].map(([id,label])=>`<label class="ap-field">${label}<select id="ap-r-${id}" ${id==='score'?'required':''}><option value="">${id==='score'?'انتخاب امتیاز':'اختیاری'}</option>${[1,2,3,4,5].map(i=>`<option value="${i}">${fmt(i)} ستاره</option>`).join('')}</select></label>`).join('')}</div>
 <label class="ap-field">توضیح تجربه اقامت<textarea id="ap-r-body" required minlength="10" maxlength="3000"></textarea></label>
 <button class="ap-btn" type="submit">ارسال نظر برای بررسی مدیر</button><div id="ap-r-message" role="status"></div></form></section>`:banner('در حال حاضر اقامت پرداخت‌شده و پایان‌یافته‌ای برای ثبت نظر جدید ندارید.');
 if(reviews.length)el.innerHTML+=section('نظرهای ثبت‌شده',`<div class="ap-stack">${reviews.map(x=>`<article class="ap-callout"><strong>امتیاز ${fmt(x.score)} از ۵ · ${html(x.moderation_status)}</strong><p>${html(x.body)}</p><small>${new Date(x.created_at).toLocaleDateString('fa-IR')}</small></article>`).join('')}</div>`);
 if(!eligible.length)return;
 $('#ap-review-form').addEventListener('submit',async ev=>{
  ev.preventDefault();const booking=eligible.find(x=>x.id===$('#ap-r-booking').value);if(!booking)return;
  const payload={reservation_id:booking.id,property_id:booking.property_id,guest_user_id:me.id,body:$('#ap-r-body').value.trim(),score:Number($('#ap-r-score').value)};
  for(const key of ['cleanliness','amenities_score','location_score','host_score','value_score'])payload[key]=$('#ap-r-'+key).value?Number($('#ap-r-'+key).value):null;
  if(payload.body.length<10||payload.score<1||payload.score>5){$('#ap-r-message').innerHTML=banner('امتیاز کلی و متن نظر را بررسی کنید.','error');return;}
  const btn=ev.target.querySelector('button[type="submit"]');btn.disabled=true;
  const {error}=await db().from('afra_reviews').insert(payload);btn.disabled=false;
  $('#ap-r-message').innerHTML=error?banner('ثبت نظر انجام نشد: '+error.message,'error'):banner('نظر برای بررسی مدیر ثبت شد.','success');if(!error)setTimeout(myReviewsPage,900);
 });
}
async function hostReviewsPage(){
 shell('نظرات اقامتگاه‌های من','نظرات ثبت‌شده برای اقامتگاه‌های شما و امکان پاسخ‌گویی به نظرهای منتشرشده.',`<div id="ap-host-reviews">${loading()}</div>`,'بازخورد میزبان');
 const me=await user(),el=$('#ap-host-reviews');if(!me){el.innerHTML=loginNeeded();return;}
 const {data:p,error}=await db().from('properties').select('id,title').eq('owner_id',me.id);
 if(error){el.innerHTML=banner(error.message,'error');return;}
 const ids=(p||[]).map(x=>x.id);if(!ids.length){el.innerHTML=banner('اقامتگاهی متعلق به این حساب پیدا نشد.');return;}
 const {data:reviews,error:err}=await db().from('afra_reviews').select('id,property_id,body,score,moderation_status,created_at').in('property_id',ids).order('created_at',{ascending:false});
 if(err){el.innerHTML=banner('خواندن نظرات ممکن نشد: '+err.message,'error');return;}
 if(!reviews?.length){el.innerHTML=banner('نظری برای اقامتگاه‌های شما ثبت نشده است.');return;}
 const replies=await db().from('afra_review_replies').select('review_id,body').in('review_id',reviews.map(r=>r.id));
 const replyMap=new Map((replies.data||[]).map(r=>[r.review_id,r.body]));
 el.innerHTML=reviews.map(r=>`<article class="ap-panel"><p><span class="ap-rating">${'★'.repeat(Math.max(1,Math.min(5,r.score)))}</span> · <span class="ap-pill">${html(r.moderation_status)}</span></p><p>${html(r.body)}</p>
 ${replyMap.has(r.id)?`<div class="ap-callout"><strong>پاسخ شما</strong><p>${html(replyMap.get(r.id))}</p></div>`:''}
 ${r.moderation_status==='approved'?`<div class="ap-stack"><label class="ap-field">پاسخ میزبان<textarea data-reply-input="${html(r.id)}" maxlength="2000" minlength="2">${html(replyMap.get(r.id)||'')}</textarea></label><button class="ap-btn small" data-reply="${html(r.id)}" type="button">${replyMap.has(r.id)?'ویرایش پاسخ':'ثبت پاسخ'}</button></div>`:'<p class="ap-muted">پس از تأیید نظر توسط مدیر، امکان پاسخ عمومی فعال می‌شود.</p>'}</article>`).join('');
 el.addEventListener('click',async event=>{
  const btn=event.target.closest('[data-reply]');if(!btn)return;
  const id=btn.dataset.reply,body=el.querySelector('[data-reply-input="'+id+'"]')?.value.trim()||'';
  if(body.length<2||body.length>2000){toast('پاسخ باید بین ۲ تا ۲۰۰۰ نویسه باشد.',true);return;}
  btn.disabled=true;
  const r=replyMap.has(id)?await db().from('afra_review_replies').update({body,updated_at:new Date().toISOString()}).eq('review_id',id):await db().from('afra_review_replies').insert({review_id:id,owner_user_id:me.id,body});
  btn.disabled=false;
  if(r.error)toast('ثبت پاسخ ناموفق: '+r.error.message,true);else{toast('پاسخ ذخیره شد');hostReviewsPage();}
 });
}
async function attachPropertyAddon(){if(currentFile!=='property.html')return;const id=q('id');if(!id||!db())return;const main=$('main.container')||$('main');if(!main)return;const sectionEl=document.createElement('section');sectionEl.className='ap-addon';sectionEl.innerHTML=`<div class="ap-panel"><h2>اطلاعات تکمیلی اقامتگاه</h2><div id="ap-property-addon" class="ap-stack">${loading()}</div></div>`;main.after(sectionEl);
 const [{data:s,error},{data:ratings,error:reviewsError}]=await Promise.all([db().from('afra_property_specs').select('*').eq('property_id',id).maybeSingle(),db().from('afra_reviews').select('score,body,created_at').eq('property_id',id).eq('moderation_status','approved').order('created_at',{ascending:false}).limit(5)]);
 const el=$('#ap-property-addon');
 const data=s||{};const details=[['استان',data.province],['شهر',data.city],['منطقه',data.area],['آدرس تقریبی',data.approximate_address],['تعداد اتاق',data.bedrooms],['تعداد تخت',data.beds],['سرویس بهداشتی',data.toilets],['حمام',data.bathrooms],['متراژ ساختمان',data.building_area?fmt(data.building_area)+' مترمربع':''],['متراژ زمین',data.land_area?fmt(data.land_area)+' مترمربع':''],['ساعت ورود',data.checkin_time],['ساعت خروج',data.checkout_time]];
 const approved=ratings||[];
 const reviews = reviewsError ? '<p class="ap-muted">نظرها در دسترس نیستند.</p>'
  : approved.length ? `<h3>تازه‌ترین نظرهای تأییدشده</h3>${approved.map(review => {
   const score = Number(review.score);
   return `<article class="ap-panel"><span class="ap-rating">${Number.isFinite(score)&&score>=1&&score<=5 ? fmt(score)+' از ۵' : 'بدون امتیاز'}</span><p>${html(review.body)}</p></article>`;
  }).join('')}` : '<p class="ap-muted">نظر تأییدشده‌ای وجود ندارد.</p>';
 const features = EXTRAS.filter(([key]) => data[key] === true && !['instant_booking','discounted','high_rating'].includes(key)).map(([,label])=>label);
 const amenities = [...new Set([...(Array.isArray(data.amenities)?data.amenities:[]),...features])];
 el.innerHTML=`<div class="ap-grid four">${details.filter(([_,v])=>v!==null&&v!==undefined&&v!=='').map(([t,v])=>`<div class="ap-stat"><small>${html(t)}</small><strong style="font-size:15px">${html(v)}</strong></div>`).join('')||(error ? '<p>اطلاعات تکمیلی دریافت نشد.</p>' : '<p>اطلاعات تکمیلی ثبت نشده است.</p>')}</div>${data.video_url&&/^https:\/\//i.test(data.video_url)?`<h3>ویدئوی اقامتگاه</h3><video controls preload="metadata" style="width:100%;max-height:420px;border-radius:14px" src="${html(data.video_url)}"></video>`:''}${amenities.length?`<h3>امکانات ثبت‌شده</h3><div class="ap-pills">${amenities.map(a=>`<span class="ap-pill">${html(a)}</span>`).join('')}</div>`:''}${data.house_rules?`<h3>قوانین اختصاصی</h3><p>${html(data.house_rules)}</p>`:''}${reviews}<div class="ap-addon-actions"><a class="ap-btn" href="booking.html?id=${encodeURIComponent(id)}">درخواست رزرو با حساب مسافر</a><button type="button" class="ap-btn secondary" id="ap-share-property">اشتراک‌گذاری</button><a class="ap-btn secondary" href="compare.html">مقایسه اقامتگاه‌ها</a><a class="ap-btn secondary" href="support.html">گزارش مشکل</a></div>`;
 $('#ap-share-property').addEventListener('click',async()=>{try{if(navigator.share)await navigator.share({title:document.title,url:location.href});else{await navigator.clipboard.writeText(location.href);toast('لینک کپی شد')}}catch(_){}});}
function addLegacyLinks(){
 if(currentFile==='index.html'){
  void window.AfraSiteContent?.show('home-intro',null);
  const footer=$('.search-dropdown-footer');if(footer&&!$('#ap-adv-search-link')){const link=document.createElement('a');link.id='ap-adv-search-link';link.href='search.html';link.className='ap-btn secondary';link.textContent='۳۰ فیلتر پیشرفته و نقشه';footer.prepend(link);}
 }
 if(currentFile==='owner-dashboard.html'){
  const tools=$('#ap-owner-extra');if(tools)tools.innerHTML=linkList([['messages.html','گفت‌وگو با مسافران','پیام‌های رزروهای حساب شما'],['host-reviews.html','پاسخ به نظرات','بازخورد اقامتگاه‌ها'],['property-settings.html','جزئیات و امکانات اقامتگاه','تکمیل اطلاعات و قیمت‌های ویژه'],['host-calendar.html','تقویم و محدودیت روزها','مدیریت زمان'],['host-finance.html','گزارش مالی','مشاهده پرداخت‌های معتبر'],['host-performance.html','آمار اقامتگاه','وضعیت عملکرد']]);
 }
 if(currentFile==='admin.html'){const main=$('main')||$('body');const block=document.createElement('div');block.id='ap-admin-extra';block.className='ap-addon';block.innerHTML=linkList([['admin-users.html','مدیریت کاربران','پروفایل‌ها'],['admin-bookings.html','رزروها','سوابق جدید'],['admin-support.html','تیکت‌های پشتیبانی','پیگیری شکایات'],['admin-reviews.html','مدیریت نظرات','بررسی نظرهای واقعی'],['admin-discounts.html','کدهای تخفیف','تنظیم قوانین تخفیف']]);main.prepend(block)}
}
function directLinksPage(){const map={"booking":"booking","payment":"payment","result":"result","voucher":"voucher"};bookingPage();}

async function propertySpecsPage(){shell('تکمیل اطلاعات اقامتگاه','میزبان می‌تواند اطلاعات جست‌وجو، امکانات، قیمت‌های مناسبتی، مختصات تقریبی و قوانین را ثبت و ویرایش کند.',`<div id="ap-specs">${loading()}</div>`,'ویرایش اقامتگاه');
const me=await user(),box=$('#ap-specs');if(!me){box.innerHTML=loginNeeded();return;}const {data, error}=await db().from('properties').select('id,title,owner_id').eq('owner_id',me.id);if(error){box.innerHTML=banner(error.message,'error');return;}const rows=data||[];if(!rows.length){box.innerHTML=banner('هیچ اقامتگاهی برای حساب فعلی یافت نشد.')+'<a class="ap-btn" href="owner-dashboard.html">ثبت اقامتگاه</a>';return;}
const chosen=q('id')&&rows.find(r=>r.id===q('id'))?q('id'):rows[0].id;
const bools=EXTRAS.filter(([v])=>!['discounted','high_rating'].includes(v));
const normal=[['province','استان','text'],['city','شهر','text'],['area','منطقه یا روستا','text'],['approximate_address','آدرس حدودی (بدون پلاک و جزئیات خصوصی)','text'],['lat','عرض جغرافیایی تقریبی','number'],['lng','طول جغرافیایی تقریبی','number'],['bedrooms','اتاق خواب','number'],['beds','تخت','number'],['toilets','سرویس بهداشتی','number'],['bathrooms','حمام','number'],['building_area','متراژ بنا','number'],['land_area','متراژ زمین','number'],['building_type','نوع ساختمان','text'],['video_url','لینک ویدئوی اقامتگاه (HTTPS)','url'],['standard_capacity','ظرفیت استاندارد','number'],['max_capacity','حداکثر ظرفیت','number'],['checkin_time','ساعت ورود','time'],['checkout_time','ساعت خروج','time'],['weekend_price','قیمت آخر هفته به تومان','number'],['holiday_price','قیمت روز تعطیل به تومان','number'],['extra_guest_price','هزینه نفر اضافه به تومان','number'],['discount_percent','درصد تخفیف','number'],['long_stay_discount_percent','تخفیف اقامت طولانی (درصد)','number']];
box.innerHTML=`<section class="ap-panel"><label class="ap-field" style="max-width:420px">انتخاب اقامتگاه<select id="ap-spec-property">${rows.map(r=>`<option value="${html(r.id)}" ${r.id===chosen?'selected':''}>${html(r.title)}</option>`).join('')}</select></label><div id="ap-spec-status" role="status" style="margin-top:12px"></div><form id="ap-spec-form" class="ap-stack"><div class="ap-form-grid">${normal.map(([id,title,type])=>field(title,'ap-spec-'+id,type,'',type==='number'?'min="0" step="any"':'')).join('')}</div><div class="ap-filter-section"><h3>امکانات و ویژگی‌های اقامتگاه</h3><div class="ap-check-list">${bools.map(([key,label])=>`<label class="ap-check"><input type="checkbox" id="ap-spec-${key}">${label}</label>`).join('')}</div></div><label class="ap-field">امکانات دیگر (هر مورد در یک خط)<textarea id="ap-spec-amenities" placeholder="آشپزخانه کامل&#10;باربیکیو&#10;تراس"></textarea></label><label class="ap-field">قوانین اقامتگاه<textarea id="ap-spec-house_rules" placeholder="شرایط پذیرش و ساعت تحویل"></textarea></label><label class="ap-field">قوانین کنسلی<textarea id="ap-spec-cancellation_policy" placeholder="شرایط لغو و استرداد باید قبل از فعال‌سازی پرداخت نهایی و شفاف باشند."></textarea></label><button type="submit" class="ap-btn">ذخیره اطلاعات تکمیلی</button></form></section>`;
const ids=['house_rules','cancellation_policy','amenities'];let current={};
async function load(){const property=$('#ap-spec-property').value;const {data,error}=await db().from('afra_property_specs').select('*').eq('property_id',property).maybeSingle();$('#ap-spec-status').innerHTML=error?banner('جدول afra_property_specs در دیتابیس فعال نیست: '+error.message,'error'):'';current=data||{};
normal.forEach(([k])=>{$('#ap-spec-'+k).value=current[k]??'';});bools.forEach(([k])=>{$('#ap-spec-'+k).checked=!!current[k]});$('#ap-spec-amenities').value=(current.amenities||[]).join('\n');$('#ap-spec-house_rules').value=current.house_rules||'';$('#ap-spec-cancellation_policy').value=current.cancellation_policy||'';}
$('#ap-spec-property').addEventListener('change',load);$('#ap-spec-form').addEventListener('submit',async e=>{e.preventDefault();const payload={property_id:$('#ap-spec-property').value,updated_at:new Date().toISOString()};
normal.forEach(([k,_,type])=>{const raw=$('#ap-spec-'+k).value.trim();payload[k]=type==='number'?(raw?Number(raw):null):(raw||null);});bools.forEach(([k])=>payload[k]=$('#ap-spec-'+k).checked);payload.amenities=$('#ap-spec-amenities').value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,80);payload.house_rules=$('#ap-spec-house_rules').value.trim();payload.cancellation_policy=$('#ap-spec-cancellation_policy').value.trim();const {error}=await db().from('afra_property_specs').upsert(payload,{onConflict:'property_id'});$('#ap-spec-status').innerHTML=error?banner('ذخیره ناموفق: '+error.message,'error'):banner('اطلاعات اقامتگاه ذخیره شد.','success');});
const arrivalPanel=document.createElement('div');
box.appendChild(arrivalPanel);
window.AfraPropertyArrival.mount(arrivalPanel,db(),$('#ap-spec-property'));
await load();}
const ownerPages = {
 'host-finance':hostFinancePage, 'host-performance':()=>hostFinancePage('performance'),
 'messages':messagesPage, 'host-calendar':hostCalendarPage,
 'host-reviews':hostReviewsPage, 'spec-editor':propertySpecsPage
};
if(ownerView){
 root.appendChild(toastRoot);
 return Promise.resolve(ownerPages[ownerView.page]()).then(()=>{if(!toastRoot.isConnected)root.appendChild(toastRoot)});
}
if(currentFile==='owner-dashboard.html') window.afraMountOwnerPage = options => platform(options);
async function renderGuestPanel(){
 try { await (moduleId==='wallet'?walletPage():dashboardPage()); }
 catch(error){root.innerHTML=banner('دریافت اطلاعات حساب ممکن نشد. اتصال را بررسی کن.','error')+'<button type="button" class="btn btn-secondary">تلاش دوباره</button>';root.querySelector('button').onclick=renderGuestPanel;}
}
function init(){document.body.appendChild(toastRoot);nav();addLegacyLinks();if(currentFile==='property.html')attachPropertyAddon();if(!root)return;
 if(document.body.dataset.page==='guest'){
   db()?.auth.onAuthStateChange((event,session)=>{
     if(event==='SIGNED_OUT')setTimeout(renderGuestPanel,0);
     if(event==='SIGNED_IN' && root.querySelector('#ap-email-form') && !root.querySelector('#ap-email-form button:disabled,#ap-code-form button:disabled'))setTimeout(renderGuestPanel,0);
   });
   renderGuestPanel();return;
 }
 if(document.body.dataset.page==='owner' && Object.hasOwn(ownerPages,moduleId)){
   ownerPages[moduleId]().catch(error=>{root.innerHTML=banner(error.message,'error')+'<button type="button" class="ap-btn">تلاش دوباره</button>';root.querySelector('button').onclick=()=>location.reload()});
   return;
 }
 switch(moduleId){case 'search':searchPage();break;case 'map':searchPage(true);break;case 'categories':categoryPage();break;case 'cities':citiesPage();break;case 'regions':regionsPage();break;
 case 'auth':case 'register':authPage();break;case 'guest':dashboardPage();break;case 'account-bookings':accountBookingsPage();break;case 'my-searches':mySearchesPage();break;case 'my-reviews':myReviewsPage();break;case 'host-reviews':hostReviewsPage();break;case 'notifications':notificationsPage();break;case 'favorites':favoritePage();break;case 'support':supportPage();break;case 'wallet':walletPage();break;case 'reviews':reviewsPage();break;case 'compare':comparePage();break;case 'booking':bookingPage();break;case 'payment':case 'result':case 'voucher':paymentPage(moduleId);break;
 case 'spec-editor':propertySpecsPage();break;case 'host-calendar':hostCalendarPage();break;case 'host-finance':hostFinancePage();break;case 'host-performance':hostFinancePage('performance');break;case 'add-property':hostRoutePage('add');break;case 'manage-property':hostRoutePage('manage');break;
 case 'admin-payments':adminPaymentsPage();break;
 case 'messages':messagesPage();break;
 default:if(moduleId.startsWith('admin-'))adminPage(moduleId.slice(6));else if(['about','contact','rules','privacy','faq','magazine','journal','become-host','last-minute','discounts','referrals'].includes(moduleId))marketingPage(moduleId);else cardLanding('افرا سفر','صفحه مورد نظر از منوی زیر قابل دسترسی است.',menu.map(([a,b])=>[a,b,'']));
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
