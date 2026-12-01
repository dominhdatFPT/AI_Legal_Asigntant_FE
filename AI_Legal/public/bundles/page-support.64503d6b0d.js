var Ko=Object.defineProperty;var Je=(e,o,t)=>()=>{if(t)throw t[0];try{return e&&(o=e(e=0)),o}catch(n){throw t=[n],n}};var Qo=(e,o)=>{for(var t in o)Ko(e,t,{get:o[t],enumerable:!0})};var gt,Kt=Je(()=>{gt=(e,o={})=>{let t=e.indexOf("#"),n=t<0?"":e.slice(t),a=t<0?e:e.slice(0,t),c=a.indexOf("?"),i=c<0?a:a.slice(0,c),l=new URLSearchParams(c<0?"":a.slice(c+1));for(let[h,v]of Object.entries(o))v!=null&&v!==""&&l.set(h,String(v));let x=l.toString();return i+(x?`?${x}`:"")+n}});import{authRequest as Qt}from"/auth-api.js";async function Le(e,o,t){let n=await Qt(o,{method:e,body:t,quiet:!0}),a=await n.json().catch(()=>null);if(!n.ok||a?.error)throw Jt(n.status,a);return a?.data}async function so(e,o="attachment"){let t=await Qt(e,{method:"GET",quiet:!0});if(!t.ok){let l=await t.json().catch(()=>null);throw Jt(t.status,l)}let n=await t.blob(),a=URL.createObjectURL(n),c=typeof window.open=="function"?window.open(a,"_blank"):null;if(c)try{c.opener=null}catch{}else{let l=document.createElement("a");l.href=a,l.download=o,document.body.append(l),l.click(),l.remove()}setTimeout(()=>URL.revokeObjectURL(a),6e4)?.unref?.()}var Jt,Jo,Zo,en,tn,Zt,eo,to,oo,no,ro,ao,io,vt=Je(()=>{Kt();Jt=(e,o)=>{let t=o?.error||{},n=t.message,a=t.details;if(Array.isArray(o?.detail)){let c=o.detail.map(i=>{if(i?.loc&&i?.msg){let l=String(i.loc[i.loc.length-1]),x=l==="title"?"Ti\xEAu \u0111\u1EC1":l==="content"?"N\u1ED9i dung":l,h=i.type==="string_too_short"&&i.ctx?.min_length?`${x} ph\u1EA3i c\xF3 \xEDt nh\u1EA5t ${i.ctx.min_length} k\xFD t\u1EF1.`:`${x}: ${i.msg}`;return{field:l,message:h}}return{field:"request",message:i?.msg||i?.message||JSON.stringify(i)}});a||=c,n||(n=c.map(i=>i.message).join("; "))}else!n&&typeof o?.detail=="string"&&(n=o.detail);return Object.assign(new Error(n||"Kh\xF4ng k\u1EBFt n\u1ED1i \u0111\u01B0\u1EE3c m\xE1y ch\u1EE7."),{code:t.code||`backend/http-${e}`,status:e,backendMessage:n||t.message,details:a})};Jo=async(e,o={})=>{let t=Number(o.page||1),n=Number(o.page_size||o.limit||20),{page_size:a,limit:c,offset:i,page:l,...x}=o,h=await Le("GET",gt(e,{...x,page:t,page_size:n}));return{...h,pagination:h?.pagination||{page:t,page_size:n,total:h?.total??0,total_pages:Math.max(1,Math.ceil((h?.total??0)/n))}}},Zo=null,en=0,tn=null,Zt=()=>{Zo=null,en=0,tn=null};typeof window<"u"&&window.addEventListener&&window.addEventListener("ai-legal:session-ended",Zt);eo=e=>Le("GET",gt("/api/reports/catalog",{kind:e})),to=e=>{let o=new FormData;return o.append("file",e),Le("POST","/api/reports/attachments",o)},oo=e=>Le("POST","/api/reports/tickets",e),no=e=>Le("POST","/api/reports/quick-errors",e),ro=e=>Jo("/api/reports/mine",e),ao=e=>Le("GET",`/api/reports/${encodeURIComponent(e)}`),io=async e=>{let o=await Le("POST",`/api/reports/${encodeURIComponent(e)}/cancel`,{});return Zt(),o}});var D,_,Ze,xt,on,Ie,co,yt,bt,lo,nn,rn,an,uo,fo,Ue,Et=Je(()=>{D=["citizen","lawyer"],_=(e,o,t=D,n="normal",a={})=>({code:e,name_vi:o,allowed_roles:t,default_priority:n,requires_target:!1,requires_note:!1,...a}),Ze=[{code:"ACCOUNT",name_vi:"T\xE0i kho\u1EA3n & \u0111\u0103ng nh\u1EADp",reasons:[_("ACC_LOGIN_FAILED","Kh\xF4ng \u0111\u0103ng nh\u1EADp \u0111\u01B0\u1EE3c / kh\xF4ng nh\u1EADn OTP",D,"high"),_("ACC_CCCD_VERIFY","X\xE1c th\u1EF1c CCCD sai / b\u1ECB t\u1EEB ch\u1ED1i"),_("ACC_LOCKED_UNFAIR","T\xE0i kho\u1EA3n b\u1ECB kh\xF3a kh\xF4ng r\xF5 l\xFD do",D,"high"),_("ACC_PROFILE_WRONG","Th\xF4ng tin h\u1ED3 s\u01A1 c\xE1 nh\xE2n hi\u1EC3n th\u1ECB sai",D,"low")]},{code:"AI_ASSISTANT",name_vi:"Tr\u1EE3 l\xFD AI",reasons:[_("AI_WRONG_ANSWER","Tr\u1EA3 l\u1EDDi sai n\u1ED9i dung ph\xE1p l\xFD",D,"high"),_("AI_OUTDATED_LAW","Tr\xEDch d\u1EABn lu\u1EADt \u0111\xE3 h\u1EBFt hi\u1EC7u l\u1EF1c",D,"high"),_("AI_HARMFUL","N\u1ED9i dung kh\xF4ng ph\xF9 h\u1EE3p / \u0111\u1ED9c h\u1EA1i",D,"high"),_("AI_NO_RESPONSE","Kh\xF4ng ph\u1EA3n h\u1ED3i / tr\u1EA3 l\u1EDDi b\u1ECB c\u1EAFt")]},{code:"PROCEDURE",name_vi:"Th\u1EE7 t\u1EE5c h\xE0nh ch\xEDnh & n\u1ED9p h\u1ED3 s\u01A1",reasons:[_("PRO_FORM_TEMPLATE_WRONG","M\u1EABu \u0111\u01A1n sai quy \u0111\u1ECBnh / sai phi\xEAn b\u1EA3n",D,"high"),_("PRO_MISSING_FIELD","Thi\u1EBFu tr\u01B0\u1EDDng th\xF4ng tin c\u1EA7n thi\u1EBFt"),_("PRO_SUBMIT_FAILED","Kh\xF4ng n\u1ED9p \u0111\u01B0\u1EE3c h\u1ED3 s\u01A1",D,"high"),_("PRO_DOSSIER_PDF_WRONG","File PDF / m\xE3 QR h\u1ED3 s\u01A1 b\u1ECB sai")]},{code:"CONTRACT",name_vi:"H\u1EE3p \u0111\u1ED3ng & bi\u1EC3u m\u1EABu",reasons:[_("CON_TEMPLATE_WRONG","N\u1ED9i dung m\u1EABu h\u1EE3p \u0111\u1ED3ng sai"),_("CON_EXPORT_FAILED","Xu\u1EA5t file DOCX/PDF l\u1ED7i"),_("CON_FORMAT_BROKEN","\u0110\u1ECBnh d\u1EA1ng / font ch\u1EEF b\u1ECB v\u1EE1",D,"low")]},{code:"DOCUMENT",name_vi:"T\xE0i li\u1EC7u t\u1EA3i l\xEAn",reasons:[_("DOC_UPLOAD_FAILED","Kh\xF4ng t\u1EA3i l\xEAn \u0111\u01B0\u1EE3c"),_("DOC_OCR_WRONG","Tr\xEDch xu\u1EA5t (OCR) sai d\u1EEF li\u1EC7u")]},{code:"CONSULTATION",name_vi:"Phi\xEAn t\u01B0 v\u1EA5n v\u1EDBi lu\u1EADt s\u01B0",reasons:[_("CSL_LAWYER_CONDUCT","Lu\u1EADt s\u01B0 c\xF3 th\xE1i \u0111\u1ED9 / h\xE0nh vi kh\xF4ng \u0111\xFAng",["citizen"],"high",{requires_target:!0}),_("CSL_CLIENT_CONDUCT","Ng\u01B0\u1EDDi d\xF9ng c\xF3 h\xE0nh vi x\xFAc ph\u1EA1m / qu\u1EA5y r\u1ED1i",["lawyer"],"high",{requires_target:!0}),_("CSL_OFF_PLATFORM_PAYMENT","Y\xEAu c\u1EA7u giao d\u1ECBch/chuy\u1EC3n kho\u1EA3n ngo\xE0i n\u1EC1n t\u1EA3ng",D,"high",{requires_target:!0}),_("CSL_SPAM","Spam / qu\u1EA3ng c\xE1o",D,"normal",{requires_target:!0}),_("CSL_CONNECTION","L\u1ED7i k\u1EBFt n\u1ED1i, m\u1EA5t tin nh\u1EAFn",D,"normal",{requires_target:!0})]},{code:"LAWYER_PROGRAM",name_vi:"H\u1ED3 s\u01A1 lu\u1EADt s\u01B0",reasons:[_("LAW_REVIEW_DELAY","H\u1ED3 s\u01A1 \u0111\u0103ng k\xFD ch\u1EADm \u0111\u01B0\u1EE3c duy\u1EC7t",["lawyer"],"normal",{requires_target:!0}),_("LAW_PROFILE_WRONG","Th\xF4ng tin ch\u1EE9ng ch\u1EC9 / h\u1ED3 s\u01A1 hi\u1EC3n th\u1ECB sai",["lawyer"],"normal",{requires_target:!0}),_("LAW_CASE_ASSIGNMENT","L\u1ED7i nh\u1EADn / ph\xE2n c\xF4ng y\xEAu c\u1EA7u t\u01B0 v\u1EA5n",["lawyer"],"normal",{requires_target:!0})]},{code:"LOCATION",name_vi:"Tra c\u1EE9u n\u01A1i n\u1ED9p h\u1ED3 s\u01A1",reasons:[_("LOC_WRONG_ADDRESS","Sai \u0111\u1ECBa ch\u1EC9 / gi\u1EDD l\xE0m vi\u1EC7c c\u01A1 quan",D,"low")]},{code:"SECURITY",name_vi:"B\u1EA3o m\u1EADt & quy\u1EC1n ri\xEAng t\u01B0",reasons:[_("SEC_DATA_LEAK","Th\u1EA5y d\u1EEF li\u1EC7u c\u1EE7a ng\u01B0\u1EDDi kh\xE1c",D,"critical"),_("SEC_VULNERABILITY","Ph\xE1t hi\u1EC7n l\u1ED7 h\u1ED5ng b\u1EA3o m\u1EADt",D,"critical")]},{code:"SUGGESTION",name_vi:"G\xF3p \xFD & \u0111\u1EC1 xu\u1EA5t",reasons:[_("SUG_FEATURE","\u0110\u1EC1 xu\u1EA5t t\xEDnh n\u0103ng m\u1EDBi",D,"low"),_("SUG_UX","G\xF3p \xFD giao di\u1EC7n / tr\u1EA3i nghi\u1EC7m",D,"low")]},{code:"OTHER",name_vi:"Kh\xE1c",reasons:[_("OTH_OTHER","V\u1EA5n \u0111\u1EC1 kh\xE1c",D,"normal",{requires_note:!0})]}],xt=[_("QE_CANNOT_LOAD","Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c trang / d\u1EEF li\u1EC7u"),_("QE_NO_RESPONSE","B\u1EA5m n\xFAt kh\xF4ng ph\u1EA3n h\u1ED3i"),_("QE_WRONG_RESULT","K\u1EBFt qu\u1EA3 hi\u1EC3n th\u1ECB sai"),_("QE_SAVE_FAILED","L\u01B0u / g\u1EEDi kh\xF4ng th\xE0nh c\xF4ng",D,"high"),_("QE_FILE_ERROR","T\u1EA3i l\xEAn / t\u1EA3i xu\u1ED1ng file l\u1ED7i"),_("QE_AI_ERROR","AI tr\u1EA3 l\u1EDDi sai / kh\xF4ng tr\u1EA3 l\u1EDDi"),_("QE_UI_BROKEN","Giao di\u1EC7n b\u1ECB v\u1EE1 / hi\u1EC3n th\u1ECB l\u1ED7i",D,"low"),_("QE_TOO_SLOW","Qu\xE1 ch\u1EADm",D,"low"),_("QE_OTHER","L\u1ED7i kh\xE1c",D,"normal",{requires_note:!0})],on=[{code:"REJ_DUPLICATE",name_vi:"Tr\xF9ng v\u1EDBi b\xE1o c\xE1o \u0111\xE3 c\xF3"},{code:"REJ_NOT_REPRODUCIBLE",name_vi:"Kh\xF4ng t\xE1i hi\u1EC7n \u0111\u01B0\u1EE3c l\u1ED7i"},{code:"REJ_EXPECTED_BEHAVIOR",name_vi:"H\u1EC7 th\u1ED1ng ho\u1EA1t \u0111\u1ED9ng \u0111\xFAng thi\u1EBFt k\u1EBF"},{code:"REJ_INSUFFICIENT_INFO",name_vi:"Thi\u1EBFu th\xF4ng tin, vui l\xF2ng g\u1EEDi l\u1EA1i chi ti\u1EBFt h\u01A1n"},{code:"REJ_OUT_OF_SCOPE",name_vi:"Ngo\xE0i ph\u1EA1m vi h\u1ED7 tr\u1EE3 c\u1EE7a n\u1EC1n t\u1EA3ng"},{code:"REJ_ABUSE",name_vi:"N\u1ED9i dung spam / l\u1EA1m d\u1EE5ng ch\u1EE9c n\u0103ng b\xE1o c\xE1o"}],Ie={AUTH_LOGIN:"\u0110\u0103ng nh\u1EADp",AUTH_SIGNUP:"\u0110\u0103ng k\xFD",AUTH_FORGOT_PASSWORD:"Qu\xEAn m\u1EADt kh\u1EA9u",ACCOUNT_PROFILE:"T\xE0i kho\u1EA3n",CCCD_VERIFY:"X\xE1c th\u1EF1c CCCD",AI_CHAT:"Tr\u1EE3 l\xFD AI",CONSULTATION_CHAT:"H\u1ED7 tr\u1EE3 tr\u1EF1c tuy\u1EBFn",PROCEDURE_FORM:"T\u1EA1o h\u1ED3 s\u01A1",PROCEDURE_SUBMIT:"N\u1ED9p h\u1ED3 s\u01A1",PROCEDURE_DOSSIER:"H\u1ED3 s\u01A1 \u0111\xE3 n\u1ED9p",LAND_FORM_MAU18:"M\u1EABu 18 (\u0111\u1EA5t \u0111ai)",BUSINESS_FORM:"M\u1EABu h\u1ED9 kinh doanh",FORM_LIBRARY:"Th\u01B0 vi\u1EC7n m\u1EABu \u0111\u01A1n",CONTRACT_CATALOG:"M\u1EABu \u0111\u01A1n",CONTRACT_VIEWER:"Xem m\u1EABu \u0111\u01A1n",CONTRACT_EXPORT:"Xu\u1EA5t m\u1EABu \u0111\u01A1n",DOCUMENT_UPLOAD:"T\u1EA3i t\xE0i li\u1EC7u",LOCATION_SEARCH:"T\xECm n\u01A1i n\u1ED9p",LAWYER_REGISTRATION:"\u0110\u0103ng k\xFD lu\u1EADt s\u01B0",USER_DASHBOARD:"T\u1ED5ng quan h\u1ED3 s\u01A1",OTHER:"Kh\xE1c"},co={"/login":"AUTH_LOGIN","/signup":"AUTH_SIGNUP","/forgot-password":"AUTH_FORGOT_PASSWORD","/account":"ACCOUNT_PROFILE","/detail-information":"CCCD_VERIFY","/chatbox":"CONSULTATION_CHAT","/application-submission":"PROCEDURE_FORM","/dien-mau-don":"LAND_FORM_MAU18","/form-library":"FORM_LIBRARY","/document-storages":"CONTRACT_CATALOG","/document-viewer":"CONTRACT_VIEWER","/location-search":"LOCATION_SEARCH","/lawyer-registration":"LAWYER_REGISTRATION","/user-dashboard":"USER_DASHBOARD"},yt={pending:"Ch\u1EDD x\u1EED l\xFD",in_review:"\u0110ang xem x\xE9t",accepted:"\u0110\xE3 ch\u1EA5p nh\u1EADn",rejected:"B\u1ECB t\u1EEB ch\u1ED1i",resolved:"\u0110\xE3 kh\u1EAFc ph\u1EE5c",cancelled:"\u0110\xE3 h\u1EE7y"},bt={ticket:"B\xE1o c\xE1o",quick_error:"B\xE1o l\u1ED7i"},lo={citizen:"Ng\u01B0\u1EDDi d\xE2n",lawyer:"Lu\u1EADt s\u01B0",admin:"Qu\u1EA3n tr\u1ECB vi\xEAn"},nn=[...Ze.flatMap(e=>e.reasons.map(o=>({...o,category_code:e.code,kind:"ticket"}))),...xt.map(e=>({...e,category_code:null,kind:"quick_error"}))],rn=Object.fromEntries(nn.map(e=>[e.code,e])),an=Object.fromEntries(Ze.map(e=>[e.code,e])),uo=Object.fromEntries(on.map(e=>[e.code,e])),fo=e=>rn[e]?.name_vi||e||"",Ue=e=>an[e]?.name_vi||e||""});var ko={};Qo(ko,{buildContext:()=>yo,featureForPage:()=>xo,normalizeCatalog:()=>bo,openQuickError:()=>Be,openTicket:()=>tt,showToast:()=>St});import{fetchCurrentUser as sn}from"/auth-api.js";function St(e,{tone:o="ok",action:t,duration:n=6e3}={}){wo();let a=document.querySelector(".rui-toast");a||(a=C("div","rui-toast"),a.setAttribute("role","status"),a.setAttribute("aria-live","polite"),document.body.append(a)),a.className=`rui-toast rui-toast--${o}`;let c=C("button","rui-toast-close");c.type="button",c.setAttribute("aria-label","\u0110\xF3ng th\xF4ng b\xE1o"),c.textContent="\xD7",c.addEventListener("click",()=>{a.hidden=!0});let i=[C("span","rui-toast-text",e)];if(t){let l=C("button","rui-toast-action",t.label);l.type="button",l.addEventListener("click",()=>{a.hidden=!0,t.onClick()}),i.push(l)}a.replaceChildren(...i,c),a.hidden=!1,clearTimeout(ho),ho=setTimeout(()=>{a.hidden=!0},n)}async function Be({feature_code:e,action:o,target_type:t,target_id:n,error:a,reason:c,askFeature:i=!1,onSent:l}={}){let x=++qe,h=yo({feature_code:e,action:o,target_type:t,target_id:n,error:a}),v=i?"Ch\u1ECDn trang v\xE0 l\u1ED7i b\u1EA1n g\u1EB7p.":`Trang: ${Ie[h.feature_code]||"Kh\xE1c"}.`,{box:m,form:S,general:E,actions:L,submit:N}=Co("B\xE1o l\u1ED7i",`${v} Th\xF4ng tin l\u1ED7i \u0111\u01B0\u1EE3c g\u1EEDi k\xE8m \u0111\u1EC3 qu\u1EA3n tr\u1ECB vi\xEAn tra c\u1EE9u, kh\xF4ng g\u1ED3m m\u1EADt kh\u1EA9u hay s\u1ED1 CCCD.`);N.textContent="G\u1EEDi b\xE1o l\u1ED7i";let{reasons:f}=await Eo("quick_error");if(x!==qe)return;let A;if(i){let B=document.createElement("select");B.append(Object.assign(document.createElement("option"),{value:"",textContent:"Ch\u1ECDn trang g\u1EB7p l\u1ED7i"}),...Object.entries(Ie).map(([X,Y])=>Object.assign(document.createElement("option"),{value:X,textContent:Y}))),A=Ge("Trang g\u1EB7p l\u1ED7i *",B,{id:"rui-feature"}),S.append(A.wrap)}let F=C("fieldset","rui-field");F.append(C("legend","rui-label","L\u1ED7i b\u1EA1n g\u1EB7p *")),F.append(_o("rui-reason",f,c));let G=C("p","rui-error");G.hidden=!0,F.append(G);let j=Object.assign(document.createElement("textarea"),{rows:3,maxLength:500,placeholder:"V\xED d\u1EE5: b\u1EA5m N\u1ED9p th\xEC quay v\xF2ng m\xE3i"}),H=Ge("Ghi ch\xFA (kh\xF4ng b\u1EAFt bu\u1ED9c)",j,{id:"rui-note",hint:"T\u1ED1i \u0111a 500 k\xFD t\u1EF1."}),W=So(),z=C("details","rui-context");z.append(C("summary","","Xem th\xF4ng tin g\u1EEDi k\xE8m"),C("pre","",JSON.stringify({...h,client:void 0,breadcrumbs:h.breadcrumbs.slice(-5)},null,2))),S.append(F,H.wrap,W.wrap,z,E,L);let J=()=>{let B=f.find(X=>X.code===S.elements["rui-reason"]?.value);H.label.textContent=B?.requires_note?"Ghi ch\xFA (b\u1EAFt bu\u1ED9c)":"Ghi ch\xFA (kh\xF4ng b\u1EAFt bu\u1ED9c)"};S.addEventListener("change",J),J(),S.addEventListener("submit",async B=>{B.preventDefault(),E.hidden=!0;let X=f.find(ee=>ee.code===S.elements["rui-reason"]?.value);G.textContent=X?"":"H\xE3y ch\u1ECDn l\u1ED7i b\u1EA1n g\u1EB7p.",G.hidden=!!X;let Y=wt(j.value),Z=X?.requires_note&&Y<5?Y===0?"H\xE3y ghi ch\xFA ng\u1EAFn l\u1ED7i b\u1EA1n g\u1EB7p.":'Ghi ch\xFA c\u1EA7n \xEDt nh\u1EA5t 5 k\xFD t\u1EF1 cho l\u1EF1a ch\u1ECDn "L\u1ED7i kh\xE1c".':"";Pe(H,Z),Pe(W,Ro(W.wrap.querySelector("input")));let de=A?.wrap.querySelector("select");if(A&&Pe(A,de.value?"":"H\xE3y ch\u1ECDn trang g\u1EB7p l\u1ED7i."),!(!X||!H.error.hidden||!W.error.hidden||A&&!A.error.hidden)){de&&(h.feature_code=de.value),N.disabled=!0;try{let ee=await Lo(W.wrap.querySelector("input")),ie=await no({reason_code:X.code,note:j.value.trim()||null,context:h,attachment_ids:ee});m.close(),Ao(ie,"quick_error"),l?.(ie)}catch(ee){To(ee,{note:H,attachment_ids:W},E)}finally{N.disabled=!1}}}),m.showModal()}async function tt({category:e,reasons:o,target_type:t,target_id:n,heading:a,subtitle:c,onSent:i}={}){let l=++qe,x=await _t(),{categories:h}=await Eo("ticket");if(l!==qe)return;let v=M=>(!o||o.includes(M.code))&&(!M.requires_target||n||M.code.startsWith("LAW_")),m=h.filter(M=>!e||M.code===e).map(M=>({...M,reasons:M.reasons.filter(v)})).filter(M=>M.reasons.length),{box:S,form:E,general:L,actions:N,submit:f}=Co(a||"G\u1EEDi b\xE1o c\xE1o",c||"Qu\u1EA3n tr\u1ECB vi\xEAn s\u1EBD xem x\xE9t v\xE0 b\xE1o k\u1EBFt qu\u1EA3 qua chu\xF4ng th\xF4ng b\xE1o.");if(f.textContent="G\u1EEDi b\xE1o c\xE1o",!m.length){E.append(C("p","rui-sub","Kh\xF4ng c\xF3 m\u1EE5c b\xE1o c\xE1o ph\xF9 h\u1EE3p v\u1EDBi t\xE0i kho\u1EA3n c\u1EE7a b\u1EA1n."),N),f.hidden=!0,S.showModal();return}let A,F=document.createElement("select");m.length>1&&(F.append(...m.map(M=>Object.assign(document.createElement("option"),{value:M.code,textContent:M.name_vi}))),A=Ge("Nh\xF3m v\u1EA5n \u0111\u1EC1 *",F,{id:"rui-category"}),E.append(A.wrap));let G=C("fieldset","rui-field"),j=C("legend","rui-label","Nguy\xEAn nh\xE2n *"),H=C("p","rui-error");H.hidden=!0;let W=C("div");G.append(j,W,H);let z=Object.assign(document.createElement("textarea"),{rows:5,maxLength:4e3,placeholder:"M\xF4 t\u1EA3 chuy\u1EC7n g\xEC \u0111\xE3 x\u1EA3y ra, \u1EDF \u0111\xE2u, khi n\xE0o"}),J=C("span","","0"),B=Ge("M\xF4 t\u1EA3 chi ti\u1EBFt *",z,{id:"rui-description"}),X=C("p","rui-hint");B.wrap.insertBefore(X,B.error);let Y=So();E.append(G,B.wrap,Y.wrap,L,N);let Z=()=>m.find(M=>M.code===(m.length>1?F.value:m[0].code)),de=()=>Z().reasons.find(M=>M.code===E.elements["rui-reason"]?.value),ee=()=>de()?.requires_note?30:20,ie=()=>{J.textContent=String(wt(z.value)),X.replaceChildren(document.createTextNode(`\xCDt nh\u1EA5t ${ee()} k\xFD t\u1EF1, hi\u1EC7n c\xF3 `),J,document.createTextNode("."))},we=()=>{let M=Z();W.replaceChildren(_o("rui-reason",M.reasons,M.reasons.length===1?M.reasons[0].code:void 0)),ie()};F.addEventListener("change",we),E.addEventListener("change",ie),z.addEventListener("input",ie),we(),E.addEventListener("submit",async M=>{M.preventDefault(),L.hidden=!0;let se=de();H.textContent=se?"":"H\xE3y ch\u1ECDn nguy\xEAn nh\xE2n.",H.hidden=!!se;let _e=wt(z.value);if(Pe(B,_e<ee()?`M\xF4 t\u1EA3 c\u1EA7n \xEDt nh\u1EA5t ${ee()} k\xFD t\u1EF1 (hi\u1EC7n c\xF3 ${_e}).`:""),Pe(Y,Ro(Y.wrap.querySelector("input"))),!se||!B.error.hidden||!Y.error.hidden)return;let Se=Z(),fe=se.name_vi;fe.length<10&&(fe=`${fe} - ${Ue(Se.code)}`);let Re=se.code.startsWith("LAW_")&&!n?{target_type:"lawyer",target_id:x?.id}:{target_type:t,target_id:n};f.disabled=!0;try{let O=await Lo(Y.wrap.querySelector("input")),w=await oo({category_code:Se.code,reason_code:se.code,title:fe.slice(0,150),description:z.value.trim(),target_type:Re.target_type||null,target_id:Re.target_id||null,attachment_ids:O});S.close(),Ao(w,"ticket"),i?.(w)}catch(O){To(O,{description:B,attachment_ids:Y,category_code:A||B},L)}finally{f.disabled=!1}}),S.showModal()}var po,cn,mo,ln,C,wt,go,vo,un,xo,yo,dn,_t,bo,fn,Eo,wo,ho,le,qe,hn,_o,Ge,So,Ro,Pe,To,Co,Lo,Ao,pn,et,Rt=Je(()=>{vt();Et();po="ai_legal_breadcrumbs",cn=["step","template","tab","domain"],mo=["image/png","image/jpeg","image/webp"],ln=5*1024*1024,C=(e,o,t)=>{let n=document.createElement(e);return o&&(n.className=o),t!=null&&(n.textContent=t),n},wt=e=>e.trim().length,go=()=>{try{return JSON.parse(sessionStorage.getItem(po))||[]}catch{return[]}},vo=e=>{let o=[...go(),e.slice(0,60)].slice(-20);try{sessionStorage.setItem(po,JSON.stringify(o))}catch{}};vo(`open ${location.pathname}`);document.addEventListener("click",e=>{let o=e.target.closest?.('button, a, [role="button"]'),t=(o?.getAttribute("aria-label")||o?.textContent||"").replace(/\s+/g," ").trim();t&&vo(`click ${t}`)},!0);un=()=>{let e=new URLSearchParams(location.search),o=new URLSearchParams(cn.filter(t=>e.has(t)).map(t=>[t,e.get(t)]));return`${location.pathname}${o.toString()?`?${o}`:""}`},xo=()=>co[location.pathname]||"OTHER",yo=({feature_code:e,action:o,target_type:t,target_id:n,error:a}={})=>({page:location.pathname.replace(/^\//,"")||"home",route:un(),feature_code:e||xo(),action:o||null,target_type:t||null,target_id:n||null,error_code:a?.error_code||null,http_status:a?.http_status??null,request_id:a?.request_id||null,error_message:a?.error_message||null,client:{ua:navigator.userAgent,viewport:`${innerWidth}x${innerHeight}`,lang:navigator.language},occurred_at:new Date().toISOString(),breadcrumbs:go()}),_t=async()=>dn||=await sn().catch(()=>null),bo=(e,o)=>{if(!e||typeof e!="object")return null;if(o==="quick_error")return{reasons:Array.isArray(e.reasons)?e.reasons:e.quick_error_reasons||[]};let t=Array.isArray(e.categories)?e.categories:[],n=Array.isArray(e.ticket_reasons)?e.ticket_reasons:Array.isArray(e.reasons)?e.reasons.filter(i=>!i.kind||i.kind==="ticket"):[],a=new Map;for(let i of n)i?.category_code&&(a.has(i.category_code)||a.set(i.category_code,[]),a.get(i.category_code).push(i));return{categories:t.map(i=>({...i,reasons:Array.isArray(i.reasons)&&i.reasons.length?i.reasons:a.get(i.code)||[]})).filter(i=>i.reasons.length)}},fn={},Eo=e=>fn[e]||=eo(e).then(o=>{let t=bo(o,e);if(!(e==="quick_error"?t?.reasons?.length:t?.categories?.length))throw new Error("empty-catalog");return t}).catch(async()=>{let o=(await _t())?.role,t=n=>n.allowed_roles.includes(o);return e==="quick_error"?{reasons:xt.filter(t)}:{categories:Ze.map(n=>({...n,reasons:n.reasons.filter(t)})).filter(n=>n.reasons.length)}}),wo=()=>{if(typeof document>"u"||!document.head?.append||document.querySelector?.('link[href^="/report-ui.css"]'))return;let e=document.createElement("link");e.rel="stylesheet",e.href="/report-ui.css",document.head.append(e)};qe=0;window.addEventListener("ai-legal:session-ended",()=>{qe+=1,le?.close(),le?.replaceChildren()});hn=()=>(wo(),le||(le=C("dialog","rui-dialog"),le.setAttribute("aria-labelledby","rui-title"),document.body.append(le),le.addEventListener("click",e=>{e.target===le&&le.close()}),le)),_o=(e,o,t)=>{let n=C("div","rui-chips");for(let a of o){let c=C("label","rui-chip"),i=Object.assign(document.createElement("input"),{type:"radio",name:e,value:a.code,checked:a.code===t});c.append(i,C("span","",a.name_vi)),n.append(c)}return n},Ge=(e,o,{hint:t,id:n}={})=>{let a=C("div","rui-field"),c=C("label","rui-label",e);c.htmlFor=n,o.id=n,a.append(c,o);let i=C("p","rui-error");return i.id=`${n}-error`,i.hidden=!0,o.setAttribute("aria-describedby",i.id),t&&a.append(C("p","rui-hint",t)),a.append(i),{wrap:a,label:c,error:i}},So=()=>{let e=Object.assign(document.createElement("input"),{type:"file",accept:mo.join(","),multiple:!0});return Ge("\u1EA2nh ch\u1EE5p m\xE0n h\xECnh (kh\xF4ng b\u1EAFt bu\u1ED9c)",e,{id:"rui-files",hint:"T\u1ED1i \u0111a 3 \u1EA3nh PNG, JPG ho\u1EB7c WEBP, m\u1ED7i \u1EA3nh t\u1ED1i \u0111a 5 MB."})},Ro=e=>{let o=[...e.files];return o.length>3?"Ch\u1EC9 \u0111\xEDnh k\xE8m t\u1ED1i \u0111a 3 \u1EA3nh.":o.some(t=>!mo.includes(t.type))?"Ch\u1EC9 nh\u1EADn \u1EA3nh PNG, JPG ho\u1EB7c WEBP.":o.some(t=>t.size>ln)?"M\u1ED7i \u1EA3nh t\u1ED1i \u0111a 5 MB.":""},Pe=(e,o)=>{e.error.textContent=o,e.error.hidden=!o},To=(e,o,t)=>{let n=e.details||[],a=!1;for(let c of n){let i=o[c.field];i&&(Pe(i,c.message),a=!0)}a||(t.textContent=e.status===429?"B\u1EA1n g\u1EEDi qu\xE1 nhi\u1EC1u b\xE1o c\xE1o, vui l\xF2ng th\u1EED l\u1EA1i sau \xEDt ph\xFAt.":e.backendMessage||"Ch\u01B0a g\u1EEDi \u0111\u01B0\u1EE3c, vui l\xF2ng th\u1EED l\u1EA1i.",t.hidden=!1)},Co=(e,o)=>{let t=hn(),n=C("form","rui-form");n.noValidate=!0;let a=C("div","rui-head"),c=C("h2","rui-title",e);c.id="rui-title";let i=C("button","rui-icon-button");i.type="button",i.setAttribute("aria-label","\u0110\xF3ng"),i.textContent="\xD7",i.addEventListener("click",()=>t.close()),a.append(c,i),n.append(a),o&&n.append(C("p","rui-sub",o));let l=C("p","rui-error rui-error--general");l.setAttribute("role","alert"),l.hidden=!0;let x=C("div","rui-actions"),h=C("button","rui-button","H\u1EE7y");h.type="button",h.addEventListener("click",()=>t.close());let v=C("button","rui-button rui-button--primary","G\u1EEDi");return v.type="submit",x.append(h,v),n.addEventListener("change",()=>n.querySelectorAll(".rui-error").forEach(m=>{m.hidden=!0})),t.replaceChildren(n),{box:t,form:n,general:l,actions:x,submit:v}},Lo=async e=>{let o=[];for(let t of e.files)o.push((await to(t)).attachment_id);return o},Ao=(e,o)=>{window.dispatchEvent(new Event("ai-legal:notifications-refresh"));let t=o==="quick_error"?"b\xE1o l\u1ED7i":"b\xE1o c\xE1o";St(e.duplicated?`L\u1ED7i n\xE0y \u0111\xE3 \u0111\u01B0\u1EE3c ghi nh\u1EADn \u1EDF b\xE1o c\xE1o #${e.code}. Ch\xFAng t\xF4i \u0111\xE3 c\u1ED9ng th\xEAm l\u1EA7n b\u1EA1n g\u1EB7p l\u1ED7i.`:`\u0110\xE3 g\u1EEDi ${t} #${e.code}. B\u1EA1n s\u1EBD nh\u1EADn th\xF4ng b\xE1o khi c\xF3 k\u1EBFt qu\u1EA3.`,{action:{label:"Xem b\xE1o c\xE1o",onClick:()=>{window.location.href=`/support?tab=mine&report=${encodeURIComponent(e.id)}`}}})};pn=e=>e?e.split(",").map(o=>o.trim()).filter(Boolean):void 0;document.addEventListener("click",e=>{let o=e.target.closest?.("[data-report]");if(!o||document.documentElement.dataset.canReport!=="true")return;e.preventDefault();let t=o.dataset,n={target_type:t.reportTargetType,target_id:t.reportTargetId};t.report==="ticket"?tt({...n,category:t.reportCategory,reasons:pn(t.reportReasons),heading:t.reportHeading}).catch(()=>{}):Be({...n,feature_code:t.reportFeature,action:t.reportAction,reason:t.reportReason}).catch(()=>{})});et="";window.addEventListener("ai-legal:api-error",e=>{if(document.documentElement.dataset.canReport!=="true")return;let o=e.detail,t=`${o.method} ${o.path} ${o.http_status}`;if(t===et)return;et=t,setTimeout(()=>{et===t&&(et="")},8e3);let n=o.http_status===0?"Kh\xF4ng k\u1EBFt n\u1ED1i \u0111\u01B0\u1EE3c m\xE1y ch\u1EE7.":o.error_message||"\u0110\xE3 c\xF3 l\u1ED7i khi x\u1EED l\xFD y\xEAu c\u1EA7u.";St(n,{tone:"error",duration:8e3,action:{label:"B\xE1o l\u1ED7i",onClick:()=>Be({error:o,reason:o.method==="GET"?"QE_CANNOT_LOAD":"QE_SAVE_FAILED"})}})});_t().then(e=>{["citizen","lawyer"].includes(e?.role)&&(document.documentElement.dataset.canReport="true",document.documentElement.dataset.reportRole=e.role,document.dispatchEvent(new Event("ai-legal:report-ready")))})});import{clearSession as mn,confirmLogout as gn,displayName as vn,fetchCurrentUser as xn,roleLabel as yn}from"/auth-api.js";var Io=()=>{let e=document.querySelector(".unav-links"),o=e?.querySelector(".is-active");!o||e.scrollWidth<=e.clientWidth||(e.scrollLeft=o.getBoundingClientRect().left-e.getBoundingClientRect().left+e.scrollLeft-(e.clientWidth-o.offsetWidth)/2)};Io();window.addEventListener("load",Io,{once:!0});var Po=e=>document.querySelector(`link[href="${e}"]`)?Promise.resolve():new Promise(o=>{let t=document.createElement("link");t.rel="stylesheet",t.href=e,t.onload=o,t.onerror=o,document.head.append(t)}),bn=()=>{try{return JSON.parse(sessionStorage.getItem("ai_legal_user")||"null")}catch{return null}},Mo="ai_legal_breadcrumbs",No=e=>{try{let o=JSON.parse(sessionStorage.getItem(Mo)||"[]");sessionStorage.setItem(Mo,JSON.stringify([...o,e.slice(0,60)].slice(-20)))}catch{}};No(`open ${location.pathname}`);var ot=null,nt=!1,Do=()=>(ot||(ot=Promise.all([Po("/report-ui.css"),Promise.resolve().then(()=>(Rt(),ko))]).then(([,e])=>(nt=!0,e)).catch(e=>{throw ot=null,e})),ot),He=e=>{["citizen","lawyer"].includes(e?.role)?(document.documentElement.dataset.canReport="true",document.documentElement.dataset.reportRole=e.role,document.dispatchEvent(new Event("ai-legal:report-ready"))):e===null&&(delete document.documentElement.dataset.canReport,delete document.documentElement.dataset.reportRole)},$e=bn();$e&&He($e);window.addEventListener("ai-legal:user-ready",e=>{He(e.detail),Ct()});window.addEventListener("ai-legal:session-ended",()=>He(null));document.addEventListener("click",e=>{if(!nt){let c=e.target.closest?.('button, a, [role="button"]'),i=(c?.getAttribute("aria-label")||c?.textContent||"").replace(/\s+/g," ").trim();i&&No(`click ${i}`)}let o=e.target.closest?.("[data-report]");if(!o||nt||document.documentElement.dataset.canReport!=="true")return;e.preventDefault();let t=o.dataset,n=c=>c?c.split(",").map(i=>i.trim()).filter(Boolean):void 0,a={target_type:t.reportTargetType,target_id:t.reportTargetId};Do().then(c=>t.report==="ticket"?c.openTicket({...a,category:t.reportCategory,reasons:n(t.reportReasons),heading:t.reportHeading}):c.openQuickError({...a,feature_code:t.reportFeature,action:t.reportAction,reason:t.reportReason})).catch(()=>{})},!0);window.addEventListener("ai-legal:api-error",e=>{if(nt||document.documentElement.dataset.canReport!=="true")return;let o=e.detail;Do().then(()=>{window.dispatchEvent(new CustomEvent("ai-legal:api-error",{detail:o}))}).catch(()=>{})});var ae=document.querySelector("[data-notification-bell]"),Tt=!1,Ve=null,rt=({openAfter:e=!1}={})=>!ae||Tt?Ve||Promise.resolve():(e&&(ae.dataset.openOnMount="true"),Ve||(Ve=Promise.all([Po("/notification-bell.css"),import("/notification-bell.js")]).then(()=>{Tt=!0}).catch(()=>{Ve=null})),Ve),En=()=>{if(!ae||ae.dataset.mounted||ae.dataset.placeholder)return;ae.dataset.placeholder="true";let e=document.createElement("button");e.type="button",e.className="nbell-button",e.setAttribute("aria-haspopup","true"),e.setAttribute("aria-expanded","false"),e.setAttribute("aria-label","Th\xF4ng b\xE1o"),e.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.5L4.5 15v1.5h15V15L18 12.5V9a6 6 0 0 0-6-6Zm-2 15.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';let o=document.createElement("span");o.className="nbell-badge",o.setAttribute("aria-hidden","true"),o.hidden=!0,e.append(o),e.addEventListener("pointerenter",()=>{rt({openAfter:!1})},{once:!0}),e.addEventListener("click",()=>{rt({openAfter:!0})},{once:!0}),ae.append(e),ae.hidden=!1},Oo=!1,Ct=()=>{if(!ae||Tt||(En(),Oo))return;Oo=!0;let e=()=>{typeof window.requestIdleCallback=="function"?window.requestIdleCallback(()=>{rt()},{timeout:2500}):window.setTimeout(()=>{rt()},1200)};document.readyState==="complete"?e():window.addEventListener("load",e,{once:!0})};$e&&ae&&Ct();var xe=document.querySelector("header.unav[data-public]");if(xe){let e=()=>{let a=xe.querySelector(".unav-brand");a&&(a.href="/dashboard");let c=xe.querySelector("[data-account-link]");c&&(c.href="/dashboard",c.title="V\u1EC1 trang qu\u1EA3n tr\u1ECB");let i=xe.querySelector(".unav-links");if(!i||i.dataset.roleNav==="admin")return;i.dataset.roleNav="admin";let l=new URLSearchParams(location.search).get("from"),x=l==="businessforms"||l==="business-form-templates"?"ho-so-ho-kinh-doanh":"ho-so-dat-dai";i.innerHTML=[["tong-quan","/dashboard","T\u1ED5ng quan"],["ho-so-dat-dai","/land-form-templates","H\u1ED3 s\u01A1 \u0111\u1EA5t \u0111ai"],["ho-so-ho-kinh-doanh","/business-form-templates","H\u1ED3 s\u01A1 h\u1ED9 kinh doanh"],["quan-ly-nguoi-dung","/user-management","Qu\u1EA3n l\xFD ng\u01B0\u1EDDi d\xF9ng"],["quan-ly-van-ban-luat","/admin-legal-documents","Qu\u1EA3n l\xFD v\u0103n b\u1EA3n lu\u1EADt"]].map(([h,v,m])=>`<a class="unav-link${h===x?" is-active":""}"${h===x?' aria-current="page"':""} data-path="${h}" href="${v}">${m}</a>`).join("")},o=new URLSearchParams(location.search).get("from");(o==="land-form-templates"||o==="landforms"||o==="land-forms"||o==="businessforms"||o==="business-form-templates")&&e();let t=a=>{a?.role==="admin"&&e();let c={name:vn(a),role:yn(a.role)};xe.querySelectorAll("[data-user-field]").forEach(i=>{i.textContent=c[i.dataset.userField]??""})};$e&&t($e);let n=await xn().catch(()=>null);n?(t(n),He(n),Ct(),xe.querySelector("[data-logout]").addEventListener("click",()=>gn(n))):(mn(),He(null),ae&&(ae.hidden=!0),xe.querySelector("[data-account-link]").hidden=!0,xe.querySelector("[data-logout]").hidden=!0,xe.querySelector(".unav-login").hidden=!1)}var We=matchMedia("(prefers-reduced-motion: reduce)"),Fo="pn-prev-active",at={get:e=>{try{return sessionStorage.getItem(e)}catch{return null}},set:(e,o)=>{try{sessionStorage.setItem(e,o)}catch{}}};function wn(e){let o=document.createElement("span");o.className="pill-nav__dot",o.setAttribute("aria-hidden","true");let t=[],n=0,a=0,c=0,i=0,l=0,x=()=>{t=[...e.querySelectorAll("a.unav-link")],t.forEach(f=>{if(f.querySelector(".pill-nav__face"))return;let A=f.textContent.trim();f.textContent="",f.insertAdjacentHTML("beforeend",'<span class="pill-nav__fill" aria-hidden="true"></span><span class="pill-nav__face"></span><span class="pill-nav__face-alt" aria-hidden="true"></span>'),f.querySelector(".pill-nav__face").textContent=A,f.querySelector(".pill-nav__face-alt").textContent=A,f.addEventListener("pointerenter",F=>{F.pointerType!=="touch"&&f.toggleAttribute("data-hover",!0)}),f.addEventListener("pointerleave",()=>f.removeAttribute("data-hover")),f.addEventListener("focus",()=>{f.matches(":focus-visible")&&f.toggleAttribute("data-hover",!0)}),f.addEventListener("blur",()=>f.removeAttribute("data-hover"))}),o.isConnected||e.append(o),h()},h=()=>t.forEach(f=>f.style.setProperty("--pn-fill",`${Math.ceil(2*Math.hypot(f.offsetWidth/2,f.offsetHeight))+2}px`)),v=f=>f.offsetLeft+f.offsetWidth/2,m=()=>t.find(f=>f.getAttribute("aria-current")==="page"||f.classList.contains("is-active")),S=()=>{let f=Math.min(Math.abs(a)/700,2.2);o.style.transform=`translate3d(${n.toFixed(2)}px,0,0) scaleX(${(1+f).toFixed(3)})`,o.style.opacity=c.toFixed(3)},E=f=>{i=0;let A=l?Math.min(.05,(f-l)/1e3):1/60;l=f;let F=m(),G=!1;if(F){let j=v(F),H=360,W=1-.5*.3,z=Math.ceil(A*240),J=A/z;for(let B=0;B<z;B++)a+=(-H*(n-j)-2*W*Math.sqrt(H)*a)*J,n+=a*J;c+=(1-c)*(1-Math.exp(-A/.1)),G=Math.abs(n-j)>.05||Math.abs(a)>.5||c<.999,G||(n=j,a=0,c=1)}S(),G&&(i=requestAnimationFrame(E))},L=()=>{i||(l=0,i=requestAnimationFrame(E))};x();let N=m();if(N){let f=t.find(A=>A.dataset.path===at.get(Fo));n=v(f&&!We.matches?f:N),c=f||We.matches?1:0,at.set(Fo,N.dataset.path||""),We.matches?(n=v(N),c=1,S()):L()}return new ResizeObserver(()=>{h();let f=m();f&&!i&&(n=v(f),S())}).observe(e),document.fonts?.ready.then(()=>{h();let f=m();f&&!i&&(n=v(f),S())}),new MutationObserver(()=>{(t.some(f=>!f.isConnected)||e.querySelector("a.unav-link:not(:has(.pill-nav__face))"))&&(x(),L())}).observe(e,{childList:!0}),e}var _n=e=>{We.matches||at.get("pn-intro")||(at.set("pn-intro","1"),document.querySelector(".unav-brand img")?.animate([{opacity:0,transform:"scale(.6)"},{opacity:1,transform:"scale(1)"}],{duration:700,easing:"cubic-bezier(.34,1.56,.64,1)",fill:"backwards"}),e.querySelectorAll("a.unav-link").forEach((o,t)=>o.animate([{opacity:0,transform:"translateX(-10px)"},{opacity:1,transform:"none"}],{duration:560,delay:200+t*50,easing:"cubic-bezier(.22,1,.36,1)",fill:"backwards"})))},Lt=document.querySelector(".unav-brand img");Lt?.closest("a")?.addEventListener("pointerenter",e=>{e.pointerType==="touch"||We.matches||Lt.getAnimations().length||Lt.animate([{transform:"rotate(0)"},{transform:"rotate(360deg)"}],{duration:900,easing:"cubic-bezier(.65,0,.25,1)"})});var At=document.querySelector(".unav-links");At&&(wn(At),_n(At));var Sn={focus:0,part:1,none:2},Rn={dots:0,dashes:.45,lines:1},Tn={depth:0,along:1,across:2},Cn=[0,.75,.35],Uo=[[0,0,0,0],[1.9,-4.6,-.08,2.4],[-1.05,2,.12,4.1]],Ln=[1,.5,.55],An=Math.PI/180,kn=1/(2*Math.tan(.56/2)),Ee=`#version 300 es
precision highp float;
`,Mn=`
uniform float uTime;
uniform float uTwist;
uniform float uRoll;
uniform float uWaves;
uniform float uWidth;
uniform float uRibbon;
uniform mat3 uOrient;
uniform float uScale;
uniform vec4 uPlace;
uniform float uVolume;

float hash11(float n) {
  return fract(sin(n * 91.3458) * 47453.5453);
}

vec3 centerLocal(float s) {
  float t = uTime;
  float ph = uPlace.w;
  float x = s * ${24 .toFixed(1)};
  float y = uWaves * (0.52 * sin(x * 0.43 + t * 0.31 + ph) + 0.26 * sin(x * 0.79 - t * 0.23 + 1.3 + ph * 0.7)) + uPlace.x + x * uPlace.z;
  float z = uWaves * 0.65 * sin(x * 0.33 + t * 0.19 + 0.7 + ph * 1.3) + uPlace.y;
  return vec3(x, y, z);
}

float twistAt(float s, float layer) {
  float x = s * ${24 .toFixed(1)};
  return uTwist * 0.483 * x + uRoll + uPlace.w * 0.6 + layer * uVolume * 0.42 + 0.5 * sin(x * 0.26 + uTime * 0.27 + uPlace.w);
}

vec3 ribbonPoint(float s, float v, float n, float layer, out vec3 normal) {
  vec3 c0 = centerLocal(s);
  vec3 c1 = centerLocal(s + 0.004);
  vec3 tangent = normalize(c1 - c0);
  vec3 up = vec3(0.0, 1.0, 0.0);
  vec3 n0 = normalize(up - tangent * dot(up, tangent));
  vec3 b0 = cross(tangent, n0);
  float th = twistAt(s, layer);
  vec3 across = cos(th) * n0 + sin(th) * b0;
  vec3 sheet = -sin(th) * n0 + cos(th) * b0;
  float halfWidth = uWidth * (0.78 + 0.22 * cos(s * 3.14159));
  vec3 local = c0 + across * v * halfWidth + sheet * (n + layer * uVolume * 0.16) * halfWidth;
  normal = uOrient * sheet;
  return uOrient * (local * uScale);
}
`,On=`${Ee}
${Mn}
uniform mat4 uViewProj;
uniform vec3 uEye;
uniform vec2 uViewport;
uniform float uDpr;
uniform float uFibers;
uniform float uDots;
uniform float uFlow;
uniform float uSize;
uniform float uFocus;
uniform float uDof;
uniform float uMaxCoc;
uniform float uFocal;
uniform float uIntro;
uniform vec4 uPulse;
uniform vec4 uHover;
uniform float uPart;
uniform float uDotLength;
uniform float uSparkle;
uniform float uDepthSpread;
uniform float uGain;
uniform float uTips;
uniform float uTint;
uniform float uGradient;
uniform float uFold;

out vec2 vLocal;
out float vRadius;
out float vSegment;
out vec3 vLight;
out float vTint;

vec3 project(vec3 world, out float depth) {
  vec4 clip = uViewProj * vec4(world, 1.0);
  depth = clip.w;
  vec2 ndc = clip.xy / clip.w;
  return vec3((ndc * 0.5 + 0.5) * uViewport, clip.w);
}

vec2 part(vec2 px) {
  if (uPart <= 0.0 || uHover.w <= 0.0) return px;
  vec2 away = px - uHover.xy;
  float dist = length(away);
  float radius = uHover.z;
  float push = uPart * uHover.w * radius * 0.55 * exp(-dist * dist / (radius * radius));
  return px + away / max(dist, 1e-3) * push * smoothstep(0.0, radius * 0.25, dist);
}

void main() {
  int perFiber = int(uDots);
  int fiber = gl_InstanceID / perFiber;
  int bead = gl_InstanceID - fiber * perFiber;
  float fi = float(fiber);
  float fk = float(bead);

  float seed = hash11(fi * 1.731 + uRibbon * 17.0);
  float s = fract((fk + uFlow + seed * uDots) / uDots) - 0.5;
  float sNext = s + 1.0 / uDots;
  float layer = mod(fi, 3.0) - 1.0;
  float slot = floor(fi / 3.0);
  float perLayer = max(floor(uFibers / 3.0), 1.0);
  float v = ((slot + 0.5) / perLayer) * 2.0 - 1.0 + (hash11(fi * 3.113 + 4.0) - 0.5) * (1.6 / perLayer) + layer * 0.12 / perLayer;
  float depthOffset = (hash11(fi * 7.919 + 2.0) - 0.5) * uDepthSpread * (0.35 + 6.0 * s * s);

  vec3 normal;
  vec3 world = ribbonPoint(s, v, depthOffset, layer, normal);
  vec3 nextNormal;
  vec3 nextWorld = ribbonPoint(sNext, v, depthOffset, layer, nextNormal);

  float depth;
  vec3 p0 = project(world, depth);
  float nextDepth;
  vec3 p1 = project(nextWorld, nextDepth);
  vec2 px = part(p0.xy);
  vec2 pxNext = part(p1.xy);

  float baseRadius = max(0.5 * uSize * uDpr * uFocal / max(depth, 0.1), 0.45);
  float coc = min(uDof * abs(1.0 - uFocus / max(depth, 0.1)) * uViewport.y * 0.035, uMaxCoc * uDpr);
  float radius = baseRadius + coc;
  float spill = max(10.0 * uDpr, baseRadius);
  float energy = pow(baseRadius / min(radius, spill), 1.25) * pow(min(1.0, spill / radius), 2.0);

  vec3 toEye = normalize(uEye - world);
  float facing = abs(dot(normalize(normal), toEye));
  float focalPx = uViewport.y * ${kn.toFixed(5)} / max(depth, 0.1);
  float widthPx = 2.0 * uWidth * uScale * focalPx;
  float stack = (widthPx * facing + 2.0 * baseRadius) / (widthPx + 2.0 * baseRadius);
  float spacingFace = length(nextWorld - world) * focalPx;
  float trail = (length(p1.xy - p0.xy) + 2.0 * baseRadius) / (spacingFace + 2.0 * baseRadius);
  float crowd = sqrt(clamp(stack * trail, 0.002, 1.0));
  float fold = pow(1.0 - facing, 6.0) * uFold;
  float endFade = smoothstep(0.5, 0.4, abs(s)) * smoothstep(1.6, 4.2, depth);
  float tipEnd = mix(0.6, 0.06 + 0.26 * hash11(fi * 9.137 + uPlace.w * 3.0), uTips);
  float tip = exp(-pow((s - tipEnd) / 0.0065, 2.0)) * uTips;
  endFade *= smoothstep(tipEnd + 0.003, tipEnd - 0.001, s);
  float appear = smoothstep(0.0, 0.12, uIntro * 1.3 - (s + 0.5) - seed * 0.12);
  float twinklePhase = hash11(fi * 13.7 + fk * 0.917 + uRibbon * 3.0);
  float twinkle = pow(max(sin(uTime * (1.2 + 2.6 * twinklePhase) * 3.0 + twinklePhase * 61.0), 0.0), 36.0) * uSparkle * (1.0 - 0.85 * uDotLength);
  float pulseGap = abs(s - uPulse.x) - uPulse.y * 0.42;
  float pulse = uPulse.z * exp(-pulseGap * pulseGap / 0.0018) * (abs(uPulse.w - uRibbon) < 0.5 ? 1.0 : 0.35);
  float strength = mix(0.45, 1.0, hash11(fi * 5.37 + 1.0)) * mix(1.0, 0.72, abs(layer) * uVolume);
  float intensity = energy * crowd * strength * endFade * appear * 0.8 * uGain * (1.0 + fold * 7.0 + twinkle * 5.0 + pulse * 4.0 + tip * 7.0);
  float highlight = clamp(fold * 0.55 + twinkle + pulse + tip, 0.0, 1.0);

  vec2 segment = (pxNext - px) * uDotLength;
  float segmentLength = length(segment);
  intensity *= mix(1.0, (2.0 * radius) / (segmentLength + 2.0 * radius) * 1.6, uDotLength);
  vec2 axis = segmentLength > 1e-3 ? segment / segmentLength : vec2(1.0, 0.0);
  vec2 perp = vec2(-axis.y, axis.x);
  vec2 corner = vec2(gl_VertexID == 1 || gl_VertexID == 3 ? 1.0 : 0.0, gl_VertexID >= 2 ? 1.0 : 0.0);
  float along = mix(-radius, segmentLength + radius, corner.x);
  float across = mix(-radius, radius, corner.y);
  vec2 position = px + axis * along + perp * across;

  vLocal = vec2(along, across);
  vRadius = radius;
  vSegment = segmentLength;
  vLight = vec3(intensity, highlight, coc / max(radius, 1e-3));
  float depthTint = clamp(uTint + smoothstep(uFocus, uFocus + 5.0, depth) * 0.5, 0.0, 1.0);
  vTint = uGradient < 0.5 ? depthTint : uGradient < 1.5 ? smoothstep(-0.42, 0.42, s) : clamp(v * 0.5 + 0.5, 0.0, 1.0);
  if (intensity < 0.0005) position = vec2(-1e4);
  gl_Position = vec4(position / uViewport * 2.0 - 1.0, 0.0, 1.0);
}`,In=`${Ee}
uniform mat4 uViewProj;
uniform vec2 uViewport;
uniform float uDpr;
uniform float uTime;
uniform float uSize;
uniform float uFocus;
uniform float uDof;
uniform float uMaxCoc;
uniform float uFocal;
uniform float uIntro;
uniform float uSparkle;
uniform float uScale;
uniform float uGradient;
uniform float uGain;

out vec2 vLocal;
out float vRadius;
out float vSegment;
out vec3 vLight;
out float vTint;

float hash11(float n) {
  return fract(sin(n * 91.3458) * 47453.5453);
}

void main() {
  float id = float(gl_InstanceID);
  vec3 seed = vec3(hash11(id * 1.37 + 0.3), hash11(id * 2.91 + 1.7), hash11(id * 4.17 + 2.9));
  vec3 box = vec3(9.0, 5.4, 6.0);
  vec3 p = (seed - 0.5) * box;
  p.z -= 0.6;
  p += 0.18 * vec3(sin(uTime * 0.21 + seed.x * 40.0), sin(uTime * 0.17 + seed.y * 40.0), sin(uTime * 0.13 + seed.z * 40.0));
  p *= mix(1.0, uScale, 0.5);
  vec4 clip = uViewProj * vec4(p, 1.0);
  float depth = clip.w;
  vec2 px = (clip.xy / clip.w * 0.5 + 0.5) * uViewport;
  float size = uSize * mix(0.5, 1.4, hash11(id * 7.7));
  float baseRadius = max(0.5 * size * uDpr * uFocal / max(depth, 0.1), 0.45);
  float coc = min(uDof * abs(1.0 - uFocus / max(depth, 0.1)) * uViewport.y * 0.035, uMaxCoc * uDpr * 1.6);
  float radius = baseRadius + coc;
  float spill = max(10.0 * uDpr, baseRadius);
  float energy = pow(baseRadius / min(radius, spill), 0.9) * pow(min(1.0, spill / radius), 2.0);
  float twinkle = pow(max(sin(uTime * (0.8 + 1.6 * seed.y) * 2.0 + seed.z * 50.0), 0.0), 8.0);
  float intensity = energy * (0.35 + 0.65 * twinkle) * mix(0.4, 1.0, seed.x) * smoothstep(0.3, 1.0, uIntro) * (depth > 0.2 ? 1.0 : 0.0);
  vec2 corner = vec2(gl_VertexID == 1 || gl_VertexID == 3 ? 1.0 : 0.0, gl_VertexID >= 2 ? 1.0 : 0.0) * 2.0 - 1.0;
  vec2 position = px + corner * radius;
  vLocal = corner * radius;
  vRadius = radius;
  vSegment = 0.0;
  vLight = vec3(intensity * 0.8 * uGain, 0.3 + 0.6 * twinkle * uSparkle, coc / max(radius, 1e-3));
  vTint = uGradient < 0.5 ? 0.45 + 0.55 * seed.y : seed.y;
  gl_Position = vec4(position / uViewport * 2.0 - 1.0, 0.0, 1.0);
}`,qo=`${Ee}
uniform vec3 uGlowColor;
uniform vec3 uLineColor;
uniform vec3 uSecondaryColor;
in vec2 vLocal;
in float vRadius;
in float vSegment;
in vec3 vLight;
in float vTint;
out vec4 outColor;
void main() {
  float along = clamp(vLocal.x, 0.0, vSegment);
  float d = length(vec2(vLocal.x - along, vLocal.y));
  float rho = d / max(vRadius, 1e-3);
  if (rho > 1.0) discard;
  float soft = clamp(2.6 / max(vRadius, 1e-3), 0.14, 1.0);
  float disk = 1.0 - smoothstep(1.0 - soft, 1.0, rho);
  float bokeh = disk * (0.94 + 0.08 * smoothstep(0.55, 0.95, rho));
  float core = exp(-rho * rho * 3.2);
  float shape = mix(core, bokeh, smoothstep(0.25, 0.7, vLight.z));
  vec3 color = mix(mix(uGlowColor, uSecondaryColor, vTint), uLineColor, vLight.y);
  outColor = vec4(color * shape * vLight.x, shape * vLight.x);
}`,it=`${Ee}
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`,Pn=`${Ee}
uniform sampler2D uSource;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
vec3 pick(vec2 uv) {
  vec3 c = texture(uSource, uv).rgb;
  float peak = max(max(c.r, c.g), c.b);
  return c * smoothstep(0.35, 1.2, peak);
}
void main() {
  vec2 o = uTexel;
  vec3 c = pick(vUv + vec2(-o.x, -o.y)) + pick(vUv + vec2(o.x, -o.y)) + pick(vUv + vec2(-o.x, o.y)) + pick(vUv + vec2(o.x, o.y));
  outColor = vec4(c * 0.25, 1.0);
}`,Nn=`${Ee}
uniform sampler2D uSource;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 o = uTexel;
  vec3 c = texture(uSource, vUv).rgb * 4.0;
  c += texture(uSource, vUv + vec2(-o.x, -o.y)).rgb;
  c += texture(uSource, vUv + vec2(o.x, -o.y)).rgb;
  c += texture(uSource, vUv + vec2(-o.x, o.y)).rgb;
  c += texture(uSource, vUv + vec2(o.x, o.y)).rgb;
  outColor = vec4(c / 8.0, 1.0);
}`,Dn=`${Ee}
uniform sampler2D uSource;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 o = uTexel;
  vec3 c = texture(uSource, vUv + vec2(-o.x * 2.0, 0.0)).rgb;
  c += texture(uSource, vUv + vec2(-o.x, o.y)).rgb * 2.0;
  c += texture(uSource, vUv + vec2(0.0, o.y * 2.0)).rgb;
  c += texture(uSource, vUv + vec2(o.x, o.y)).rgb * 2.0;
  c += texture(uSource, vUv + vec2(o.x * 2.0, 0.0)).rgb;
  c += texture(uSource, vUv + vec2(o.x, -o.y)).rgb * 2.0;
  c += texture(uSource, vUv + vec2(0.0, -o.y * 2.0)).rgb;
  c += texture(uSource, vUv + vec2(-o.x, -o.y)).rgb * 2.0;
  outColor = vec4(c / 12.0, 1.0);
}`,Fn=`${Ee}
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uGlow;
uniform float uBrightness;
uniform float uLightMode;
uniform float uGrain;
uniform float uVignette;
uniform float uFrame;
uniform vec2 uView;
uniform float uDpr;
in vec2 vUv;
out vec4 outColor;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float smoother(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

void main() {
  vec4 scene = texture(uScene, vUv);
  vec3 bloom = texture(uBloom, vUv).rgb;
  vec3 light = (scene.rgb + bloom * uGlow) * uBrightness;
  float reach = max(uVignette * 0.3, 1e-4);
  float mask = uVignette > 0.0 ? smoother(vUv.x / reach) * smoother((1.0 - vUv.x) / reach) * smoother(vUv.y / reach) * smoother((1.0 - vUv.y) / reach) : 1.0;
  vec2 cell = floor(vUv * uView / max(uDpr, 1.0));
  float grain = hash(cell + uFrame * 17.31) + hash(cell * 1.31 + uFrame * 3.7 + 9.1) - 1.0;
  if (uLightMode > 0.5) {
    float amount = scene.a * uBrightness;
    float ink = (1.0 - exp(-amount * 1.5)) * mask;
    ink = clamp(ink * (1.0 + grain * uGrain * 2.0), 0.0, 1.0);
    vec3 hue = clamp(scene.rgb / max(scene.a, 1e-4), 0.0, 1.0);
    vec3 tone = hue * mix(1.0, 0.72, clamp(amount * 0.35, 0.0, 1.0));
    outColor = vec4(tone * ink, ink);
    return;
  }
  vec3 color = (1.0 - exp(-light * 1.25)) * mask;
  float peak = max(color.r, max(color.g, color.b));
  color = max(color + grain * uGrain * (0.25 + 0.75 * sqrt(peak)), 0.0);
  outColor = vec4(color, max(color.r, max(color.g, color.b)));
}`,Un=["uTime","uTwist","uRoll","uWaves","uWidth","uRibbon","uOrient","uScale","uPlace","uVolume"],qn=[...Un,"uViewProj","uEye","uViewport","uDpr","uFibers","uDots","uFlow","uSize","uFocus","uDof","uMaxCoc","uFocal","uIntro","uPulse","uHover","uPart","uDotLength","uSparkle","uDepthSpread","uGain","uTips","uTint","uGradient","uFold","uGlowColor","uLineColor","uSecondaryColor"],Gn=["uViewProj","uViewport","uDpr","uTime","uSize","uFocus","uDof","uMaxCoc","uFocal","uIntro","uSparkle","uScale","uGradient","uGain","uGlowColor","uLineColor","uSecondaryColor"],kt=["uSource","uTexel"],Bn=["uScene","uBloom","uGlow","uBrightness","uLightMode","uGrain","uVignette","uFrame","uView","uDpr"],$=(e,o,t)=>Math.min(t,Math.max(o,e)),Go=(e,o,t)=>{let n=e.createShader(o);return n?(e.shaderSource(n,t),e.compileShader(n),e.getShaderParameter(n,e.COMPILE_STATUS)?n:(e.deleteShader(n),null)):null},Ne=(e,o,t,n)=>{let a=Go(e,e.VERTEX_SHADER,o),c=Go(e,e.FRAGMENT_SHADER,t),i=e.createProgram();if(!a||!c||!i)return null;if(e.attachShader(i,a),e.attachShader(i,c),e.linkProgram(i),e.deleteShader(a),e.deleteShader(c),!e.getProgramParameter(i,e.LINK_STATUS))return e.deleteProgram(i),null;let l={};for(let x of n)l[x]=e.getUniformLocation(i,x);return{program:i,uniforms:l}},Vn=(e,o,t,n)=>{let a=1/Math.tan(e/2),c=1/(t-n);return[a/o,0,0,0,0,a,0,0,0,0,(n+t)*c,-1,0,0,2*n*t*c,0]},Hn=(e,o)=>{let t=new Array(16);for(let n=0;n<4;n+=1)for(let a=0;a<4;a+=1)t[n*4+a]=e[a]*o[n*4]+e[4+a]*o[n*4+1]+e[8+a]*o[n*4+2]+e[12+a]*o[n*4+3];return t},$n=(e,o,t)=>{let n=Math.cos(e),a=Math.sin(e),c=Math.cos(o),i=Math.sin(o),l=Math.cos(t),x=Math.sin(t),h=[n,0,-a,0,1,0,a,0,n],v=[1,0,0,0,c,i,0,-i,c],m=[l,x,0,-x,l,0,0,0,1],S=(E,L)=>{let N=new Array(9);for(let f=0;f<3;f+=1)for(let A=0;A<3;A+=1)N[f*3+A]=E[A]*L[f*3]+E[3+A]*L[f*3+1]+E[6+A]*L[f*3+2];return N};return S(m,S(v,h))},Wn=(e,o)=>[e[0]*o[0]+e[3]*o[1]+e[6]*o[2],e[1]*o[0]+e[4]*o[1]+e[7]*o[2],e[2]*o[0]+e[5]*o[1]+e[8]*o[2]];function zn(e,o={}){let{glowColor:t="#8b5cf6",lineColor:n,secondaryColor:a,gradient:c="depth",speed:i=.5,scale:l=1,rotation:x=18,rollSpeed:h=.15,layers:v=3,waves:m=1,twist:S=1.2,threads:E=72,volume:L=.7,spread:N=1,density:f=1,thickness:A=1,flow:F=.4,fiberStyle:G="dots",tips:j=0,foldGlow:H=1,perspective:W=.65,depthOfField:z=.85,focusDepth:J=0,particles:B=.5,sparkle:X=.5,glow:Y=.8,brightness:Z=1,vignette:de=.3,grain:ee=.06,mouseInteraction:ie=!0,hoverEffect:we="focus",mouseStrength:M=1,pulseOnClick:se=!0,intro:_e=!0,lightMode:Se=!1,paused:fe=!1,dpr:Re}=o,w={current:{glowColor:String(t),lineColor:n?String(n):"",secondaryColor:a?String(a):"",gradient:Tn[c]??0,speed:Math.max(0,i),scale:$(l,.3,3),rotation:x*An,rollSpeed:h,layers:$(Math.round(v),1,3),waves:Math.max(0,m),twist:Math.max(0,S),threads:$(Math.round(E),6,180),volume:$(L,0,2),spread:$(N,.2,3),density:$(f,.2,3),thickness:$(A,.2,4),flow:F,dotLength:Rn[G]??0,tips:$(j,0,1),foldGlow:$(H,0,3),perspective:$(W,0,1),depthOfField:$(z,0,2),focusDepth:$(J,-1,1),particles:$(B,0,2),sparkle:$(X,0,2),glow:Math.max(0,Y),brightness:Math.max(0,Z),vignette:$(de,0,1),grain:Math.max(0,ee),mouseInteraction:ie,hover:Sn[we]??0,mouseStrength:Math.max(0,M),pulseOnClick:se,intro:_e,lightMode:Se,paused:fe,dpr:Re}},te={current:null},oe={current:document.createElement("div")},ce={current:document.createElement("canvas")};oe.current.className="ghost-fibers-container",ce.current.className="ghost-fibers-canvas",ce.current.setAttribute("aria-hidden","true"),oe.current.append(ce.current),e.append(oe.current);let P=(()=>{let he=oe.current,U=ce.current,r=U?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!he||!U||!r)return()=>{};let pe=!!r.getExtension("EXT_color_buffer_float"),Te=Ne(r,On,qo,qn),Ye=Ne(r,In,qo,Gn),st=Ne(r,it,Pn,kt),ct=Ne(r,it,Nn,kt),lt=Ne(r,it,Dn,kt),Ke=Ne(r,it,Fn,Bn);if(!Te||!Ye||!st||!ct||!lt||!Ke)return()=>{};let Wo=pe?r.RGBA16F:r.RGBA8,Ut=()=>({texture:null,framebuffer:r.createFramebuffer(),width:0,height:0}),qt=(s,d,p)=>{if(s.texture&&s.width===d&&s.height===p)return;s.texture&&r.deleteTexture(s.texture);let g=r.createTexture();r.bindTexture(r.TEXTURE_2D,g),r.texStorage2D(r.TEXTURE_2D,1,Wo,d,p),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),r.bindFramebuffer(r.FRAMEBUFFER,s.framebuffer),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,g,0),s.texture=g,s.width=d,s.height=p},be=Ut(),ne=Array.from({length:5},Ut),ut=r.createVertexArray(),dt=document.createElement("canvas");dt.width=1,dt.height=1;let ke=dt.getContext("2d",{willReadFrequently:!0}),Fe=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,u={time:0,roll:0,flow:0,frame:0,intro:w.current.intro&&!Fe?0:2.6,width:1,height:1,fit:1,colorKey:"",glow:[.55,.36,.96],line:[1,.85,.98],secondary:[.44,.29,.77],pointer:{x:0,y:0,inside:!1},hover:{x:0,y:0,presence:0,placed:!1},look:{x:0,y:0,vx:0,vy:0},focus:7.5+w.current.focusDepth*3,pulse:{s:0,age:9,strength:0,ribbon:0},camera:null},Me=0,Oe=0,Qe=!0,ft=!0,ht=(s,d)=>{if(!ke||!s)return d;let p=/^[0-9a-f]{3,8}$/i.test(s)?`#${s}`:s;ke.clearRect(0,0,1,1),ke.fillStyle="#000000",ke.fillStyle=p,ke.fillRect(0,0,1,1);let[g,I,R]=ke.getImageData(0,0,1,1).data;return[g/255,I/255,R/255]},zo=s=>{let d=`${s.glowColor}|${s.lineColor}|${s.secondaryColor}|${s.lightMode}`;d!==u.colorKey&&(u.colorKey=d,u.glow=ht(s.glowColor,[.55,.36,.96]),u.secondary=s.secondaryColor?ht(s.secondaryColor,u.glow):u.glow.map(p=>p*.8),s.lineColor?u.line=ht(s.lineColor,u.glow):u.line=s.lightMode?u.glow:u.glow.map(p=>p+(1-p)*.72))},Xo=(s,d,p,g)=>{let I=Uo[p],R=I[3],k=s*24,q=g*(.52*Math.sin(k*.43+d*.31+R)+.26*Math.sin(k*.79-d*.23+1.3+R*.7))+I[0]+k*I[2],re=g*.65*Math.sin(k*.33+d*.19+.7+R*1.3)+I[1];return[k,q,re]},jo=s=>{let d=u.width/Math.max(u.height,1),p=[0,0,7.5],g=Vn(.56,d,.1,60),I=[1,0,0,0,0,1,0,0,0,0,1,0,-p[0],-p[1],-p[2],1],R=$n(s.perspective*.85+u.look.x*.22,.12-u.look.y*.14,s.rotation);return{eye:p,viewProj:Hn(g,I),orient:R}},Yo=(s,d)=>{let p=s.viewProj,g=p[0]*d[0]+p[4]*d[1]+p[8]*d[2]+p[12],I=p[1]*d[0]+p[5]*d[1]+p[9]*d[2]+p[13],R=p[3]*d[0]+p[7]*d[1]+p[11]*d[2]+p[15];return{x:(g/R*.5+.5)*u.width,y:(.5-I/R*.5)*u.height,depth:R}},Gt=(s,d,p)=>{let g=u.camera;if(!g)return null;let I=null;for(let R=0;R<s.layers;R+=1)for(let k=0;k<=96;k+=1){let q=k/96-.5,re=Xo(q,u.time,R,s.waves).map(K=>K*s.scale*u.fit),b=Wn(g.orient,re),me=Yo(g,b),ge=Math.hypot(me.x-d,me.y-p);(!I||ge<I.gap)&&(I={gap:ge,s:q,ribbon:R,depth:me.depth})}return I},Bt=()=>{let s=w.current,d=Math.max(1,he.clientWidth),p=Math.max(1,he.clientHeight),g=Math.min(s.dpr||window.devicePixelRatio||1,2),I=Math.max(d,p)*g,R=I>2400?g*2400/I:g,k=Math.max(1,Math.round(d*R)),q=Math.max(1,Math.round(p*R));(U.width!==k||U.height!==q)&&(U.width=k,U.height=q),u.width=d,u.height=p,u.fit=$(d/p/1.5,.6,1),mt()},pt=(s,d,p,g)=>{r.bindFramebuffer(r.FRAMEBUFFER,d.framebuffer),r.viewport(0,0,d.width,d.height),r.useProgram(s.program),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,p.texture),r.uniform1i(s.uniforms.uSource,0),r.uniform2f(s.uniforms.uTexel,g[0],g[1]),r.drawArrays(r.TRIANGLES,0,3)},mt=()=>{let s=w.current;zo(s);let d=jo(s);u.camera=d;let p=U.height/Math.max(u.height,1),g=s.paused||Fe?1:$(u.intro/2.6,0,1),I=1-(1-g)*(1-g)*(1-g);qt(be,U.width,U.height),r.bindVertexArray(ut),r.bindFramebuffer(r.FRAMEBUFFER,be.framebuffer),r.viewport(0,0,U.width,U.height),r.clearColor(0,0,0,0),r.clear(r.COLOR_BUFFER_BIT),r.enable(r.BLEND),r.blendFunc(r.ONE,r.ONE);let R=Math.round(260*s.density),k=22*$(Math.sqrt(56e3/(s.threads*R*s.layers)),.45,1),q=Math.max(.8*s.thickness,.45)**2/.64,re=Math.pow(s.threads/72*s.density*q,-.75);r.useProgram(Te.program);let b=Te.uniforms;r.uniform1f(b.uTime,u.time),r.uniform1f(b.uTwist,s.twist),r.uniform1f(b.uRoll,u.roll),r.uniform1f(b.uWaves,s.waves),r.uniform1f(b.uWidth,.62*s.spread),r.uniformMatrix3fv(b.uOrient,!1,d.orient),r.uniform1f(b.uScale,s.scale*u.fit),r.uniformMatrix4fv(b.uViewProj,!1,d.viewProj),r.uniform3f(b.uEye,d.eye[0],d.eye[1],d.eye[2]),r.uniform2f(b.uViewport,U.width,U.height),r.uniform1f(b.uDpr,p),r.uniform1f(b.uFibers,s.threads),r.uniform1f(b.uDots,R),r.uniform1f(b.uFlow,u.flow),r.uniform1f(b.uSize,1.6*s.thickness),r.uniform1f(b.uFocus,u.focus),r.uniform1f(b.uDof,s.depthOfField),r.uniform1f(b.uMaxCoc,k),r.uniform1f(b.uFocal,7.5),r.uniform1f(b.uIntro,I),r.uniform4f(b.uPulse,u.pulse.s,u.pulse.age,u.pulse.strength,u.pulse.ribbon),r.uniform4f(b.uHover,u.hover.x*p,(u.height-u.hover.y)*p,140*p,u.hover.presence*s.mouseStrength),r.uniform1f(b.uPart,s.hover===1?1:0),r.uniform1f(b.uDotLength,s.dotLength),r.uniform1f(b.uSparkle,s.sparkle),r.uniform1f(b.uDepthSpread,.12),r.uniform1f(b.uVolume,s.volume),r.uniform3f(b.uGlowColor,u.glow[0],u.glow[1],u.glow[2]),r.uniform3f(b.uLineColor,u.line[0],u.line[1],u.line[2]),r.uniform3f(b.uSecondaryColor,u.secondary[0],u.secondary[1],u.secondary[2]),r.uniform1f(b.uTips,s.tips),r.uniform1f(b.uGradient,s.gradient),r.uniform1f(b.uFold,s.foldGlow);for(let y=0;y<s.layers;y+=1){let ve=Uo[y];r.uniform1f(b.uRibbon,y),r.uniform4f(b.uPlace,ve[0],ve[1],ve[2],ve[3]),r.uniform1f(b.uGain,Ln[y]*re),r.uniform1f(b.uTint,Cn[y]),r.drawArraysInstanced(r.TRIANGLE_STRIP,0,4,s.threads*R)}let me=Math.round(420*s.particles);if(me>0){r.useProgram(Ye.program);let y=Ye.uniforms;r.uniformMatrix4fv(y.uViewProj,!1,d.viewProj),r.uniform2f(y.uViewport,U.width,U.height),r.uniform1f(y.uDpr,p),r.uniform1f(y.uTime,u.time),r.uniform1f(y.uSize,2.2*s.thickness),r.uniform1f(y.uFocus,u.focus),r.uniform1f(y.uDof,s.depthOfField),r.uniform1f(y.uMaxCoc,22),r.uniform1f(y.uFocal,7.5),r.uniform1f(y.uIntro,I),r.uniform1f(y.uSparkle,s.sparkle),r.uniform1f(y.uScale,s.scale*u.fit),r.uniform1f(y.uGradient,s.gradient),r.uniform1f(y.uGain,1/s.thickness),r.uniform3f(y.uGlowColor,u.glow[0],u.glow[1],u.glow[2]),r.uniform3f(y.uLineColor,u.line[0],u.line[1],u.line[2]),r.uniform3f(y.uSecondaryColor,u.secondary[0],u.secondary[1],u.secondary[2]),r.drawArraysInstanced(r.TRIANGLE_STRIP,0,4,me)}r.disable(r.BLEND);let ge=s.glow>.001&&!s.lightMode;if(r.bindVertexArray(ut),ge){ne.forEach((y,ve)=>{qt(y,Math.max(1,Math.round(U.width/2**(ve+1))),Math.max(1,Math.round(U.height/2**(ve+1))))}),pt(st,ne[0],be,[.5/be.width,.5/be.height]);for(let y=1;y<5;y+=1)pt(ct,ne[y],ne[y-1],[1/ne[y-1].width,1/ne[y-1].height]);r.enable(r.BLEND),r.blendFunc(r.ONE,r.ONE);for(let y=4;y>0;y-=1)pt(lt,ne[y-1],ne[y],[.5/ne[y].width,.5/ne[y].height]);r.disable(r.BLEND)}r.bindFramebuffer(r.FRAMEBUFFER,null),r.viewport(0,0,U.width,U.height),r.clearColor(0,0,0,0),r.clear(r.COLOR_BUFFER_BIT),r.useProgram(Ke.program);let K=Ke.uniforms;r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,be.texture),r.activeTexture(r.TEXTURE1),r.bindTexture(r.TEXTURE_2D,ge?ne[0].texture:be.texture),r.uniform1i(K.uScene,0),r.uniform1i(K.uBloom,1),r.uniform1f(K.uGlow,ge?s.glow:0),r.uniform1f(K.uBrightness,s.brightness),r.uniform1f(K.uLightMode,s.lightMode?1:0),r.uniform1f(K.uGrain,s.grain),r.uniform1f(K.uVignette,s.vignette),r.uniform1f(K.uFrame,u.frame%977),r.uniform2f(K.uView,U.width,U.height),r.uniform1f(K.uDpr,p),r.drawArrays(r.TRIANGLES,0,3),r.activeTexture(r.TEXTURE1),r.bindTexture(r.TEXTURE_2D,null),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,null),r.bindVertexArray(null)},Vt=s=>{if(Me=0,!ft||!Qe||document.hidden)return;let d=w.current,p=Oe?(s-Oe)/1e3:1/60,g=Math.min(.05,p);Oe=s;let I=!d.paused&&!Fe;I?(u.frame+=1,u.time+=g*d.speed,u.roll+=g*d.speed*d.rollSpeed,u.flow+=g*d.flow*12,u.intro+=Math.min(p,1)):u.intro<2.6&&(u.intro=2.6),u.pulse.age+=g,u.pulse.strength=Math.max(0,1-u.pulse.age/1.8)**2;let{pointer:R,hover:k,look:q}=u,re=d.mouseInteraction&&R.inside&&!Fe;re&&!k.placed&&(k.x=R.x,k.y=R.y,k.placed=!0),k.x+=(R.x-k.x)*(1-Math.exp(-g/.08)),k.y+=(R.y-k.y)*(1-Math.exp(-g/.08));let b=re?1:0;k.presence+=(b-k.presence)*(1-Math.exp(-g/(b>k.presence?.3:.6))),!re&&k.presence<.001&&(k.placed=!1);let me=re?(R.x/u.width-.5)*.5:0,ge=re?(.5-R.y/u.height)*.5:0;q.vx+=(30*(me-q.x)-11*q.vx)*g,q.vy+=(30*(ge-q.y)-11*q.vy)*g,q.x+=q.vx*g,q.y+=q.vy*g;let K=7.5+d.focusDepth*3,y=K;if(re&&d.hover===0){let Yt=Gt(d,k.x,k.y);Yt&&(y=K+(Yt.depth-K)*k.presence*Math.min(1,d.mouseStrength))}u.focus+=(y-u.focus)*(1-Math.exp(-g/.35)),mt();let ve=Math.abs(b-k.presence)>.002||Math.abs(me-q.x)>2e-4||Math.abs(ge-q.y)>2e-4||Math.abs(y-u.focus)>.001||u.pulse.strength>.001;I||ve?Me=requestAnimationFrame(Vt):Oe=0},Ce=()=>{!Me&&ft&&Qe&&!document.hidden&&(Me=requestAnimationFrame(Vt))},Ht=s=>{let d=he.getBoundingClientRect(),p=s.clientX-d.left,g=s.clientY-d.top;u.pointer.x=p,u.pointer.y=g,u.pointer.inside=p>=0&&g>=0&&p<=d.width&&g<=d.height,Ce()},$t=s=>{let d=w.current;if(!d.mouseInteraction||!d.pulseOnClick||s.button!==0||Fe||s.target instanceof Element&&s.target.closest('a, button, input, textarea, select, label, [role="button"]'))return;let p=he.getBoundingClientRect(),g=s.clientX-p.left,I=s.clientY-p.top;if(g<0||I<0||g>p.width||I>p.height)return;let R=Gt(d,g,I);R&&(u.pulse={s:R.s,age:0,strength:1,ribbon:R.ribbon}),Ce()},Wt=()=>{u.pointer.inside=!1,Ce()},zt=()=>{Oe=0,Ce()},Xt=new ResizeObserver(Bt);Xt.observe(he);let jt=new IntersectionObserver(s=>{Qe=s.some(d=>d.isIntersecting),Qe&&(Oe=0,Ce())});return jt.observe(he),window.addEventListener("pointermove",Ht,{passive:!0}),window.addEventListener("pointerdown",$t),document.documentElement.addEventListener("pointerleave",Wt),document.addEventListener("visibilitychange",zt),Bt(),Ce(),te.current=()=>{Me||mt(),Ce()},()=>{ft=!1,cancelAnimationFrame(Me),te.current=null,Xt.disconnect(),jt.disconnect(),window.removeEventListener("pointermove",Ht),window.removeEventListener("pointerdown",$t),document.documentElement.removeEventListener("pointerleave",Wt),document.removeEventListener("visibilitychange",zt),r.deleteVertexArray(ut),[be,...ne].forEach(s=>{s.texture&&r.deleteTexture(s.texture),r.deleteFramebuffer(s.framebuffer)}),[Te,Ye,st,ct,lt,Ke].forEach(s=>r.deleteProgram(s.program))}})();return()=>{P(),oe.current.remove()}}var ze=document.querySelector(".unav-top"),Xn=!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData&&!(typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=2);if(ze&&Xn&&!ze.querySelector(".unav-fibers")){let e=()=>{if(!ze.isConnected||ze.querySelector(".unav-fibers"))return;let t=document.createElement("div");t.className="unav-fibers",t.setAttribute("aria-hidden","true"),ze.prepend(t);let n=!0;try{n=!sessionStorage.getItem("gf-intro"),sessionStorage.setItem("gf-intro","1")}catch{}zn(t,{glowColor:"#ff9a8f",secondaryColor:"#e0525a",lineColor:"#fff1ec",gradient:"along",layers:2,threads:44,density:.7,thickness:.9,scale:1,rotation:4,perspective:.55,waves:.8,twist:.9,speed:.28,flow:.25,rollSpeed:.1,depthOfField:.6,particles:.15,sparkle:.35,glow:.55,brightness:1,vignette:.3,grain:.03,hoverEffect:"focus",mouseStrength:.8,pulseOnClick:!1,intro:n})},o=()=>"requestIdleCallback"in window?requestIdleCallback(e,{timeout:2500}):setTimeout(e,600);document.readyState==="complete"?o():window.addEventListener("load",o,{once:!0})}var jn=`#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`,Yn=`#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uPixel;
uniform float uTime;
uniform float uLines;
uniform float uWidth;
uniform float uGlow;
uniform float uBrightness;
uniform float uHighlight;
uniform float uHighlightWidth;
uniform float uWarp;
uniform float uScale;
uniform float uRotation;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform float uCycle;
uniform float uEdge;
uniform vec4 uMouse;
uniform vec4 uRipples[4];
uniform float uReveal;
uniform float uLight;
uniform float uOpacity;
out vec4 fragColor;

vec2 rotate(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), w.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), w.x), w.y);
}

float smootherstep(float edge0, float edge1, float x) {
  float t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

float bend(vec2 p, float t) {
  vec2 q = p * 2.0 / uScale;
  float w = 0.6 * sin(q.x * 0.55 + t * 0.4 + 0.6 * sin(q.y * 0.9 - t * 0.28));
  w += 0.21 * sin(q.x * 1.3 - t * 0.33 + q.y * 0.8 + 1.3);
  w += 0.12 * sin(q.y * 2.3 + q.x * 0.9 - t * 0.37 + 0.4);
  return w * uWarp * uScale * 0.46;
}

float river(vec2 p, float y, float t) {
  float drift = 0.7 * (0.18 * sin(p.x * 1.6 - t * 0.33 + 0.7) + 0.1 * sin(p.x * 3.1 + t * 0.21));
  float center = 0.5 * (0.2 * sin(t * 0.17) + 0.08 * sin(t * 0.29 + 1.3));
  float width = 0.13 * uHighlightWidth;
  float near = (y - center - drift) / width;
  float far = (y + 0.22 * sin(t * 0.13 + 2.0) - drift * 0.6 + 0.3) / (width * 0.55);
  return max(exp(-near * near), exp(-far * far) * 0.7);
}

vec3 palette(float x) {
  x = fract(x) * 3.0;
  if (x < 1.0) return mix(uColor1, uColor2, smoothstep(0.0, 1.0, x));
  if (x < 2.0) return mix(uColor2, uColor3, smoothstep(1.0, 2.0, x));
  return mix(uColor3, uColor1, smoothstep(2.0, 3.0, x));
}

void main() {
  float aspect = uResolution.x / uResolution.y;
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 p = rotate((gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y, uRotation);
  float t = uTime;

  vec2 mouse = rotate(uMouse.xy, uRotation);
  vec2 toMouse = p - mouse;
  float lens = exp(-dot(toMouse, toMouse) / (uMouse.w * uMouse.w));
  p.y -= (p.y - mouse.y) * lens * uMouse.z;

  float ring = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 ripple = uRipples[i];
    if (ripple.w <= 0.0) continue;
    float x = (length(p - rotate(ripple.xy, uRotation)) - ripple.z * 0.6) / 0.08;
    float fade = exp(-ripple.z * 1.3) * smoothstep(0.0, 0.12, ripple.z);
    float bump = exp(-x * x);
    p.y -= x * bump * 0.07 * fade;
    ring += bump * fade;
  }

  float w = bend(p, t);
  float y = p.y + w;
  float phi = y * uLines;
  float fw = max(fwidth(phi), 1e-5);
  float crowd = smoothstep(0.18, 0.5, fw);

  float fold = smoothstep(1.3, 2.2, fw * uResolution.y / uLines);
  float shimmer = mix(1.0, smoothstep(0.15, 0.85, noise(vec2(y * 1.6 + t * 0.07, p.x * 0.55 - t * 0.22))), 0.5);
  float lit = max(river(p, y, t), fold * 0.9) * shimmer;
  float light = mix(1.0, 0.07 + 0.93 * lit, uHighlight);
  light += (1.0 - light) * min(lens * step(0.0001, uMouse.z) * 0.9 + ring * 0.6, 1.0);

  float dist = abs(fract(phi + 0.5) - 0.5) / fw;
  float width = uWidth * uPixel * (1.0 + mix(1.5, 0.6, uLight) * lit * uHighlight);
  float cover = clamp(min(dist + width * 0.5, 0.5) - max(dist - width * 0.5, -0.5), 0.0, 1.0);
  cover = mix(cover, min(width * fw, 1.0), crowd);
  float halo = exp(-dist / (2.2 * uPixel)) * (1.0 - crowd) * uGlow;
  float thread = mix(1.0, 0.55 + 0.45 * hash(vec2(floor(phi + 0.5), 7.3)), 0.45 * (1.0 - crowd));

  float span = 0.5 * sqrt(aspect * aspect + 1.0);
  float sweep = -span + (2.0 * span + 0.6) * uReveal;
  float reveal = 1.0 - smoothstep(sweep - 0.6, sweep, p.x);

  float edge = 1.0;
  if (uEdge > 0.0) {
    float ex = min(uv.x, 1.0 - uv.x) * aspect;
    float ey = min(uv.y, 1.0 - uv.y);
    edge = smootherstep(0.0, uEdge * 0.5, ex) * smootherstep(0.0, uEdge * 0.5, ey);
  }

  vec3 tint = palette(y * 0.3 + p.x * 0.2 + uCycle);
  float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;

  if (uLight > 0.5) {
    float low = min(tint.r, min(tint.g, tint.b));
    float chroma = max(tint.r, max(tint.g, tint.b)) - low;
    vec3 hue = (tint - low) / max(chroma, 1e-3);
    vec3 ink = mix(vec3(0.08), hue * 0.56 + 0.06, smoothstep(0.04, 0.2, chroma));
    float alpha = (cover + halo * 0.35) * thread * light * uBrightness * reveal * edge * 0.78 * uOpacity;
    alpha = clamp(alpha + grain, 0.0, 1.0);
    fragColor = vec4(ink * alpha, alpha);
    return;
  }

  float strength = (cover + halo) * thread * light * uBrightness * reveal * edge;
  vec3 color = clamp(tint * strength * uOpacity, 0.0, 1.0);
  float alpha = max(color.r, max(color.g, color.b));
  color = clamp(color + grain, 0.0, 1.0);
  fragColor = vec4(min(color, vec3(alpha)), alpha);
}`,ue=(e,o,t)=>Math.min(t,Math.max(o,e)),Mt=e=>{let o=String(e||"").trim(),t=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(o);if(t){let n=t[1].length===3?t[1].replace(/./g,a=>a+a):t[1];return[0,2,4].map(a=>parseInt(n.slice(a,a+2),16)/255)}return[1,1,1]},Bo=(e,o,t)=>{let n=e.createShader(o);return n?(e.shaderSource(n,t),e.compileShader(n),e.getShaderParameter(n,e.COMPILE_STATUS)?n:(console.error(e.getShaderInfoLog(n)),e.deleteShader(n),null)):null},Kn=e=>{let o=Bo(e,e.VERTEX_SHADER,jn),t=Bo(e,e.FRAGMENT_SHADER,Yn),n=o&&t?e.createProgram():null;if(!o||!t||!n)return o&&e.deleteShader(o),t&&e.deleteShader(t),null;if(e.attachShader(n,o),e.attachShader(n,t),e.linkProgram(n),e.deleteShader(o),e.deleteShader(t),!e.getProgramParameter(n,e.LINK_STATUS))return console.error(e.getProgramInfoLog(n)),e.deleteProgram(n),null;let a={},c=e.getProgramParameter(n,e.ACTIVE_UNIFORMS);for(let i=0;i<c;i++){let l=e.getActiveUniform(n,i);l&&(a[l.name.replace(/\[0\]$/,"")]=e.getUniformLocation(n,l.name))}return{program:n,uniforms:a}},Qn={color1:"#ffffff",color2:"#ffffff",color3:"#ffffff",colorCycleSpeed:1,speed:.3,lineCount:72,lineWidth:1.3,glow:.6,brightness:1,highlight:1,highlightWidth:1,warpIntensity:1,warpScale:1,rotation:-33,edgeFade:0,enableMouseInteraction:!0,mouseInfluence:2,clickRipple:!0,intro:!0,lightMode:!1,opacity:1,maxDevicePixelRatio:2},Jn=e=>({color1:Mt(e.color1),color2:Mt(e.color2),color3:Mt(e.color3),cycleSpeed:e.colorCycleSpeed,speed:Math.max(0,e.speed),lines:ue(e.lineCount,2,400),width:ue(e.lineWidth,.25,12),glow:Math.max(0,e.glow),brightness:Math.max(0,e.brightness),highlight:ue(e.highlight,0,1),highlightWidth:ue(e.highlightWidth,.2,5),warp:ue(e.warpIntensity,0,3),scale:ue(e.warpScale,.2,4),rotation:e.rotation*Math.PI/180,edge:ue(e.edgeFade,0,1),mouse:e.enableMouseInteraction,influence:ue(e.mouseInfluence,0,3),clickRipple:e.clickRipple,intro:e.intro,light:e.lightMode,opacity:ue(e.opacity,0,1),maxRatio:ue(e.maxDevicePixelRatio,.5,3)});function Zn(e,o={}){let t=Jn({...Qn,...o}),n=document.createElement("canvas");n.className="line-waves__canvas",n.setAttribute("aria-hidden","true"),e.classList.add("line-waves"),e.appendChild(n);let a=()=>{},c=i=>{let l=n.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"low-power"}),x=l?Kn(l):null;if(!l||!x){n.remove();return}let h=window.matchMedia("(prefers-reduced-motion: reduce)").matches,v=l.createVertexArray(),m={width:1,height:1,ratio:1},S={x:0,y:0,inside:!1},E={x:0,y:0,presence:0,ready:!1},L=[],N=new Float32Array(16),f=Math.random()*60,A=0,F=t.intro&&!h&&i===0?0:1,G=0,j=0,H=!1,W=document.visibilityState!=="hidden",z=!1,J=!0,B=()=>{let O=e.getBoundingClientRect(),w=Math.max(1,O.width),te=Math.max(1,O.height),oe=Math.min(window.devicePixelRatio||1,t.maxRatio,Math.sqrt(24e5/(w*te))),ce=Math.max(1,Math.round(w*oe)),P=Math.max(1,Math.round(te*oe));(n.width!==ce||n.height!==P)&&(n.width=ce,n.height=P),m.width=w,m.height=te,m.ratio=ce/w},X=(O,w)=>[(O-m.width/2)/m.height,(m.height/2-w)/m.height],Y=O=>{if(G=0,J&&(J=!1,B()),z)return;let w=ue((O-j)/1e3||0,0,.05);j=Math.max(j,O),h||(f+=w*t.speed*2.5,A+=w*t.speed*t.cycleSpeed*.05),F<1&&(F=Math.min(1,F+w/1.8));let te=t.mouse&&S.inside&&!h;if(te){let[r,pe]=X(S.x,S.y);E.ready||(E.x=r,E.y=pe,E.ready=!0);let Te=1-Math.exp(-w*10);E.x+=(r-E.x)*Te,E.y+=(pe-E.y)*Te}let oe=te?1:0;E.presence+=(oe-E.presence)*(1-Math.exp(-w*5)),E.presence<.002&&!te&&(E.ready=!1);for(let r=L.length-1;r>=0;r--)L[r].age+=w,L[r].age>2.6&&L.splice(r,1);N.fill(0),L.forEach((r,pe)=>{N[pe*4]=r.x,N[pe*4+1]=r.y,N[pe*4+2]=r.age,N[pe*4+3]=1});let ce=1-Math.pow(1-F,3);l.viewport(0,0,n.width,n.height),l.useProgram(x.program),l.bindVertexArray(v);let P=x.uniforms;l.uniform2f(P.uResolution,n.width,n.height),l.uniform1f(P.uPixel,m.ratio),l.uniform1f(P.uTime,f),l.uniform1f(P.uLines,t.lines),l.uniform1f(P.uWidth,t.width),l.uniform1f(P.uGlow,t.glow),l.uniform1f(P.uBrightness,t.brightness),l.uniform1f(P.uHighlight,t.highlight),l.uniform1f(P.uHighlightWidth,t.highlightWidth),l.uniform1f(P.uWarp,t.warp*(.25+.75*ce)),l.uniform1f(P.uScale,t.scale),l.uniform1f(P.uRotation,t.rotation),l.uniform3f(P.uColor1,t.color1[0],t.color1[1],t.color1[2]),l.uniform3f(P.uColor2,t.color2[0],t.color2[1],t.color2[2]),l.uniform3f(P.uColor3,t.color3[0],t.color3[1],t.color3[2]),l.uniform1f(P.uCycle,A),l.uniform1f(P.uEdge,t.edge),l.uniform4f(P.uMouse,E.x,E.y,E.presence*t.influence*.16,.2),l.uniform4fv(P.uRipples,N),l.uniform1f(P.uReveal,ce),l.uniform1f(P.uLight,t.light?1:0),l.uniform1f(P.uOpacity,t.opacity),l.drawArrays(l.TRIANGLES,0,3);let he=Math.abs(oe-E.presence)>.002;(t.speed>0&&!h||F<1||he||L.length>0||te)&&H&&W&&(G=requestAnimationFrame(Y))},Z=()=>{G||z||!H||!W||(j=performance.now(),G=requestAnimationFrame(Y))},de=()=>{J=!0,Z()},ee=O=>{let w=e.getBoundingClientRect();return{x:O.clientX-w.left,y:O.clientY-w.top,inside:O.clientX>=w.left&&O.clientX<=w.right&&O.clientY>=w.top&&O.clientY<=w.bottom}},ie=O=>{if(O.pointerType!=="mouse")return;let w=ee(O);S.x=w.x,S.y=w.y,S.inside=w.inside,Z()},we=O=>{let w=ee(O);if(!w.inside||!t.clickRipple||h)return;let[te,oe]=X(w.x,w.y);L.push({x:te,y:oe,age:0}),L.length>4&&L.shift(),Z()},M=()=>{S.inside=!1,Z()};window.addEventListener("pointermove",ie,{passive:!0}),window.addEventListener("pointerdown",we,{passive:!0}),document.documentElement.addEventListener("pointerleave",M);let se=O=>{O.preventDefault(),z=!0,cancelAnimationFrame(G),G=0},_e=()=>{a(),c(i+1)};n.addEventListener("webglcontextlost",se),n.addEventListener("webglcontextrestored",_e);let Se=new ResizeObserver(de);Se.observe(e);let fe=new IntersectionObserver(O=>{H=O.some(w=>w.isIntersecting),Z()});fe.observe(e);let Re=()=>{W=document.visibilityState!=="hidden",Z()};document.addEventListener("visibilitychange",Re),a=()=>{cancelAnimationFrame(G),Se.disconnect(),fe.disconnect(),window.removeEventListener("pointermove",ie),window.removeEventListener("pointerdown",we),document.documentElement.removeEventListener("pointerleave",M),document.removeEventListener("visibilitychange",Re),n.removeEventListener("webglcontextlost",se),n.removeEventListener("webglcontextrestored",_e),l.isContextLost()||(l.deleteVertexArray(v),l.deleteProgram(x.program))}};return c(0),()=>{a(),n.remove()}}var Xe=document.querySelector("footer.ufoot"),er=!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData&&!(typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=2);if(Xe&&er&&!Xe.querySelector(".ufoot-waves")){let e=()=>{if(!Xe.isConnected||Xe.querySelector(".ufoot-waves"))return;let t=document.createElement("div");t.className="ufoot-waves",t.setAttribute("aria-hidden","true"),Xe.prepend(t);let n=document.body.matches(".user-photo-theme, .app-page"),a={speed:.22,lineCount:36,lineWidth:1.1,glow:.5,brightness:1.1,highlight:1,highlightWidth:1.7,warpIntensity:1.1,warpScale:1.3,rotation:-14,edgeFade:.25,mouseInfluence:1.8,clickRipple:!1};Zn(t,n?{...a,color1:"#e0525a",color2:"#b91c1c",color3:"#f08a8f",opacity:.75}:{...a,color1:"#93000b",color2:"#b91c1c",color3:"#4a0a10",lightMode:!0,opacity:.55})},o=()=>"requestIdleCallback"in window?requestIdleCallback(e,{timeout:2500}):setTimeout(e,600);document.readyState==="complete"?o():window.addEventListener("load",o,{once:!0})}(()=>{if(document.querySelector(".admin-ai-chat, .ai-chat-facade"))return;let e="ai-chat-facade-style";if(!document.getElementById(e)){let h=document.createElement("style");h.id=e,h.textContent=`
.ai-chat-facade{position:fixed;z-index:90;right:max(24px,env(safe-area-inset-right));bottom:max(24px,env(safe-area-inset-bottom))}
.ai-chat-facade__btn{position:relative;display:flex;align-items:center;justify-content:center;width:70px;height:70px;padding:0;color:#93000b;background:linear-gradient(145deg,#fffaf5 4%,#f4e3d7 100%);border:1px solid rgba(147,0,11,.2);border-radius:50%;box-shadow:0 10px 28px rgba(40,10,10,.24),inset 0 1px 0 rgba(255,255,255,.9);cursor:pointer;transition:transform .2s ease,box-shadow .2s ease}
.ai-chat-facade__btn:hover{transform:translateY(-3px) scale(1.035);box-shadow:0 14px 34px rgba(40,10,10,.29),inset 0 1px 0 rgba(255,255,255,.9)}
.ai-chat-facade__btn:focus-visible{outline:3px solid rgba(241,189,85,.85);outline-offset:3px}
.ai-chat-facade__btn::before{position:absolute;right:calc(100% + 12px);bottom:13px;padding:8px 11px;border:1px solid rgba(147,0,11,.12);border-radius:12px 12px 3px 12px;background:#fffaf5;box-shadow:0 5px 16px rgba(40,10,10,.12);color:#6e171d;content:"H\u1ECFi tr\u1EE3 l\xFD ph\xE1p l\xFD";font:600 12px/1.2 "Be Vietnam Pro",system-ui,sans-serif;white-space:nowrap;opacity:0;transform:translate(5px,3px);pointer-events:none;transition:opacity .18s ease,transform .18s ease}
.ai-chat-facade__btn:hover::before,.ai-chat-facade__btn:focus-visible::before{opacity:1;transform:translate(0,0)}
.ai-chat-facade__btn svg{width:54px;height:54px;fill:#fff4e8;stroke:#8f2932;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;transition:opacity .18s ease}
.ai-chat-facade__btn dotlottie-wc{position:absolute;inset:3px;display:block;width:64px;height:64px;opacity:0;pointer-events:none;transition:opacity .18s ease}
.ai-chat-facade__btn.is-player-ready svg{opacity:0}
.ai-chat-facade__btn.is-player-ready dotlottie-wc{opacity:1}
.ai-chat-facade__btn.is-loading{opacity:.75;cursor:wait}
@media (max-width:640px){.ai-chat-facade{right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom))}}
@media (prefers-reduced-motion:reduce){.ai-chat-facade__btn,.ai-chat-facade__btn::before{transition:none}}
`,document.head.append(h)}let o,t,n=null,a=!1,c=()=>document.querySelector('link[href^="/admin-ai-chat.css"]')?Promise.resolve():new Promise(h=>{let v=document.createElement("link");v.rel="stylesheet",v.href="/admin-ai-chat.css",v.onload=h,v.onerror=h,document.head.append(v)}),i=async(h=null)=>{if(!a)return n||(t?.classList.add("is-loading"),n=(async()=>{await Promise.all([c(),import("/admin-ai-chat.js")]),a=!0,o?.remove(),document.getElementById(e)?.remove(),document.removeEventListener("admin-ai:open",l),h?document.dispatchEvent(new CustomEvent("admin-ai:open",{detail:h})):document.getElementById("admin-ai-chat-toggle")?.click()})().catch(()=>{t?.classList.remove("is-loading"),n=null}),n)},l=h=>{a||i(h.detail||{})},x=()=>{if(a||document.querySelector(".admin-ai-chat, .ai-chat-facade"))return;o=document.createElement("section"),o.className="ai-chat-facade",o.setAttribute("aria-label","Chatbot h\u1ED7 tr\u1EE3 tra c\u1EE9u th\u1EE7 t\u1EE5c"),t=document.createElement("button"),t.type="button",t.className="ai-chat-facade__btn",t.id="ai-chat-facade-toggle",t.setAttribute("aria-expanded","false"),t.setAttribute("aria-label","M\u1EDF chatbot h\u1ED7 tr\u1EE3 tra c\u1EE9u th\u1EE7 t\u1EE5c"),t.title="Chatbot h\u1ED7 tr\u1EE3",t.innerHTML=`<svg viewBox="0 0 64 64" focusable="false" aria-hidden="true">
      <path d="M32 8v7M29 8h6" />
      <rect x="12" y="17" width="40" height="34" rx="12" />
      <path d="M12 31H7v9h5m40-9h5v9h-5M22 52v5m20-5v5" />
      <circle cx="24" cy="32" r="2.5" /><circle cx="40" cy="32" r="2.5" />
      <path d="M25 41c4 4 10 4 14 0" />
    </svg>`;let h=!1,v=()=>{h||a||!t||window.matchMedia("(prefers-reduced-motion: reduce)").matches||navigator.connection?.saveData||(h=!0,import("/vendor/dotlottie/dotlottie-wc.js").then(({setWasmUrl:m})=>(m("/vendor/dotlottie/dotlottie-player.wasm"),customElements.whenDefined("dotlottie-wc"))).then(()=>{if(a||!t)return;let m=document.createElement("dotlottie-wc");m.setAttribute("src","/ai-robot.lottie"),m.setAttribute("loop",""),m.setAttribute("speed","0.48"),m.setAttribute("autoplay",""),m.setAttribute("aria-hidden","true"),t.append(m);let S=(E=0)=>{let L=m.dotLottie;if(!L){E<40&&!a&&window.setTimeout(()=>S(E+1),100);return}let N=()=>t?.classList.add("is-player-ready");L.isLoaded?N():L.addEventListener("load",N,{once:!0})};S()}).catch(()=>{}))};t.addEventListener("pointerenter",v,{once:!0}),t.addEventListener("focus",v,{once:!0}),t.addEventListener("click",()=>{i(null)}),o.append(t),document.body.append(o)};document.addEventListener("admin-ai:open",l),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",x,{once:!0}):x()})();(()=>{let e=document.querySelector(".hero-carousel");if(e){let n=Array.from(e.querySelectorAll("[data-carousel-slide]")),a=Array.from(document.querySelectorAll("[data-carousel-to]")),c=window.matchMedia("(prefers-reduced-motion: reduce)"),i=0,l,x=m=>{m?.dataset?.src&&!m.getAttribute("src")&&(m.src=m.dataset.src,delete m.dataset.src)},h=m=>{i=(m+n.length)%n.length,x(n[i]),n.forEach((S,E)=>{let L=E===i;S.classList.toggle("is-active",L),S.setAttribute("aria-hidden",String(!L)),a[E]?.setAttribute("aria-pressed",String(L))})},v=()=>{window.clearInterval(l),!c.matches&&!document.hidden&&(l=window.setInterval(()=>h(i+1),6e3))};document.querySelector("[data-carousel-prev]")?.addEventListener("click",()=>{h(i-1),v()}),document.querySelector("[data-carousel-next]")?.addEventListener("click",()=>{h(i+1),v()}),a.forEach((m,S)=>m.addEventListener("click",()=>{h(S),v()})),h(i),v(),document.addEventListener("visibilitychange",v),c.addEventListener("change",v)}let o=document.querySelectorAll("[data-reveal]");if(window.matchMedia("(prefers-reduced-motion: reduce)").matches||!("IntersectionObserver"in window)){o.forEach(n=>n.classList.add("is-visible"));return}document.documentElement.classList.add("dashboard-motion-ready");let t=new IntersectionObserver(n=>{n.forEach(a=>{a.isIntersecting&&(a.target.classList.add("is-visible"),t.unobserve(a.target))})},{threshold:.12,rootMargin:"0px 0px -24px 0px"});o.forEach(n=>t.observe(n))})();vt();Et();Rt();import{protectPage as tr}from"/auth-api.js";await tr(["citizen","lawyer"]);var T=e=>document.getElementById(e),V=(e,o,t)=>{let n=document.createElement(e);return o&&(n.className=o),t!=null&&(n.textContent=t),n},Ot=e=>e?new Date(e).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit",year:"numeric"}):"",It=new URLSearchParams(location.search),Q={status:"",kind:"",page:1,openId:null,listSeq:0},je=[...document.querySelectorAll(".sp-tab")],Pt=(e,{focus:o=!1,push:t=!0}={})=>{if(je.forEach(n=>{let a=n.dataset.tab===e;n.setAttribute("aria-selected",String(a)),n.tabIndex=a?0:-1,T(n.getAttribute("aria-controls")).hidden=!a,a&&o&&n.focus()}),t){let n=new URL(location.href);n.searchParams.set("tab",e),n.searchParams.delete("report"),history.replaceState(null,"",n)}e==="mine"&&Ae()};je.forEach((e,o)=>{e.addEventListener("click",()=>Pt(e.dataset.tab)),e.addEventListener("keydown",t=>{if(!["ArrowLeft","ArrowRight"].includes(t.key))return;let n=je[(o+(t.key==="ArrowRight"?1:je.length-1))%je.length];Pt(n.dataset.tab,{focus:!0})})});var Vo=()=>{T("sp-panel-mine").hidden||Ae()};T("sp-open-quick").addEventListener("click",()=>Be({askFeature:!0,onSent:Vo}));T("sp-open-ticket").addEventListener("click",()=>tt({onSent:Vo}));var Ho=e=>V("span",`sp-pill sp-pill--${e}`,yt[e]||e),$o=e=>fo(e.reason_code)||e.title;async function Ae(){let e=++Q.listSeq,o=T("sp-list"),t=T("sp-list-status");t.textContent="\u0110ang t\u1EA3i\u2026";try{let n=await ro({status:Q.status,kind:Q.kind,page:Q.page,page_size:10});if(e!==Q.listSeq)return;o.replaceChildren(),t.textContent=n.items.length?"":"Ch\u01B0a c\xF3 b\xE1o c\xE1o n\xE0o.";for(let i of n.items){let l=V("li","sp-row"),x=V("button","sp-row-button");x.type="button";let h=V("span","sp-meta");h.append(V("span","sp-code",`#${i.code}`),V("span","sp-kind",bt[i.kind]),Ho(i.status));let v=[Ot(i.created_at)];i.feature_code&&v.push(`Trang: ${Ie[i.feature_code]||i.feature_code}`),i.category_code&&v.push(Ue(i.category_code)),x.append(h,V("strong","sp-row-title",$o(i)),V("span","sp-row-sub",v.join(" \xB7 "))),x.addEventListener("click",()=>Dt(i.id)),l.append(x),o.append(l)}let{page:a,total_pages:c}=n.pagination||{page:1,total_pages:1};T("sp-pager").hidden=c<=1,T("sp-page").textContent=`Trang ${a}/${c}`,T("sp-prev").disabled=a<=1,T("sp-next").disabled=a>=c}catch(n){if(e!==Q.listSeq)return;t.textContent=n.backendMessage||"Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c danh s\xE1ch b\xE1o c\xE1o."}}T("sp-status").addEventListener("click",e=>{let o=e.target.closest("button[data-status]");o&&(Q.status=o.dataset.status,Q.page=1,document.querySelectorAll("#sp-status button").forEach(t=>t.setAttribute("aria-pressed",String(t===o))),Ae())});T("sp-kind").addEventListener("change",e=>{Q.kind=e.target.value,Q.page=1,Ae()});T("sp-prev").addEventListener("click",()=>{Q.page-=1,Ae()});T("sp-next").addEventListener("click",()=>{Q.page+=1,Ae()});var De=T("sp-detail"),ye=(e,o)=>o?[V("dt","",e),V("dd","",o)]:[];async function Dt(e){Q.openId=e,T("sp-detail-error").hidden=!0;let o;try{o=await ao(e)}catch(c){T("sp-detail-meta").replaceChildren(),T("sp-detail-title").textContent="Kh\xF4ng m\u1EDF \u0111\u01B0\u1EE3c b\xE1o c\xE1o",T("sp-detail-body").replaceChildren(...ye("L\xFD do",c.backendMessage||"B\xE1o c\xE1o kh\xF4ng t\u1ED3n t\u1EA1i ho\u1EB7c kh\xF4ng ph\u1EA3i c\u1EE7a b\u1EA1n.")),T("sp-detail-history").replaceChildren(),T("sp-cancel-report").hidden=!0,De.showModal();return}T("sp-detail-meta").replaceChildren(V("span","sp-code",`#${o.code}`),V("span","sp-kind",bt[o.kind]),Ho(o.status)),T("sp-detail-title").textContent=$o(o);let t=o.context||{},n=o.attachments||[],a=n.length?[V("dt","","\u1EA2nh \u0111\xEDnh k\xE8m"),(()=>{let c=V("dd","sp-attach-list");for(let i of n)if(i.url){let l=V("button","sp-attach-link",i.file_name);l.type="button",l.addEventListener("click",()=>{so(i.url,i.file_name).catch(x=>{T("sp-detail-error").textContent=x.backendMessage||"Kh\xF4ng m\u1EDF \u0111\u01B0\u1EE3c \u1EA3nh \u0111\xEDnh k\xE8m.",T("sp-detail-error").hidden=!1})}),c.append(l)}else c.append(V("span","",i.file_name));return c})()]:[];T("sp-detail-body").replaceChildren(...ye("G\u1EEDi l\xFAc",Ot(o.created_at)),...ye("Nh\xF3m v\u1EA5n \u0111\u1EC1",o.category_code&&Ue(o.category_code)),...ye("Trang",o.feature_code&&(Ie[o.feature_code]||o.feature_code)),...ye(o.kind==="quick_error"?"Ghi ch\xFA":"M\xF4 t\u1EA3",o.description),...ye("M\xE3 l\u1ED7i",t.error_code&&`${t.error_code}${t.http_status?` (HTTP ${t.http_status})`:""}`),...ye("S\u1ED1 l\u1EA7n g\u1EB7p l\u1ED7i",o.occurrence_count>1&&String(o.occurrence_count)),...a,...ye("L\xFD do t\u1EEB ch\u1ED1i",o.reject_reason_code&&(uo[o.reject_reason_code]?.name_vi||o.reject_reason_code)),...ye("Ph\u1EA3n h\u1ED3i c\u1EE7a qu\u1EA3n tr\u1ECB vi\xEAn",o.decision_note)),T("sp-detail-history").replaceChildren(...(o.history||[]).map(c=>{let i=V("li","");return i.append(V("strong","",yt[c.to_status]||c.to_status),V("span","",` \xB7 ${Ot(c.created_at)}${c.actor_role?` \xB7 ${lo[c.actor_role]||c.actor_role}`:""}`)),c.note&&i.append(V("p","",c.note)),i})),T("sp-cancel-report").hidden=o.status!=="pending",T("sp-cancel-report").textContent="H\u1EE7y b\xE1o c\xE1o",T("sp-cancel-report").dataset.confirm="",De.open||De.showModal()}T("sp-cancel-report").addEventListener("click",async e=>{let o=e.currentTarget;if(!o.dataset.confirm){o.dataset.confirm="yes",o.textContent="B\u1EA5m l\u1EA7n n\u1EEFa \u0111\u1EC3 h\u1EE7y";return}o.disabled=!0;try{await io(Q.openId),window.dispatchEvent(new Event("ai-legal:notifications-refresh")),await Dt(Q.openId),Ae()}catch(t){T("sp-detail-error").textContent=t.backendMessage||"Kh\xF4ng h\u1EE7y \u0111\u01B0\u1EE3c b\xE1o c\xE1o.",T("sp-detail-error").hidden=!1}finally{o.disabled=!1}});var Ft=()=>De.close();T("sp-detail-close").addEventListener("click",Ft);T("sp-detail-done").addEventListener("click",Ft);De.addEventListener("click",e=>{e.target===De&&Ft()});var Nt=It.get("report")||It.get("report_id");Pt(It.get("tab")==="mine"||Nt?"mine":"new",{push:!1});Nt&&Dt(Nt);
