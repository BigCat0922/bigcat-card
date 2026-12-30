'use strict';
const CREDENTIAL_URL='https://musehealthyhome.com/records/personal-credentials.v1.json';
const PROFILE_URL='https://musehealthyhome.com/authors/lin-ching-chien#personal-credentials';
let CREDENTIALS=null;
function verifiedQualifications(d){
  const check=ok=>{if(!ok)throw Error('資格清單資料不完整')};
  const text=s=>typeof s==='string'&&s.trim().length>0&&s.length<=180;
  const date=s=>s===null||(/^\d{4}-\d\d-\d\d$/.test(s)&&new Date(s).toISOString().slice(0,10)===s);
  const today=new Date(Date.now()+28800000).toISOString().slice(0,10);
  check(d?.schema===1&&d.person==='lin-ching-chien'&&/^[a-f0-9]{16}$/.test(d.revision)&&Array.isArray(d.items)&&d.items.length>0);
  const seen=new Set(),names=new Set(),items=[];
  for(const a of d.items){
    check(text(a.name)&&text(a.category)&&text(a.id)&&/^[a-z0-9-]+$/.test(a.id)&&!seen.has(a.id)&&!names.has(a.name));
    seen.add(a.id);names.add(a.name);
    check(Array.isArray(a.details)&&a.details.every(text)&&date(a.validFrom)&&date(a.validUntil));
    check(a.link===null||/^https:\/\/musehealthyhome\.com\/articles\/[a-z0-9-]+$/.test(a.link));
    if((a.validFrom&&today<a.validFrom)||(a.validUntil&&today>a.validUntil))continue;
    items.push(a);
  }
  check(items.length);
  const main=items.filter(x=>['design','health','gd'].includes(x.id)),others=items.filter(x=>!main.includes(x)).map(x=>x.name);
  const experience=d.experience??[];
  check(Array.isArray(experience)&&experience.every(text));
  return {items,main,others,experience,revision:d.revision};
}
async function readCredentials(){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),4800);
  try{
    const r=await fetch(CREDENTIAL_URL,{credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:ctrl.signal});
    if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('資格清單暫時無法取得');
    const data=verifiedQualifications(await r.json());
    document.documentElement.dataset.credentialsRevision=data.revision;
    return data;
  }finally{clearTimeout(timer)}
}
async function readCardData(){
  [AWARDS,CREDENTIALS]=await Promise.all([readAwards().catch(()=>null),readCredentials().catch(()=>null)]);
}
function renderQualifications(container,data){
  const f=document.createDocumentFragment();
  function el(p,t,str,cls){
    const a=document.createElement(t);if(cls)a.className=cls;if(str)a.textContent=str;p.append(a);return a;
  }
  function link(p,url,title){
    const a=el(p,'a',title,'more');a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  }
  if(!data){
    const card=el(f,'div','','card');el(card,'p','暫時無法讀取資格清單。');link(card,PROFILE_URL,'查看官網個人資格 →');
  }else{
    const groups=new Map();
    for(const a of data.items){
      if(!groups.has(a.category)){
        const box=el(f,'section','','card');el(box,'h3',a.category);
        groups.set(a.category,el(box,'ul'));
      }
      const li=el(groups.get(a.category),'li',a.name);li.dataset.credential=a.id;
      for(const line of a.details)el(li,'small',line);
      if(a.link)link(li,a.link,'查看資格說明 →');
    }
  }
  if(container.tagName==='MAIN'&&data?.experience?.length){
    const box=el(f,'section','','card');el(box,'h3','專業經歷');
    const ul=el(box,'ul');for(const info of data.experience)el(ul,'li',info);
  }
  container.replaceChildren(f);
}
