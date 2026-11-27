const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'owner-reservations.html'),'utf8');
const action=source.slice(source.indexOf('const reservationsBeingUpdated='),source.indexOf('  loginForm.addEventListener'));
function scenario(options={}){
 const events=[],messages=[];
 const context={
  window:{},confirm:()=>options.confirm!==false,dashboardMessage:{},
  hideMessage(){},showMessage:(node,message,type)=>messages.push({message,type}),
  loadReservations:async()=>events.push(['reload']),
  afraSupabase:{
   auth:{getUser:async()=>({data:{user:options.signedOut?null:{id:'owner-test'}}})},
   from(table){
    if(table==='properties')return {select:()=>({eq:async()=>({data:options.noOwner?[]:[{id:'property-test'}],error:null})})};
    const chain={eq:(...args)=>{events.push(['eq',...args]);return chain},in:()=>chain,select:()=>chain,maybeSingle:async()=>({data:options.stale?null:{id:'reservation-test'},error:null})};
    return {update:payload=>{events.push(['update',payload]);return chain}};
   },
   rpc:async(name,args)=>{
    events.push(['rpc',name,args]);
    if(options.delay)await new Promise(r=>setTimeout(r,options.delay));
    return options.rpcError?{data:null,error:{message:'Overlap denied'}}:{data:options.emptyRPC?[]:[{reservation_id:'reservation-test'}],error:null};
   }
  }
 };
 vm.createContext(context);vm.runInContext(action,context);
 return {run:status=>context.window.updateReservationStatus('reservation-test',status),events,messages};
}
(async()=>{
 const results=[];
 async function check(name,fn){await fn();results.push({name,passed:true})}
 await check('Confirmation uses the ownership-checking RPC',async()=>{const x=scenario();await x.run('confirmed');assert.equal(x.events.filter(e=>e[0]==='rpc')[0][1],'confirm_owner_reservation');assert(!x.events.some(e=>e[0]==='update'));assert.equal(x.messages.at(-1).type,'success')});
 await check('Overlap error is shown without false success',async()=>{const x=scenario({rpcError:true});await x.run('confirmed');assert.equal(x.messages.at(-1).type,'error');assert(!x.events.some(e=>e[0]==='reload'))});
 await check('Empty confirmation response is rejected',async()=>{const x=scenario({emptyRPC:true});await x.run('confirmed');assert.equal(x.messages.at(-1).type,'error')});
 await check('Rejection checks the current pending state',async()=>{const x=scenario();await x.run('rejected');assert(x.events.some(e=>e[0]==='eq'&&e[1]==='status'&&e[2]==='pending'));assert.equal(x.messages.at(-1).type,'success')});
 await check('Stale rejection cannot report success',async()=>{const x=scenario({stale:true});await x.run('rejected');assert.equal(x.messages.at(-1).type,'error');assert(!x.events.some(e=>e[0]==='reload'))});
 await check('Signed-out caller cannot mutate reservations',async()=>{const x=scenario({signedOut:true});await x.run('confirmed');assert(!x.events.some(e=>['rpc','update'].includes(e[0])))});
 await check('Account without an owned property cannot mutate',async()=>{const x=scenario({noOwner:true});await x.run('confirmed');assert(!x.events.some(e=>['rpc','update'].includes(e[0])))});
 await check('Cancelled action cannot mutate reservations',async()=>{const x=scenario({confirm:false});await x.run('confirmed');assert.equal(x.events.length,0)});
 await check('Concurrent clicks call the confirmation RPC once',async()=>{const x=scenario({delay:10});await Promise.all([x.run('confirmed'),x.run('confirmed')]);assert.equal(x.events.filter(e=>e[0]==='rpc').length,1)});
 const property=fs.readFileSync(path.join(root,'property.html'),'utf8');
 const metaFunction=property.slice(property.indexOf('function syncPropertyMetadata('),property.indexOf('function showError('));
 function metadata(origin){
  const nodes=[];
  const doc={title:'Test villa | افرا سفر',createElement(tag){return {tag,attrs:{},setAttribute(k,v){this.attrs[k]=v},get content(){return this.attrs.content},set rel(v){this.attrs.rel=v},set href(v){this.attrs.href=v}}}};
  doc.head={appendChild(n){nodes.push(n)},querySelector(selector){
   if(selector==='meta[name="afra:site-origin"]')return origin?{content:origin}:null;
   return nodes.find(n=>{const m=selector.match(/^(meta|link)\[(name|property|rel)="([^"]+)"\]$/);return m&&n.tag===m[1]&&n.attrs[m[2]]===m[3]})||null;
  }};
  const context={document:doc,URL};vm.createContext(context);vm.runInContext(metaFunction,context);
  return {run:p=>context.syncPropertyMetadata(p),nodes};
 }
 await check('Property canonical preserves its ID and omits tracking parameters',async()=>{const x=metadata('https://qa.afrasafar.test');x.run({id:'villa-1',title:'Test',description:'Original description'});assert.equal(x.nodes.find(n=>n.tag==='link').attrs.href,'https://qa.afrasafar.test/property.html?id=villa-1')});
 await check('Missing domain does not invent a canonical URL',async()=>{const x=metadata(null);x.run({id:'villa-1',title:'Test'});assert(!x.nodes.some(n=>n.tag==='link'))});
 await check('Property metadata updates without duplicate tags',async()=>{const x=metadata('https://qa.afrasafar.test');x.run({id:'one',title:'First'});const size=x.nodes.length;x.run({id:'two',title:'Second',description:'Second description'});assert.equal(x.nodes.length,size);assert.equal(x.nodes.find(n=>n.attrs.name==='description').attrs.content,'Second description')});
 fs.writeFileSync(path.join(root,'qa','audit-functional.json'),JSON.stringify({kind:'isolated JavaScript tests with synthetic data; no browser or production writes',checks:results},null,2));
 console.log(JSON.stringify({checks:results.length,passed:results.length}));
})().catch(error=>{console.error(error);process.exit(1)});

