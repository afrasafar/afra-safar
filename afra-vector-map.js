/* MapLibre GL JS + OpenFreeMap. No requests to the blocked OSM raster tile server. */
(()=>{'use strict';let loader=null;
const dark=()=>document.documentElement.dataset.afraTheme==='dark';
const style=()=> 'https://tiles.openfreemap.org/styles/'+(dark()?'dark':'liberty');
function load(){
 if(loader)return loader;
 loader=new Promise((resolve,reject)=>{
 const css=document.createElement('link');css.rel='stylesheet';css.href='assets/vendor/maplibre/maplibre-gl.css';
 const script=document.createElement('script');script.src='assets/vendor/maplibre/maplibre-gl.js';
 let stylesheetLoaded=false;
 function fail(){clearTimeout(timer);css.remove();script.remove();reject(new Error('map resources unavailable'));}
 function ready(){if(stylesheetLoaded&&window.maplibregl){clearTimeout(timer);resolve();}}
 const timer=setTimeout(fail,12000);
 css.onload=()=>{stylesheetLoaded=true;ready();};
 css.onerror=script.onerror=fail;
 script.onload=()=>window.maplibregl?ready():fail();
 document.head.appendChild(css);
 if(!window.maplibregl)document.head.appendChild(script);
 }).catch(e=>{loader=null;throw e;});return loader;
}
function currentLocation(map,lib,button,status){
 let marker=null,disposed=false;
 function finish(message){button.removeAttribute('aria-busy');button.disabled=false;status.textContent=message;}
 button.addEventListener('click',()=>{
  if(!window.isSecureContext){finish('نمایش مکان فعلی نیاز به باز کردن سایت با HTTPS دارد.');return;}
  if(!navigator.geolocation){finish('این مرورگر امکان دریافت مکان فعلی را ندارد.');return;}
  button.disabled=true;button.setAttribute('aria-busy','true');status.textContent='در حال دریافت مکان فعلی…';
  const onError=error=>{
   if(disposed)return;
   const messages={1:'دسترسی به مکان رد شد. مجوز مکان این سایت را در تنظیمات مرورگر بررسی کنید.',2:'مکان فعلی پیدا نشد. سرویس مکان دستگاه را بررسی کنید.',3:'دریافت مکان طول کشید. دوباره تلاش کنید.'};
   finish(messages[error.code]||'دریافت مکان فعلی ممکن نشد.');
  };
  try{
   navigator.geolocation.getCurrentPosition(({coords})=>{
    if(disposed)return;
    const point=[coords.longitude,coords.latitude];
    if(!point.every(Number.isFinite)){onError({code:2});return;}
    if(!marker){
     const dot=document.createElement('span');dot.className='afra-map-my-position';dot.setAttribute('role','img');dot.setAttribute('aria-label','مکان فعلی من');dot.title='مکان فعلی من';
     marker=new lib.Marker({element:dot,anchor:'center'}).setLngLat(point).addTo(map);
    }else marker.setLngLat(point);
    map.easeTo({center:point,zoom:Math.max(map.getZoom(),13),duration:500});
    finish('مکان فعلی شما با نقطهٔ آبی مشخص شد.');
   },onError,{timeout:10000,maximumAge:30000});
  }catch(error){onError(error);}
 });
 return ()=>{disposed=true;marker?.remove();};
}
function mount(container,groups,centre){
 const lib=window.maplibregl;
 if(lib.getRTLTextPluginStatus()==='unavailable')lib.setRTLTextPlugin(new URL('assets/vendor/maplibre/rtl-text.js',location.href).href,true).catch(()=>{});
 const map=new lib.Map({container,style:style(),center:[centre[1],centre[0]],zoom:7,attributionControl:true,cooperativeGestures:true,locale:{'CooperativeGesturesHandler.WindowsHelpText':'برای بزرگ‌نمایی Ctrl را نگه دارید','CooperativeGesturesHandler.MacHelpText':'برای بزرگ‌نمایی ⌘ را نگه دارید','CooperativeGesturesHandler.MobileHelpText':'برای حرکت نقشه از دو انگشت استفاده کنید','NavigationControl.ZoomIn':'بزرگ‌نمایی','NavigationControl.ZoomOut':'کوچک‌نمایی','NavigationControl.ResetBearing':'نمایش شمال','FullscreenControl.Enter':'تمام‌صفحه','FullscreenControl.Exit':'خروج از تمام‌صفحه'},maxZoom:18});
 map.addControl(new lib.NavigationControl({visualizePitch:true}),'top-right');
 map.addControl(new lib.FullscreenControl(),'top-right');
 map.addControl(new lib.ScaleControl({unit:'metric'}),'bottom-left');
 const alert=document.createElement('div');alert.className='afra-map-alert';alert.hidden=true;alert.setAttribute('role','status');alert.textContent='دریافت زمینهٔ نقشه ناموفق بود؛ نشانگرهای اقامتگاه‌ها همچنان قابل انتخاب هستند.';container.appendChild(alert);
 const toolbar=document.createElement('div');toolbar.className='afra-map-toolbar';
 const locate=document.createElement('button');locate.type='button';locate.className='ap-btn secondary';locate.textContent='مکان فعلی من';toolbar.appendChild(locate);
 const fit=document.createElement('button');fit.type='button';fit.className='ap-btn secondary';fit.textContent='نمایش همهٔ نتایج';toolbar.appendChild(fit);
 const retry=document.createElement('button');retry.type='button';retry.className='ap-btn secondary';retry.textContent='بارگذاری دوبارهٔ نقشه';toolbar.appendChild(retry);container.before(toolbar);
 const locationStatus=document.createElement('p');locationStatus.className='afra-map-location-status';locationStatus.setAttribute('role','status');container.before(locationStatus);
 const removeLocation=currentLocation(map,lib,locate,locationStatus);
 const bounds=new lib.LngLatBounds();let count=0,activePopup=null;
 map.on('click',e=>{if(!e.originalEvent?.target?.closest?.('.afra-map-point,.maplibregl-popup'))activePopup?.remove();});
 for(const g of groups){bounds.extend([g.lng,g.lat]);count++;
 const button=document.createElement('button');button.type='button';button.className='afra-map-point'+(g.approx?' is-approx':'');
 const label=g.properties.length>1?g.properties.length.toLocaleString('fa-IR')+' اقامتگاه':'اقامتگاه';
 button.textContent=g.approx?g.city+' · '+label:label;
 button.setAttribute('aria-label',(g.approx?'مرکز شهر '+g.city:'موقعیت تقریبی ثبت‌شده')+'، '+label+(g.properties.length===1&&g.properties[0].title?'، '+g.properties[0].title:''));
 const popup=document.createElement('div');popup.className='ap-map-popup';
 const heading=document.createElement('strong');heading.textContent=g.approx?'مرکز شهر '+g.city:'موقعیت تقریبی ثبت‌شده';popup.appendChild(heading);
 const note=document.createElement('p');note.textContent=g.approx?'این نشانگر موقعیت دقیق اقامتگاه نیست.':'موقعیت تقریبی ثبت‌شده توسط میزبان';popup.appendChild(note);
 const ul=document.createElement('ul');for(const p of g.properties){const li=document.createElement('li'),a=document.createElement('a');a.href=p.detailsHref||'property.html?id='+encodeURIComponent(p.id);a.textContent=p.title||'مشاهده اقامتگاه';li.appendChild(a);ul.appendChild(li);}popup.appendChild(ul);
 new lib.Marker({element:button,anchor:'bottom'}).setLngLat([g.lng,g.lat]).addTo(map);
 const details=new lib.Popup({maxWidth:'280px',focusAfterOpen:true,closeOnClick:false}).setDOMContent(popup);
 button.addEventListener('click',e=>{
  e.stopPropagation();if(details.isOpen()){details.remove();return;}
  activePopup?.remove();activePopup=details;details.setLngLat([g.lng,g.lat]).addTo(map);
 });

 }
 function fitAll(duration=500){if(!count){map.easeTo({center:[centre[1],centre[0]],zoom:7,duration});return;}if(count===1){map.easeTo({center:bounds.getCenter(),zoom:10,duration});return;}map.fitBounds(bounds,{padding:50,maxZoom:11,duration});}
 fitAll(0);
 fit.addEventListener('click',()=>fitAll());retry.addEventListener('click',()=>{alert.hidden=true;map.setStyle(style());});
 let loaded=false;const timeout=setTimeout(()=>{if(!loaded)alert.hidden=false;},18000);
 map.on('load',()=>{loaded=true;clearTimeout(timeout);});
 map.on('error',()=>{alert.hidden=false;});map.on('idle',()=>{if(map.isStyleLoaded()){loaded=true;alert.hidden=true;clearTimeout(timeout);}});
 function theme(){map.setStyle(style());}window.addEventListener('afra:themechange',theme);
 const resize=new ResizeObserver(()=>map.resize());resize.observe(container);
 const remove=map.remove.bind(map);map.remove=()=>{clearTimeout(timeout);window.removeEventListener('afra:themechange',theme);resize.disconnect();removeLocation();toolbar.remove();locationStatus.remove();remove();};
 return map;
}
function mountPicker(container, centre, onSelect, onError) {
 const lib=window.maplibregl;
 if(lib.getRTLTextPluginStatus()==='unavailable')lib.setRTLTextPlugin(new URL('assets/vendor/maplibre/rtl-text.js',location.href).href,true).catch(()=>{});
 const map=new lib.Map({container,style:style(),center:[centre.lng,centre.lat],zoom:centre.zoom,maxZoom:17,attributionControl:true,cooperativeGestures:true,locale:{
  'CooperativeGesturesHandler.WindowsHelpText':'برای بزرگ‌نمایی Ctrl را نگه دارید',
  'CooperativeGesturesHandler.MacHelpText':'برای بزرگ‌نمایی ⌘ را نگه دارید',
  'CooperativeGesturesHandler.MobileHelpText':'برای حرکت نقشه از دو انگشت استفاده کنید',
  'NavigationControl.ZoomIn':'بزرگ‌نمایی','NavigationControl.ZoomOut':'کوچک‌نمایی'
 }});
 const canvas=map.getCanvas();
 canvas.setAttribute('aria-label','نقشهٔ انتخاب موقعیت اقامتگاه');
 map.addControl(new lib.NavigationControl({showCompass:false}),'top-right');
 let pin=null;
 map.on('click',event=>onSelect(event.lngLat));
 map.on('error',onError);
 const resize=new ResizeObserver(()=>map.resize());
 resize.observe(container);
 function theme(){map.setStyle(style());}
 window.addEventListener('afra:themechange',theme);
 return {
  center:()=>map.getCenter(),
  recenter:point=>map.jumpTo({center:[point.lng,point.lat],zoom:point.zoom}),
  showPoint(point){
   if(!point){pin?.remove();pin=null;return;}
   if(!pin){
    const dot=document.createElement('span');dot.className='afra-listing-pin';dot.setAttribute('aria-hidden','true');
    pin=new lib.Marker({element:dot,anchor:'center'}).setLngLat([point.lng,point.lat]).addTo(map);
   }else pin.setLngLat([point.lng,point.lat]);
  },
  remove(){resize.disconnect();window.removeEventListener('afra:themechange',theme);pin?.remove();map.remove();}
 };
}
window.AfraVectorMap=Object.freeze({load,mount,mountPicker});
})();
