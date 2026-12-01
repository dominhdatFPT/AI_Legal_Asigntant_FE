var Lo=Object.defineProperty;var Je=(e,t,o)=>()=>{if(o)throw o[0];try{return e&&(t=e(e=0)),t}catch(r){throw o=[r],r}};var Do=(e,t)=>{for(var o in t)Lo(e,o,{get:t[o],enumerable:!0})};import{authRequest as En,getApiBaseUrl as Zn}from"/auth-api.js";var Sn,X,uo=Je(()=>{Sn=(e,t)=>{let o=t?.error||{},r=(o.details||[]).map(c=>`${c.field}: ${c.message}`).join("; "),a=typeof t?.detail=="string"?t.detail:"";return Object.assign(new Error(o.message?o.message+(r?` (${r})`:""):a||`L\u1ED7i ${e.status}`),{code:o.code,status:e.status})},X=async(e,t)=>{let o;try{o=await En(e,t)}catch(a){throw a?.code==="backend/unreachable"?new Error(`Kh\xF4ng k\u1EBFt n\u1ED1i \u0111\u01B0\u1EE3c Backend. H\xE3y ki\u1EC3m tra Gateway (${a.baseUrl}) \u0111\xE3 ch\u1EA1y ch\u01B0a.`):a}if(o.status===401&&window.location.replace("/login"),o.status===204)return null;let r=await o.json().catch(()=>null);if(!o.ok)throw Sn(o,r);return r?r.data:null}});function fe(e){let t=String(e??"").replace(/m²|m2|đồng|vnđ|vnd|đ/gi,"").replace(/\s/g,"");return/^\d+([.,]\d{1,2})?$/.test(t)?Number(t.replace(",",".")):/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)?Number(t.replace(/\./g,"").replace(",",".")):null}function Fe(e,t,{idType:o,dob:r}={}){if(e==="cccd"){let a=t.replace(/\s/g,"");return o==="HoChieu"?{value:a}:o==="CMND"?/^(\d{9}|\d{12})$/.test(a)?{value:a}:{error:de.cmnd}:/^\d{12}$/.test(a)?{value:a}:{error:de.cccd}}if(e==="phone"){let a=Cn(t);return a?{value:a}:{error:de.phone}}if(e==="email")return/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)?{value:t}:{error:de.email};if(e==="number"){let a=fe(t);return a===null?{error:de.number}:{value:a}}return e==="pastDate"?t<=Lt()?{value:t}:{error:de.pastDate}:e==="dob"?t<=Lt()?{value:t}:{error:de.dob}:e==="issueDate"?t<=Lt()&&!(r&&t<r)?{value:t}:{error:de.issueDate}:{value:t}}var Cn,de,Se,Lt,H,fo=Je(()=>{Cn=e=>{let t=String(e).replace(/[\s.\-()]/g,"");return t.startsWith("+84")?t=`0${t.slice(3)}`:t.startsWith("84")&&t.length===11&&(t=`0${t.slice(2)}`),/^0[35789]\d{8}$/.test(t)?t:null};de={cccd:"S\u1ED1 CCCD ph\u1EA3i g\u1ED3m \u0111\xFAng 12 ch\u1EEF s\u1ED1.",cmnd:"S\u1ED1 CMND ph\u1EA3i g\u1ED3m 9 ho\u1EB7c 12 ch\u1EEF s\u1ED1.",phone:"S\u1ED1 \u0111i\u1EC7n tho\u1EA1i ch\u01B0a \u0111\xFAng. H\xE3y nh\u1EADp 10 s\u1ED1, b\u1EAFt \u0111\u1EA7u b\u1EB1ng 0 (vd: 0901234567).",email:"\u0110\u1ECBa ch\u1EC9 email kh\xF4ng h\u1EE3p l\u1EC7.",dob:"Ng\xE0y sinh kh\xF4ng \u0111\u01B0\u1EE3c \u1EDF t\u01B0\u01A1ng lai.",issueDate:"Ng\xE0y c\u1EA5p kh\xF4ng h\u1EE3p l\u1EC7.",pastDate:"Ng\xE0y kh\xF4ng \u0111\u01B0\u1EE3c \u1EDF t\u01B0\u01A1ng lai.",number:"Gi\xE1 tr\u1ECB ch\u01B0a \u0111\xFAng, v\xED d\u1EE5: 85,5 ho\u1EB7c 1.250.000"},Se=(e,t)=>["cccd","phone","email","pastDate"].includes(t)?t:["number","money","area"].includes(t)?"number":/_id_number$/.test(e)?"cccd":/_phone$/.test(e)?"phone":/_email$/.test(e)?"email":/_dob$/.test(e)?"dob":/issue_date$/.test(e)?"issueDate":null,Lt=()=>new Date().toLocaleDateString("sv");H=(e,t,o)=>!Fe(e,t,o).error;console.assert(H("cccd","001095012345")&&!H("cccd","00109501234")&&!H("cccd","123456789")&&H("cccd","123456789",{idType:"CMND"})&&!H("cccd","1234567890",{idType:"CMND"})&&Fe("phone","+84 901.234.567").value==="0901234567"&&!H("phone","0201234567")&&H("email","an@gmail.com")&&!H("email","abc@")&&!H("dob","2999-01-01")&&H("dob","1990-05-20")&&!H("issueDate","1980-01-01",{dob:"1990-05-20"})&&H("issueDate","2021-06-01",{dob:"1990-05-20"})&&fe("85,5 m\xB2")===85.5&&fe("1.000 m\xB2")===1e3&&fe("1.250,5")===1250.5&&fe("100.000.000 \u0111\u1ED3ng")===1e8&&fe("1,000")===null&&fe("abc")===null&&fe("")===null&&Fe("number","1.250.000").value===125e4&&!H("number","1,000")&&Se("land_area","number")==="number"&&Se("x","money")==="number"&&!H("pastDate","2999-01-01")&&H("pastDate","2020-01-01")&&Se("lessee_id_number")==="cccd"&&Se("so_dien_thoai","phone")==="phone"&&Se("certificate_issue_date")==="issueDate"&&Se("land_address")===null,"field-rules")});function Ce(e,t,o={}){let r=go(e),a=e===ge?"free":e,c=1;for(;t.has(`${a}_${c}`);)c+=1;let u=`${a}_${c}`,s=r.fields.map(y=>({...structuredClone(y),word_key:y.word_key||po(y.label||o.label||"truong")}));return e===ge&&Object.assign(s[0],{label:o.label??"",type:o.type||"text",word_key:po(o.label||"truong")}),{instance_id:u,block_key:e,fields:s}}function Dt(e){let t=[],o=new Set,r=/^[a-z][a-z0-9_]{0,63}$/;return e.name?.trim()||t.push("Ch\u01B0a nh\u1EADp t\xEAn m\u1EABu."),e.domain||t.push("Ch\u01B0a ch\u1ECDn l\u0129nh v\u1EF1c."),e.sections.length||t.push("M\u1EABu c\u1EA7n \xEDt nh\u1EA5t m\u1ED9t m\u1EE5c."),e.sections.forEach((a,c)=>{let u=a.title?.trim()||`M\u1EE5c ${c+1}`;a.title?.trim()||t.push(`M\u1EE5c ${c+1} ch\u01B0a c\xF3 t\xEAn.`),a.blocks.length||t.push(`${u}: ch\u01B0a c\xF3 th\u1EBB n\xE0o.`),a.blocks.forEach(s=>{s.block_key===ge&&!s.fields[0].label.trim()&&t.push(`${u}: tr\u01B0\u1EDDng t\u1EF1 do ch\u01B0a c\xF3 ti\xEAu \u0111\u1EC1 \xF4.`),s.fields.forEach(y=>{r.test(y.word_key||"")?o.has(y.word_key)?t.push(`${u}: m\xE3 Word \u201C${y.word_key}\u201D b\u1ECB tr\xF9ng.`):o.add(y.word_key):t.push(`${u}: tr\u01B0\u1EDDng \u201C${y.label||y.key}\u201D ch\u01B0a c\xF3 m\xE3 Word h\u1EE3p l\u1EC7.`)})})}),t}function Tn(e,t){let o={},r={};return e.sections.forEach(a=>a.blocks.forEach(c=>{if(c.block_key==="repeat_group")return;let u=(t[`${c.instance_id}.${c.fields.find(s=>s.type==="dob")?.key}`]||"").trim();c.fields.forEach(s=>{let y=`${c.instance_id}.${s.key}`,g=String(t[y]??"").trim();if(!g){s.required&&(o[y]="Vui l\xF2ng nh\u1EADp th\xF4ng tin n\xE0y."),r[y]="";return}let p=kn[s.type],v=p?Fe(p,g,{dob:u}):{value:g};v.error?o[y]=v.error:r[y]=p==="number"?g:v.value})})),{errors:o,values:r}}var kn,ge,po,R,Rn,ho,mo,nr,go,vo=Je(()=>{fo();kn={cccd:"cccd",phone:"phone",email:"email",number:"number",past_date:"pastDate",dob:"dob",issue_date:"issueDate"},ge="free_field",po=e=>{let t=String(e).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"")||"truong";return(/^[a-z]/.test(t)?t:`truong_${t}`).slice(0,56)},R=(e,t,o,r,a,c)=>({key:e,label:t,type:o,required:r,...a&&{autofill:a},...c}),Rn=["\u0110\u1EA5t \u1EDF t\u1EA1i n\xF4ng th\xF4n (ONT)","\u0110\u1EA5t \u1EDF t\u1EA1i \u0111\xF4 th\u1ECB (ODT)","\u0110\u1EA5t tr\u1ED3ng c\xE2y l\xE2u n\u0103m (CLN)","\u0110\u1EA5t tr\u1ED3ng c\xE2y h\xE0ng n\u0103m kh\xE1c (HNK)","\u0110\u1EA5t tr\u1ED3ng l\xFAa (LUC)","\u0110\u1EA5t th\u01B0\u01A1ng m\u1EA1i, d\u1ECBch v\u1EE5 (TMD)","\u0110\u1EA5t s\u1EA3n xu\u1EA5t phi n\xF4ng nghi\u1EC7p (SKC)"],ho=[{block_key:"personal_info",name:"Th\xF4ng tin c\xE1 nh\xE2n",fields:[R("full_name","H\u1ECD v\xE0 t\xEAn","text",!0,"profile.full_name"),R("dob","Ng\xE0y th\xE1ng n\u0103m sinh","dob",!0,"profile.dob"),R("cccd_number","S\u1ED1 CCCD","cccd",!0,"profile.cccd_number"),R("cccd_issue_date","Ng\xE0y c\u1EA5p CCCD","issue_date",!0,"profile.cccd_issue_date"),R("cccd_issue_place","N\u01A1i c\u1EA5p","text",!0,"profile.cccd_issue_place"),R("permanent_address","N\u01A1i \u0111\u0103ng k\xFD th\u01B0\u1EDDng tr\xFA","textarea",!0,"profile.permanent_address")]},{block_key:"dob",name:"Ng\xE0y sinh",fields:[R("dob","Ng\xE0y th\xE1ng n\u0103m sinh","dob",!0,"profile.dob")]},{block_key:"cccd",name:"CCCD",fields:[R("cccd_number","S\u1ED1 CCCD","cccd",!0,"profile.cccd_number"),R("cccd_issue_date","Ng\xE0y c\u1EA5p CCCD","issue_date",!0,"profile.cccd_issue_date"),R("cccd_issue_place","N\u01A1i c\u1EA5p","text",!0,"profile.cccd_issue_place")]},{block_key:"address",name:"\u0110\u1ECBa ch\u1EC9",fields:[R("permanent_address","N\u01A1i \u0111\u0103ng k\xFD th\u01B0\u1EDDng tr\xFA","textarea",!0,"profile.permanent_address"),R("current_address","N\u01A1i \u1EDF hi\u1EC7n nay","textarea",!1,"profile.current_address")]},{block_key:"phone",name:"S\u1ED1 \u0111i\u1EC7n tho\u1EA1i",fields:[R("phone","S\u1ED1 \u0111i\u1EC7n tho\u1EA1i li\xEAn h\u1EC7","phone",!0,"profile.phone")]},{block_key:"email",name:"Email",fields:[R("email","\u0110\u1ECBa ch\u1EC9 email","email",!1,"profile.email")]},{block_key:"tax_code",name:"M\xE3 s\u1ED1 thu\u1EBF",fields:[R("tax_code","M\xE3 s\u1ED1 thu\u1EBF","text",!1,"profile.tax_code")]},{block_key:"organization",name:"Th\xF4ng tin t\u1ED5 ch\u1EE9c/doanh nghi\u1EC7p",fields:[R("org_name","T\xEAn t\u1ED5 ch\u1EE9c/doanh nghi\u1EC7p","text",!0),R("org_name_en","T\xEAn ti\u1EBFng n\u01B0\u1EDBc ngo\xE0i (n\u1EBFu c\xF3)","text",!1),R("org_code","M\xE3 s\u1ED1 doanh nghi\u1EC7p/M\xE3 s\u1ED1 thu\u1EBF","text",!1),R("headquarters_address","\u0110\u1ECBa ch\u1EC9 tr\u1EE5 s\u1EDF ch\xEDnh","textarea",!0),R("headquarters_phone","\u0110i\u1EC7n tho\u1EA1i tr\u1EE5 s\u1EDF","phone",!0),R("headquarters_email","Email tr\u1EE5 s\u1EDF","email",!1)]},{block_key:"business_lines",name:"Ng\xE0nh ngh\u1EC1 v\xE0 v\u1ED1n kinh doanh",fields:[R("main_business_lines","Ng\xE0nh ngh\u1EC1 kinh doanh ch\xEDnh","textarea",!0),R("capital","V\u1ED1n kinh doanh (VN\u0110)","number",!0),R("total_employees","S\u1ED1 lao \u0111\u1ED9ng d\u1EF1 ki\u1EBFn","number",!1)]},{block_key:"land_parcel",name:"Th\xF4ng tin th\u1EEDa \u0111\u1EA5t",fields:[R("plot_number","Th\u1EEDa \u0111\u1EA5t s\u1ED1","text",!0),R("map_sheet_number","T\u1EDD b\u1EA3n \u0111\u1ED3 s\u1ED1","text",!0),R("land_address","\u0110\u1ECBa ch\u1EC9 th\u1EEDa \u0111\u1EA5t","textarea",!0),R("land_area","Di\u1EC7n t\xEDch th\u1EEDa \u0111\u1EA5t (m\xB2)","number",!0),R("land_use_purpose","M\u1EE5c \u0111\xEDch s\u1EED d\u1EE5ng \u0111\u1EA5t","select",!0,null,{options:Rn}),R("certificate_number","S\u1ED1 seri Gi\u1EA5y ch\u1EE9ng nh\u1EADn","text",!1),R("certificate_issue_date","Ng\xE0y c\u1EA5p Gi\u1EA5y ch\u1EE9ng nh\u1EADn","past_date",!1)]},{block_key:"receiving_agency",name:"C\u01A1 quan ti\u1EBFp nh\u1EADn",fields:[R("receiving_agency","K\xEDnh g\u1EEDi (c\u01A1 quan ti\u1EBFp nh\u1EADn)","text",!0)]},{block_key:ge,name:"Tr\u01B0\u1EDDng t\u1EF1 do",fields:[R("value","","text",!1)]}],mo=[...new Map(ho.filter(e=>e.block_key!==ge).flatMap(e=>e.fields.map(t=>[t.key,{block_key:`field_${t.key}`,name:t.label,fields:[structuredClone(t)]}]))).values()],nr=mo.filter(e=>e.block_key!=="field_receiving_agency"),go=e=>ho.find(t=>t.block_key===e)||mo.find(t=>t.block_key===e);{let e={name:"x",domain:"dat_dai",sections:[{title:"I",blocks:[{...Ce("personal_info",new Set),order:1},{...Ce(ge,new Set,{label:"L\xFD do",type:"number"}),order:2}]}]},t=new Set(["personal_info_1","personal_info_2"]),{errors:o,values:r}=Tn(e,{"personal_info_1.full_name":"An","personal_info_1.dob":"1990-05-20","personal_info_1.cccd_number":"123","personal_info_1.cccd_issue_date":"1980-01-01","free_1.value":"1.250.000"});console.assert(Ce("personal_info",t).instance_id==="personal_info_3"&&e.sections[0].blocks[1].instance_id==="free_1"&&e.sections[0].blocks[1].fields[0].type==="number"&&go("personal_info").fields[0].label==="H\u1ECD v\xE0 t\xEAn"&&o["personal_info_1.cccd_number"]&&o["personal_info_1.cccd_issue_date"]&&o["personal_info_1.cccd_issue_place"]&&!o["personal_info_1.full_name"]&&r["free_1.value"]==="1.250.000"&&Dt(e).length===0&&Dt({...e,name:""}).length===1&&Dt({name:"x",domain:"dat_dai",sections:[{title:"I",blocks:[Ce(ge,new Set)]}]}).length===1,"form-blocks")}});var xo={};Do(xo,{DOMAINS:()=>Un,PROCEDURE_PREFIX:()=>Nn,STATUSES:()=>On,USE_MOCK:()=>$t,formTemplates:()=>Fn});import{authRequest as Ln}from"/auth-api.js";var $t,O,rt,Mt,pe,yo,Dn,at,Mn,Pn,An,ye,st,Pt,Re,it,Q,It,ve,ke,In,$n,At,Fn,Un,Nn,On,wo=Je(()=>{uo();vo();$t=new URLSearchParams(window.location.search).get("api")==="mock",O="/api/procedures/admin/form-templates",rt="/api/procedures/form-templates",Mt=e=>{let t=Object.entries(e).filter(([,o])=>o!=null&&o!=="");return t.length?`?${new URLSearchParams(t)}`:""},pe=(e,t)=>X(e,{method:"POST",...t&&{body:t}}),yo=async(e,t)=>{let o=await Ln(e,{method:"POST",body:t});if(!o.ok){let r=await o.json().catch(()=>null);throw new Error(r?.error?.message||`Backend tr\u1EA3 v\u1EC1 l\u1ED7i ${o.status}.`)}return o.blob()},Dn={listAdmin:({domain:e,status:t,includeDeleted:o}={})=>X(`${O}${Mt({domain:e,status:t,include_deleted:o||void 0})}`),getAdmin:e=>X(`${O}/${encodeURIComponent(e)}`),create:e=>pe(O,e),update:(e,t)=>X(`${O}/${encodeURIComponent(e)}`,{method:"PUT",body:t}),uploadFiles:(e,{word:t,referencePdf:o}={})=>{let r=new FormData;return t&&r.append("word",t,t.name),o&&r.append("reference_pdf",o,o.name),X(`${O}/${encodeURIComponent(e)}/files`,{method:"POST",body:r})},checkWord:e=>X(`${O}/${encodeURIComponent(e)}/check`,{method:"POST"}),loadWordEditor:e=>X(`${O}/${encodeURIComponent(e)}/word-editor`),saveWordEditor:(e,t)=>X(`${O}/${encodeURIComponent(e)}/word-editor`,{method:"PUT",body:t}),officeConfig:e=>pe(`${O}/${encodeURIComponent(e)}/office/config`),officeSave:(e,t)=>pe(`${O}/${encodeURIComponent(e)}/office/save`,{session:t}),officeStatus:(e,t)=>X(`${O}/${encodeURIComponent(e)}/office/status${Mt({session:t})}`),previewPdf:(e,t)=>yo(`${rt}/${encodeURIComponent(e)}/preview-pdf`,t),downloadWord:(e,t)=>yo(`${rt}/${encodeURIComponent(e)}/download-word`,t),publish:e=>pe(`${O}/${encodeURIComponent(e)}/publish`),hide:e=>pe(`${O}/${encodeURIComponent(e)}/hide`),newVersion:e=>pe(`${O}/${encodeURIComponent(e)}/new-version`),clone:e=>pe(`${O}/${encodeURIComponent(e)}/clone`),remove:e=>X(`${O}/${encodeURIComponent(e)}`,{method:"DELETE"}),restore:e=>pe(`${O}/${encodeURIComponent(e)}/restore`),listPublished:({domain:e,procedureId:t}={})=>X(`${rt}${Mt({domain:e,procedure_id:t})}`),getPublished:e=>{let t=String(e);if(!at.has(t)){let o=Pn(t);at.set(t,o?Promise.resolve(o):X(`${rt}/${encodeURIComponent(e)}`).then(r=>(An(t,r),r)).catch(r=>{throw at.delete(t),r}))}return at.get(t).then(o=>structuredClone(o))}},at=new Map,Mn=300*1e3,Pn=e=>{try{let t=JSON.parse(sessionStorage.getItem(`ai_legal_tpl_${e}`));return t&&Date.now()-t.at<Mn?t.template:null}catch{return null}},An=(e,t)=>{try{sessionStorage.setItem(`ai_legal_tpl_${e}`,JSON.stringify({at:Date.now(),template:t}))}catch{}},ye=(e,t,o)=>Promise.reject(Object.assign(new Error(o),{status:e,code:t})),st=()=>new Date().toISOString(),Pt=0,Re=[],it=(e,{group:t,version:o=1,status:r="draft"}={})=>{Pt+=1;let a={id:`mock-${Pt}`,template_group_id:t||`group-${Pt}`,version:o,status:r,name:e.name,domain:e.domain,procedure_id:e.procedure_id??null,content:structuredClone(e),created_at:st(),updated_at:st(),deleted_at:null};return Re.push(a),a},Q=e=>structuredClone(e),It=e=>Re.find(t=>t.id===e),ve=e=>{let t=It(e);return t&&!t.deleted_at?Promise.resolve(t):ye(404,"TEMPLATE_NOT_FOUND","Kh\xF4ng t\xECm th\u1EA5y m\u1EABu \u0111\u01A1n.")},ke=(e,t)=>Object.assign(e,t,{updated_at:st()}),In={listAdmin:async({domain:e,status:t,includeDeleted:o}={})=>{let r=Re.filter(a=>(!e||a.domain===e)&&(!t||a.status===t)&&(o||!a.deleted_at));return{items:r.map(Q).reverse(),total:r.length}},getAdmin:async e=>Q(await ve(e)),create:async e=>Q(it(e)),update:async(e,t)=>{let o=await ve(e);return Q(ke(o,{content:structuredClone(t),name:t.name,domain:t.domain,procedure_id:t.procedure_id??null}))},publish:async e=>{let t=await ve(e);return["draft","hidden"].includes(t.status)?(Re.filter(o=>o.template_group_id===t.template_group_id&&o!==t&&["published","hidden"].includes(o.status)).forEach(o=>ke(o,{status:"archived"})),Q(ke(t,{status:"published"}))):ye(409,"INVALID_STATUS","Ch\u1EC9 xu\u1EA5t b\u1EA3n \u0111\u01B0\u1EE3c b\u1EA3n nh\xE1p ho\u1EB7c m\u1EABu \u0111ang \u1EA9n.")},hide:async e=>{let t=await ve(e);return t.status!=="published"?ye(409,"INVALID_STATUS","Ch\u1EC9 \u1EA9n \u0111\u01B0\u1EE3c m\u1EABu \u0111ang xu\u1EA5t b\u1EA3n."):Q(ke(t,{status:"hidden"}))},clone:async e=>{let t=await ve(e),o=structuredClone(t.content);return o.name=`${t.name} (B\u1EA3n sao)`,Q(it(o,{status:"draft"}))},newVersion:async e=>{let t=await ve(e),o=Re.filter(a=>a.template_group_id===t.template_group_id&&!a.deleted_at),r=o.find(a=>a.status==="draft");return Q(r||it(t.content,{group:t.template_group_id,version:Math.max(...o.map(a=>a.version))+1}))},remove:async e=>(ke(await ve(e),{deleted_at:st()}),null),restore:async e=>{let t=It(e);return t?Q(ke(t,{deleted_at:null})):ye(404,"TEMPLATE_NOT_FOUND","Kh\xF4ng t\xECm th\u1EA5y m\u1EABu \u0111\u01A1n.")},listPublished:async({domain:e,procedureId:t}={})=>{let o=Re.filter(r=>r.status==="published"&&!r.deleted_at&&(!e||r.domain===e)&&(!t||r.procedure_id===t));return{items:o.map(Q),total:o.length}},getPublished:async e=>{let t=It(e);return t&&t.status==="published"&&!t.deleted_at?Q(t):ye(404,"TEMPLATE_NOT_FOUND","M\u1EABu \u0111\u01A1n kh\xF4ng t\u1ED3n t\u1EA1i ho\u1EB7c \u0111\xE3 ng\u1EEBng s\u1EED d\u1EE5ng.")},previewPdf:()=>ye(501,"MOCK_BINARY_UNAVAILABLE","B\u1EA3n demo ch\u01B0a t\u1EA1o file PDF th\u1EADt. M\u1EDF trang v\u1EDBi ?api=real."),downloadWord:()=>ye(501,"MOCK_BINARY_UNAVAILABLE","B\u1EA3n demo ch\u01B0a t\u1EA1o file Word th\u1EADt. M\u1EDF trang v\u1EDBi ?api=real.")},$n=e=>{let t=new Set;return e.map(([o,r],a)=>({id:`sec_${a+1}`,title:o,order:a+1,blocks:r.map(([c,u],s)=>{let y={...Ce(c,t,u),order:s+1};return t.add(y.instance_id),y})}))},At=(e,t,o,r,a)=>{let c={schema_version:1,name:e,code:t,domain:o,procedure_id:null,sections:$n(r)};return it(c,{status:a})};$t&&(At("H\u1EE3p \u0111\u1ED3ng \u1EE7y quy\u1EC1n","HD-UQ","dat_dai",[["I. B\xEAn \u1EE7y quy\u1EC1n",[["personal_info"],["phone"]]],["II. B\xEAn \u0111\u01B0\u1EE3c \u1EE7y quy\u1EC1n",[["personal_info"],["phone"]]],["III. N\u1ED9i dung \u1EE7y quy\u1EC1n",[["land_parcel"],["free_field",{label:"Ph\u1EA1m vi \u1EE7y quy\u1EC1n",type:"textarea"}],["free_field",{label:"Th\u1EDDi h\u1EA1n \u1EE7y quy\u1EC1n \u0111\u1EBFn ng\xE0y",type:"date"}]]]],"published"),At("Gi\u1EA5y \u0111\u1EC1 ngh\u1ECB \u0111\u0103ng k\xFD h\u1ED9 kinh doanh","01/HKD","ho_kinh_doanh",[["I. Ch\u1EE7 h\u1ED9 kinh doanh",[["personal_info"],["phone"],["email"]]],["II. Th\xF4ng tin h\u1ED9 kinh doanh",[["organization"],["business_lines"],["tax_code"]]]],"published"),At("\u0110\u01A1n \u0111\u1EC1 ngh\u1ECB t\xE1ch th\u1EEDa \u0111\u1EA5t","","dat_dai",[["I. Ng\u01B0\u1EDDi s\u1EED d\u1EE5ng \u0111\u1EA5t",[["personal_info"]]],["II. Th\u1EEDa \u0111\u1EA5t \u0111\u1EC1 ngh\u1ECB t\xE1ch",[["land_parcel"],["free_field",{label:"L\xFD do t\xE1ch th\u1EEDa",type:"textarea"}]]]],"draft"));Fn=$t?In:Dn,Un={dat_dai:"\u0110\u1EA5t \u0111ai",ho_kinh_doanh:"H\u1ED9 kinh doanh",doanh_nghiep:"Doanh nghi\u1EC7p"},Nn={dat_dai:"DD-",ho_kinh_doanh:"HKD-",doanh_nghiep:"DN-"},On={draft:"B\u1EA3n nh\xE1p",published:"\u0110ang xu\u1EA5t b\u1EA3n",hidden:"\u0110\xE3 \u1EA9n",archived:"L\u01B0u tr\u1EEF"}});import{clearSession as Mo,confirmLogout as Po,displayName as Ao,fetchCurrentUser as Io,roleLabel as $o}from"/auth-api.js";var Yt=()=>{let e=document.querySelector(".unav-links"),t=e?.querySelector(".is-active");!t||e.scrollWidth<=e.clientWidth||(e.scrollLeft=t.getBoundingClientRect().left-e.getBoundingClientRect().left+e.scrollLeft-(e.clientWidth-t.offsetWidth)/2)};Yt();window.addEventListener("load",Yt,{once:!0});var Jt=e=>document.querySelector(`link[href="${e}"]`)?Promise.resolve():new Promise(t=>{let o=document.createElement("link");o.rel="stylesheet",o.href=e,o.onload=t,o.onerror=t,document.head.append(o)}),Fo=()=>{try{return JSON.parse(sessionStorage.getItem("ai_legal_user")||"null")}catch{return null}},jt="ai_legal_breadcrumbs",Qt=e=>{try{let t=JSON.parse(sessionStorage.getItem(jt)||"[]");sessionStorage.setItem(jt,JSON.stringify([...t,e.slice(0,60)].slice(-20)))}catch{}};Qt(`open ${location.pathname}`);var Qe=null,Ze=!1,Zt=()=>(Qe||(Qe=Promise.all([Jt("/report-ui.css"),import("/report-ui.js")]).then(([,e])=>(Ze=!0,e)).catch(e=>{throw Qe=null,e})),Qe),De=e=>{["citizen","lawyer"].includes(e?.role)?(document.documentElement.dataset.canReport="true",document.documentElement.dataset.reportRole=e.role,document.dispatchEvent(new Event("ai-legal:report-ready"))):e===null&&(delete document.documentElement.dataset.canReport,delete document.documentElement.dataset.reportRole)},Me=Fo();Me&&De(Me);window.addEventListener("ai-legal:user-ready",e=>{De(e.detail),xt()});window.addEventListener("ai-legal:session-ended",()=>De(null));document.addEventListener("click",e=>{if(!Ze){let c=e.target.closest?.('button, a, [role="button"]'),u=(c?.getAttribute("aria-label")||c?.textContent||"").replace(/\s+/g," ").trim();u&&Qt(`click ${u}`)}let t=e.target.closest?.("[data-report]");if(!t||Ze||document.documentElement.dataset.canReport!=="true")return;e.preventDefault();let o=t.dataset,r=c=>c?c.split(",").map(u=>u.trim()).filter(Boolean):void 0,a={target_type:o.reportTargetType,target_id:o.reportTargetId};Zt().then(c=>o.report==="ticket"?c.openTicket({...a,category:o.reportCategory,reasons:r(o.reportReasons),heading:o.reportHeading}):c.openQuickError({...a,feature_code:o.reportFeature,action:o.reportAction,reason:o.reportReason})).catch(()=>{})},!0);window.addEventListener("ai-legal:api-error",e=>{if(Ze||document.documentElement.dataset.canReport!=="true")return;let t=e.detail;Zt().then(()=>{window.dispatchEvent(new CustomEvent("ai-legal:api-error",{detail:t}))}).catch(()=>{})});var J=document.querySelector("[data-notification-bell]"),yt=!1,Le=null,et=({openAfter:e=!1}={})=>!J||yt?Le||Promise.resolve():(e&&(J.dataset.openOnMount="true"),Le||(Le=Promise.all([Jt("/notification-bell.css"),import("/notification-bell.js")]).then(()=>{yt=!0}).catch(()=>{Le=null})),Le),Uo=()=>{if(!J||J.dataset.mounted||J.dataset.placeholder)return;J.dataset.placeholder="true";let e=document.createElement("button");e.type="button",e.className="nbell-button",e.setAttribute("aria-haspopup","true"),e.setAttribute("aria-expanded","false"),e.setAttribute("aria-label","Th\xF4ng b\xE1o"),e.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.5L4.5 15v1.5h15V15L18 12.5V9a6 6 0 0 0-6-6Zm-2 15.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';let t=document.createElement("span");t.className="nbell-badge",t.setAttribute("aria-hidden","true"),t.hidden=!0,e.append(t),e.addEventListener("pointerenter",()=>{et({openAfter:!1})},{once:!0}),e.addEventListener("click",()=>{et({openAfter:!0})},{once:!0}),J.append(e),J.hidden=!1},Kt=!1,xt=()=>{if(!J||yt||(Uo(),Kt))return;Kt=!0;let e=()=>{typeof window.requestIdleCallback=="function"?window.requestIdleCallback(()=>{et()},{timeout:2500}):window.setTimeout(()=>{et()},1200)};document.readyState==="complete"?e():window.addEventListener("load",e,{once:!0})};Me&&J&&xt();var se=document.querySelector("header.unav[data-public]");if(se){let e=()=>{let a=se.querySelector(".unav-brand");a&&(a.href="/dashboard");let c=se.querySelector("[data-account-link]");c&&(c.href="/dashboard",c.title="V\u1EC1 trang qu\u1EA3n tr\u1ECB");let u=se.querySelector(".unav-links");if(!u||u.dataset.roleNav==="admin")return;u.dataset.roleNav="admin";let s=new URLSearchParams(location.search).get("from"),y=s==="businessforms"||s==="business-form-templates"?"ho-so-ho-kinh-doanh":"ho-so-dat-dai";u.innerHTML=[["tong-quan","/dashboard","T\u1ED5ng quan"],["ho-so-dat-dai","/land-form-templates","H\u1ED3 s\u01A1 \u0111\u1EA5t \u0111ai"],["ho-so-ho-kinh-doanh","/business-form-templates","H\u1ED3 s\u01A1 h\u1ED9 kinh doanh"],["quan-ly-nguoi-dung","/user-management","Qu\u1EA3n l\xFD ng\u01B0\u1EDDi d\xF9ng"],["quan-ly-van-ban-luat","/admin-legal-documents","Qu\u1EA3n l\xFD v\u0103n b\u1EA3n lu\u1EADt"]].map(([g,p,v])=>`<a class="unav-link${g===y?" is-active":""}"${g===y?' aria-current="page"':""} data-path="${g}" href="${p}">${v}</a>`).join("")},t=new URLSearchParams(location.search).get("from");(t==="land-form-templates"||t==="landforms"||t==="land-forms"||t==="businessforms"||t==="business-form-templates")&&e();let o=a=>{a?.role==="admin"&&e();let c={name:Ao(a),role:$o(a.role)};se.querySelectorAll("[data-user-field]").forEach(u=>{u.textContent=c[u.dataset.userField]??""})};Me&&o(Me);let r=await Io().catch(()=>null);r?(o(r),De(r),xt(),se.querySelector("[data-logout]").addEventListener("click",()=>Po(r))):(Mo(),De(null),J&&(J.hidden=!0),se.querySelector("[data-account-link]").hidden=!0,se.querySelector("[data-logout]").hidden=!0,se.querySelector(".unav-login").hidden=!1)}var Pe=matchMedia("(prefers-reduced-motion: reduce)"),eo="pn-prev-active",tt={get:e=>{try{return sessionStorage.getItem(e)}catch{return null}},set:(e,t)=>{try{sessionStorage.setItem(e,t)}catch{}}};function No(e){let t=document.createElement("span");t.className="pill-nav__dot",t.setAttribute("aria-hidden","true");let o=[],r=0,a=0,c=0,u=0,s=0,y=()=>{o=[...e.querySelectorAll("a.unav-link")],o.forEach(d=>{if(d.querySelector(".pill-nav__face"))return;let S=d.textContent.trim();d.textContent="",d.insertAdjacentHTML("beforeend",'<span class="pill-nav__fill" aria-hidden="true"></span><span class="pill-nav__face"></span><span class="pill-nav__face-alt" aria-hidden="true"></span>'),d.querySelector(".pill-nav__face").textContent=S,d.querySelector(".pill-nav__face-alt").textContent=S,d.addEventListener("pointerenter",$=>{$.pointerType!=="touch"&&d.toggleAttribute("data-hover",!0)}),d.addEventListener("pointerleave",()=>d.removeAttribute("data-hover")),d.addEventListener("focus",()=>{d.matches(":focus-visible")&&d.toggleAttribute("data-hover",!0)}),d.addEventListener("blur",()=>d.removeAttribute("data-hover"))}),t.isConnected||e.append(t),g()},g=()=>o.forEach(d=>d.style.setProperty("--pn-fill",`${Math.ceil(2*Math.hypot(d.offsetWidth/2,d.offsetHeight))+2}px`)),p=d=>d.offsetLeft+d.offsetWidth/2,v=()=>o.find(d=>d.getAttribute("aria-current")==="page"||d.classList.contains("is-active")),E=()=>{let d=Math.min(Math.abs(a)/700,2.2);t.style.transform=`translate3d(${r.toFixed(2)}px,0,0) scaleX(${(1+d).toFixed(3)})`,t.style.opacity=c.toFixed(3)},x=d=>{u=0;let S=s?Math.min(.05,(d-s)/1e3):1/60;s=d;let $=v(),F=!1;if($){let q=p($),Z=360,j=1-.5*.3,U=Math.ceil(S*240),G=S/U;for(let xe=0;xe<U;xe++)a+=(-Z*(r-q)-2*j*Math.sqrt(Z)*a)*G,r+=a*G;c+=(1-c)*(1-Math.exp(-S/.1)),F=Math.abs(r-q)>.05||Math.abs(a)>.5||c<.999,F||(r=q,a=0,c=1)}E(),F&&(u=requestAnimationFrame(x))},m=()=>{u||(s=0,u=requestAnimationFrame(x))};y();let L=v();if(L){let d=o.find(S=>S.dataset.path===tt.get(eo));r=p(d&&!Pe.matches?d:L),c=d||Pe.matches?1:0,tt.set(eo,L.dataset.path||""),Pe.matches?(r=p(L),c=1,E()):m()}return new ResizeObserver(()=>{g();let d=v();d&&!u&&(r=p(d),E())}).observe(e),document.fonts?.ready.then(()=>{g();let d=v();d&&!u&&(r=p(d),E())}),new MutationObserver(()=>{(o.some(d=>!d.isConnected)||e.querySelector("a.unav-link:not(:has(.pill-nav__face))"))&&(y(),m())}).observe(e,{childList:!0}),e}var Oo=e=>{Pe.matches||tt.get("pn-intro")||(tt.set("pn-intro","1"),document.querySelector(".unav-brand img")?.animate([{opacity:0,transform:"scale(.6)"},{opacity:1,transform:"scale(1)"}],{duration:700,easing:"cubic-bezier(.34,1.56,.64,1)",fill:"backwards"}),e.querySelectorAll("a.unav-link").forEach((t,o)=>t.animate([{opacity:0,transform:"translateX(-10px)"},{opacity:1,transform:"none"}],{duration:560,delay:200+o*50,easing:"cubic-bezier(.22,1,.36,1)",fill:"backwards"})))},wt=document.querySelector(".unav-brand img");wt?.closest("a")?.addEventListener("pointerenter",e=>{e.pointerType==="touch"||Pe.matches||wt.getAnimations().length||wt.animate([{transform:"rotate(0)"},{transform:"rotate(360deg)"}],{duration:900,easing:"cubic-bezier(.65,0,.25,1)"})});var bt=document.querySelector(".unav-links");bt&&(No(bt),Oo(bt));var Bo={focus:0,part:1,none:2},qo={dots:0,dashes:.45,lines:1},Vo={depth:0,along:1,across:2},Go=[0,.75,.35],to=[[0,0,0,0],[1.9,-4.6,-.08,2.4],[-1.05,2,.12,4.1]],Ho=[1,.5,.55],zo=Math.PI/180,Wo=1/(2*Math.tan(.56/2)),ue=`#version 300 es
precision highp float;
`,Xo=`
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
`,jo=`${ue}
${Xo}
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
  float focalPx = uViewport.y * ${Wo.toFixed(5)} / max(depth, 0.1);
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
}`,Ko=`${ue}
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
}`,oo=`${ue}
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
}`,ot=`${ue}
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`,Yo=`${ue}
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
}`,Jo=`${ue}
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
}`,Qo=`${ue}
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
}`,Zo=`${ue}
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
}`,en=["uTime","uTwist","uRoll","uWaves","uWidth","uRibbon","uOrient","uScale","uPlace","uVolume"],tn=[...en,"uViewProj","uEye","uViewport","uDpr","uFibers","uDots","uFlow","uSize","uFocus","uDof","uMaxCoc","uFocal","uIntro","uPulse","uHover","uPart","uDotLength","uSparkle","uDepthSpread","uGain","uTips","uTint","uGradient","uFold","uGlowColor","uLineColor","uSecondaryColor"],on=["uViewProj","uViewport","uDpr","uTime","uSize","uFocus","uDof","uMaxCoc","uFocal","uIntro","uSparkle","uScale","uGradient","uGain","uGlowColor","uLineColor","uSecondaryColor"],_t=["uSource","uTexel"],nn=["uScene","uBloom","uGlow","uBrightness","uLightMode","uGrain","uVignette","uFrame","uView","uDpr"],N=(e,t,o)=>Math.min(o,Math.max(t,e)),no=(e,t,o)=>{let r=e.createShader(t);return r?(e.shaderSource(r,o),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(e.deleteShader(r),null)):null},Ee=(e,t,o,r)=>{let a=no(e,e.VERTEX_SHADER,t),c=no(e,e.FRAGMENT_SHADER,o),u=e.createProgram();if(!a||!c||!u)return null;if(e.attachShader(u,a),e.attachShader(u,c),e.linkProgram(u),e.deleteShader(a),e.deleteShader(c),!e.getProgramParameter(u,e.LINK_STATUS))return e.deleteProgram(u),null;let s={};for(let y of r)s[y]=e.getUniformLocation(u,y);return{program:u,uniforms:s}},rn=(e,t,o,r)=>{let a=1/Math.tan(e/2),c=1/(o-r);return[a/t,0,0,0,0,a,0,0,0,0,(r+o)*c,-1,0,0,2*r*o*c,0]},an=(e,t)=>{let o=new Array(16);for(let r=0;r<4;r+=1)for(let a=0;a<4;a+=1)o[r*4+a]=e[a]*t[r*4]+e[4+a]*t[r*4+1]+e[8+a]*t[r*4+2]+e[12+a]*t[r*4+3];return o},sn=(e,t,o)=>{let r=Math.cos(e),a=Math.sin(e),c=Math.cos(t),u=Math.sin(t),s=Math.cos(o),y=Math.sin(o),g=[r,0,-a,0,1,0,a,0,r],p=[1,0,0,0,c,u,0,-u,c],v=[s,y,0,-y,s,0,0,0,1],E=(x,m)=>{let L=new Array(9);for(let d=0;d<3;d+=1)for(let S=0;S<3;S+=1)L[d*3+S]=x[S]*m[d*3]+x[3+S]*m[d*3+1]+x[6+S]*m[d*3+2];return L};return E(v,E(p,g))},cn=(e,t)=>[e[0]*t[0]+e[3]*t[1]+e[6]*t[2],e[1]*t[0]+e[4]*t[1]+e[7]*t[2],e[2]*t[0]+e[5]*t[1]+e[8]*t[2]];function ln(e,t={}){let{glowColor:o="#8b5cf6",lineColor:r,secondaryColor:a,gradient:c="depth",speed:u=.5,scale:s=1,rotation:y=18,rollSpeed:g=.15,layers:p=3,waves:v=1,twist:E=1.2,threads:x=72,volume:m=.7,spread:L=1,density:d=1,thickness:S=1,flow:$=.4,fiberStyle:F="dots",tips:q=0,foldGlow:Z=1,perspective:j=.65,depthOfField:U=.85,focusDepth:G=0,particles:xe=.5,sparkle:Ue=.5,glow:Ne=.8,brightness:ce=1,vignette:ct=.3,grain:Oe=.06,mouseInteraction:Be=!0,hoverEffect:qe="focus",mouseStrength:Ve=1,pulseOnClick:Ge=!0,intro:He=!0,lightMode:ze=!1,paused:We=!1,dpr:Xe}=t,C={current:{glowColor:String(o),lineColor:r?String(r):"",secondaryColor:a?String(a):"",gradient:Vo[c]??0,speed:Math.max(0,u),scale:N(s,.3,3),rotation:y*zo,rollSpeed:g,layers:N(Math.round(p),1,3),waves:Math.max(0,v),twist:Math.max(0,E),threads:N(Math.round(x),6,180),volume:N(m,0,2),spread:N(L,.2,3),density:N(d,.2,3),thickness:N(S,.2,4),flow:$,dotLength:qo[F]??0,tips:N(q,0,1),foldGlow:N(Z,0,3),perspective:N(j,0,1),depthOfField:N(U,0,2),focusDepth:N(G,-1,1),particles:N(xe,0,2),sparkle:N(Ue,0,2),glow:Math.max(0,Ne),brightness:Math.max(0,ce),vignette:N(ct,0,1),grain:Math.max(0,Oe),mouseInteraction:Be,hover:Bo[qe]??0,mouseStrength:Math.max(0,Ve),pulseOnClick:Ge,intro:He,lightMode:ze,paused:We,dpr:Xe}},z={current:null},W={current:document.createElement("div")},ee={current:document.createElement("canvas")};W.current.className="ghost-fibers-container",ee.current.className="ghost-fibers-canvas",ee.current.setAttribute("aria-hidden","true"),W.current.append(ee.current),e.append(W.current);let M=(()=>{let oe=W.current,A=ee.current,n=A?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!oe||!A||!n)return()=>{};let ne=!!n.getExtension("EXT_color_buffer_float"),he=Ee(n,jo,oo,tn),je=Ee(n,Ko,oo,on),lt=Ee(n,ot,Yo,_t),ut=Ee(n,ot,Jo,_t),dt=Ee(n,ot,Qo,_t),Ke=Ee(n,ot,Zo,nn);if(!he||!je||!lt||!ut||!dt||!Ke)return()=>{};let So=ne?n.RGBA16F:n.RGBA8,Ft=()=>({texture:null,framebuffer:n.createFramebuffer(),width:0,height:0}),Ut=(i,f,h)=>{if(i.texture&&i.width===f&&i.height===h)return;i.texture&&n.deleteTexture(i.texture);let w=n.createTexture();n.bindTexture(n.TEXTURE_2D,w),n.texStorage2D(n.TEXTURE_2D,1,So,f,h),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.bindFramebuffer(n.FRAMEBUFFER,i.framebuffer),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,w,0),i.texture=w,i.width=f,i.height=h},le=Ft(),K=Array.from({length:5},Ft),ft=n.createVertexArray(),pt=document.createElement("canvas");pt.width=1,pt.height=1;let we=pt.getContext("2d",{willReadFrequently:!0}),Te=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,l={time:0,roll:0,flow:0,frame:0,intro:C.current.intro&&!Te?0:2.6,width:1,height:1,fit:1,colorKey:"",glow:[.55,.36,.96],line:[1,.85,.98],secondary:[.44,.29,.77],pointer:{x:0,y:0,inside:!1},hover:{x:0,y:0,presence:0,placed:!1},look:{x:0,y:0,vx:0,vy:0},focus:7.5+C.current.focusDepth*3,pulse:{s:0,age:9,strength:0,ribbon:0},camera:null},be=0,_e=0,Ye=!0,ht=!0,mt=(i,f)=>{if(!we||!i)return f;let h=/^[0-9a-f]{3,8}$/i.test(i)?`#${i}`:i;we.clearRect(0,0,1,1),we.fillStyle="#000000",we.fillStyle=h,we.fillRect(0,0,1,1);let[w,D,k]=we.getImageData(0,0,1,1).data;return[w/255,D/255,k/255]},Co=i=>{let f=`${i.glowColor}|${i.lineColor}|${i.secondaryColor}|${i.lightMode}`;f!==l.colorKey&&(l.colorKey=f,l.glow=mt(i.glowColor,[.55,.36,.96]),l.secondary=i.secondaryColor?mt(i.secondaryColor,l.glow):l.glow.map(h=>h*.8),i.lineColor?l.line=mt(i.lineColor,l.glow):l.line=i.lightMode?l.glow:l.glow.map(h=>h+(1-h)*.72))},ko=(i,f,h,w)=>{let D=to[h],k=D[3],T=i*24,I=w*(.52*Math.sin(T*.43+f*.31+k)+.26*Math.sin(T*.79-f*.23+1.3+k*.7))+D[0]+T*D[2],Y=w*.65*Math.sin(T*.33+f*.19+.7+k*1.3)+D[1];return[T,I,Y]},Ro=i=>{let f=l.width/Math.max(l.height,1),h=[0,0,7.5],w=rn(.56,f,.1,60),D=[1,0,0,0,0,1,0,0,0,0,1,0,-h[0],-h[1],-h[2],1],k=sn(i.perspective*.85+l.look.x*.22,.12-l.look.y*.14,i.rotation);return{eye:h,viewProj:an(w,D),orient:k}},To=(i,f)=>{let h=i.viewProj,w=h[0]*f[0]+h[4]*f[1]+h[8]*f[2]+h[12],D=h[1]*f[0]+h[5]*f[1]+h[9]*f[2]+h[13],k=h[3]*f[0]+h[7]*f[1]+h[11]*f[2]+h[15];return{x:(w/k*.5+.5)*l.width,y:(.5-D/k*.5)*l.height,depth:k}},Nt=(i,f,h)=>{let w=l.camera;if(!w)return null;let D=null;for(let k=0;k<i.layers;k+=1)for(let T=0;T<=96;T+=1){let I=T/96-.5,Y=ko(I,l.time,k,i.waves).map(V=>V*i.scale*l.fit),_=cn(w.orient,Y),re=To(w,_),ae=Math.hypot(re.x-f,re.y-h);(!D||ae<D.gap)&&(D={gap:ae,s:I,ribbon:k,depth:re.depth})}return D},Ot=()=>{let i=C.current,f=Math.max(1,oe.clientWidth),h=Math.max(1,oe.clientHeight),w=Math.min(i.dpr||window.devicePixelRatio||1,2),D=Math.max(f,h)*w,k=D>2400?w*2400/D:w,T=Math.max(1,Math.round(f*k)),I=Math.max(1,Math.round(h*k));(A.width!==T||A.height!==I)&&(A.width=T,A.height=I),l.width=f,l.height=h,l.fit=N(f/h/1.5,.6,1),vt()},gt=(i,f,h,w)=>{n.bindFramebuffer(n.FRAMEBUFFER,f.framebuffer),n.viewport(0,0,f.width,f.height),n.useProgram(i.program),n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_2D,h.texture),n.uniform1i(i.uniforms.uSource,0),n.uniform2f(i.uniforms.uTexel,w[0],w[1]),n.drawArrays(n.TRIANGLES,0,3)},vt=()=>{let i=C.current;Co(i);let f=Ro(i);l.camera=f;let h=A.height/Math.max(l.height,1),w=i.paused||Te?1:N(l.intro/2.6,0,1),D=1-(1-w)*(1-w)*(1-w);Ut(le,A.width,A.height),n.bindVertexArray(ft),n.bindFramebuffer(n.FRAMEBUFFER,le.framebuffer),n.viewport(0,0,A.width,A.height),n.clearColor(0,0,0,0),n.clear(n.COLOR_BUFFER_BIT),n.enable(n.BLEND),n.blendFunc(n.ONE,n.ONE);let k=Math.round(260*i.density),T=22*N(Math.sqrt(56e3/(i.threads*k*i.layers)),.45,1),I=Math.max(.8*i.thickness,.45)**2/.64,Y=Math.pow(i.threads/72*i.density*I,-.75);n.useProgram(he.program);let _=he.uniforms;n.uniform1f(_.uTime,l.time),n.uniform1f(_.uTwist,i.twist),n.uniform1f(_.uRoll,l.roll),n.uniform1f(_.uWaves,i.waves),n.uniform1f(_.uWidth,.62*i.spread),n.uniformMatrix3fv(_.uOrient,!1,f.orient),n.uniform1f(_.uScale,i.scale*l.fit),n.uniformMatrix4fv(_.uViewProj,!1,f.viewProj),n.uniform3f(_.uEye,f.eye[0],f.eye[1],f.eye[2]),n.uniform2f(_.uViewport,A.width,A.height),n.uniform1f(_.uDpr,h),n.uniform1f(_.uFibers,i.threads),n.uniform1f(_.uDots,k),n.uniform1f(_.uFlow,l.flow),n.uniform1f(_.uSize,1.6*i.thickness),n.uniform1f(_.uFocus,l.focus),n.uniform1f(_.uDof,i.depthOfField),n.uniform1f(_.uMaxCoc,T),n.uniform1f(_.uFocal,7.5),n.uniform1f(_.uIntro,D),n.uniform4f(_.uPulse,l.pulse.s,l.pulse.age,l.pulse.strength,l.pulse.ribbon),n.uniform4f(_.uHover,l.hover.x*h,(l.height-l.hover.y)*h,140*h,l.hover.presence*i.mouseStrength),n.uniform1f(_.uPart,i.hover===1?1:0),n.uniform1f(_.uDotLength,i.dotLength),n.uniform1f(_.uSparkle,i.sparkle),n.uniform1f(_.uDepthSpread,.12),n.uniform1f(_.uVolume,i.volume),n.uniform3f(_.uGlowColor,l.glow[0],l.glow[1],l.glow[2]),n.uniform3f(_.uLineColor,l.line[0],l.line[1],l.line[2]),n.uniform3f(_.uSecondaryColor,l.secondary[0],l.secondary[1],l.secondary[2]),n.uniform1f(_.uTips,i.tips),n.uniform1f(_.uGradient,i.gradient),n.uniform1f(_.uFold,i.foldGlow);for(let b=0;b<i.layers;b+=1){let ie=to[b];n.uniform1f(_.uRibbon,b),n.uniform4f(_.uPlace,ie[0],ie[1],ie[2],ie[3]),n.uniform1f(_.uGain,Ho[b]*Y),n.uniform1f(_.uTint,Go[b]),n.drawArraysInstanced(n.TRIANGLE_STRIP,0,4,i.threads*k)}let re=Math.round(420*i.particles);if(re>0){n.useProgram(je.program);let b=je.uniforms;n.uniformMatrix4fv(b.uViewProj,!1,f.viewProj),n.uniform2f(b.uViewport,A.width,A.height),n.uniform1f(b.uDpr,h),n.uniform1f(b.uTime,l.time),n.uniform1f(b.uSize,2.2*i.thickness),n.uniform1f(b.uFocus,l.focus),n.uniform1f(b.uDof,i.depthOfField),n.uniform1f(b.uMaxCoc,22),n.uniform1f(b.uFocal,7.5),n.uniform1f(b.uIntro,D),n.uniform1f(b.uSparkle,i.sparkle),n.uniform1f(b.uScale,i.scale*l.fit),n.uniform1f(b.uGradient,i.gradient),n.uniform1f(b.uGain,1/i.thickness),n.uniform3f(b.uGlowColor,l.glow[0],l.glow[1],l.glow[2]),n.uniform3f(b.uLineColor,l.line[0],l.line[1],l.line[2]),n.uniform3f(b.uSecondaryColor,l.secondary[0],l.secondary[1],l.secondary[2]),n.drawArraysInstanced(n.TRIANGLE_STRIP,0,4,re)}n.disable(n.BLEND);let ae=i.glow>.001&&!i.lightMode;if(n.bindVertexArray(ft),ae){K.forEach((b,ie)=>{Ut(b,Math.max(1,Math.round(A.width/2**(ie+1))),Math.max(1,Math.round(A.height/2**(ie+1))))}),gt(lt,K[0],le,[.5/le.width,.5/le.height]);for(let b=1;b<5;b+=1)gt(ut,K[b],K[b-1],[1/K[b-1].width,1/K[b-1].height]);n.enable(n.BLEND),n.blendFunc(n.ONE,n.ONE);for(let b=4;b>0;b-=1)gt(dt,K[b-1],K[b],[.5/K[b].width,.5/K[b].height]);n.disable(n.BLEND)}n.bindFramebuffer(n.FRAMEBUFFER,null),n.viewport(0,0,A.width,A.height),n.clearColor(0,0,0,0),n.clear(n.COLOR_BUFFER_BIT),n.useProgram(Ke.program);let V=Ke.uniforms;n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_2D,le.texture),n.activeTexture(n.TEXTURE1),n.bindTexture(n.TEXTURE_2D,ae?K[0].texture:le.texture),n.uniform1i(V.uScene,0),n.uniform1i(V.uBloom,1),n.uniform1f(V.uGlow,ae?i.glow:0),n.uniform1f(V.uBrightness,i.brightness),n.uniform1f(V.uLightMode,i.lightMode?1:0),n.uniform1f(V.uGrain,i.grain),n.uniform1f(V.uVignette,i.vignette),n.uniform1f(V.uFrame,l.frame%977),n.uniform2f(V.uView,A.width,A.height),n.uniform1f(V.uDpr,h),n.drawArrays(n.TRIANGLES,0,3),n.activeTexture(n.TEXTURE1),n.bindTexture(n.TEXTURE_2D,null),n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_2D,null),n.bindVertexArray(null)},Bt=i=>{if(be=0,!ht||!Ye||document.hidden)return;let f=C.current,h=_e?(i-_e)/1e3:1/60,w=Math.min(.05,h);_e=i;let D=!f.paused&&!Te;D?(l.frame+=1,l.time+=w*f.speed,l.roll+=w*f.speed*f.rollSpeed,l.flow+=w*f.flow*12,l.intro+=Math.min(h,1)):l.intro<2.6&&(l.intro=2.6),l.pulse.age+=w,l.pulse.strength=Math.max(0,1-l.pulse.age/1.8)**2;let{pointer:k,hover:T,look:I}=l,Y=f.mouseInteraction&&k.inside&&!Te;Y&&!T.placed&&(T.x=k.x,T.y=k.y,T.placed=!0),T.x+=(k.x-T.x)*(1-Math.exp(-w/.08)),T.y+=(k.y-T.y)*(1-Math.exp(-w/.08));let _=Y?1:0;T.presence+=(_-T.presence)*(1-Math.exp(-w/(_>T.presence?.3:.6))),!Y&&T.presence<.001&&(T.placed=!1);let re=Y?(k.x/l.width-.5)*.5:0,ae=Y?(.5-k.y/l.height)*.5:0;I.vx+=(30*(re-I.x)-11*I.vx)*w,I.vy+=(30*(ae-I.y)-11*I.vy)*w,I.x+=I.vx*w,I.y+=I.vy*w;let V=7.5+f.focusDepth*3,b=V;if(Y&&f.hover===0){let Xt=Nt(f,T.x,T.y);Xt&&(b=V+(Xt.depth-V)*T.presence*Math.min(1,f.mouseStrength))}l.focus+=(b-l.focus)*(1-Math.exp(-w/.35)),vt();let ie=Math.abs(_-T.presence)>.002||Math.abs(re-I.x)>2e-4||Math.abs(ae-I.y)>2e-4||Math.abs(b-l.focus)>.001||l.pulse.strength>.001;D||ie?be=requestAnimationFrame(Bt):_e=0},me=()=>{!be&&ht&&Ye&&!document.hidden&&(be=requestAnimationFrame(Bt))},qt=i=>{let f=oe.getBoundingClientRect(),h=i.clientX-f.left,w=i.clientY-f.top;l.pointer.x=h,l.pointer.y=w,l.pointer.inside=h>=0&&w>=0&&h<=f.width&&w<=f.height,me()},Vt=i=>{let f=C.current;if(!f.mouseInteraction||!f.pulseOnClick||i.button!==0||Te||i.target instanceof Element&&i.target.closest('a, button, input, textarea, select, label, [role="button"]'))return;let h=oe.getBoundingClientRect(),w=i.clientX-h.left,D=i.clientY-h.top;if(w<0||D<0||w>h.width||D>h.height)return;let k=Nt(f,w,D);k&&(l.pulse={s:k.s,age:0,strength:1,ribbon:k.ribbon}),me()},Gt=()=>{l.pointer.inside=!1,me()},Ht=()=>{_e=0,me()},zt=new ResizeObserver(Ot);zt.observe(oe);let Wt=new IntersectionObserver(i=>{Ye=i.some(f=>f.isIntersecting),Ye&&(_e=0,me())});return Wt.observe(oe),window.addEventListener("pointermove",qt,{passive:!0}),window.addEventListener("pointerdown",Vt),document.documentElement.addEventListener("pointerleave",Gt),document.addEventListener("visibilitychange",Ht),Ot(),me(),z.current=()=>{be||vt(),me()},()=>{ht=!1,cancelAnimationFrame(be),z.current=null,zt.disconnect(),Wt.disconnect(),window.removeEventListener("pointermove",qt),window.removeEventListener("pointerdown",Vt),document.documentElement.removeEventListener("pointerleave",Gt),document.removeEventListener("visibilitychange",Ht),n.deleteVertexArray(ft),[le,...K].forEach(i=>{i.texture&&n.deleteTexture(i.texture),n.deleteFramebuffer(i.framebuffer)}),[he,je,lt,ut,dt,Ke].forEach(i=>n.deleteProgram(i.program))}})();return()=>{M(),W.current.remove()}}var Ae=document.querySelector(".unav-top"),un=!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData&&!(typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=2);if(Ae&&un&&!Ae.querySelector(".unav-fibers")){let e=()=>{if(!Ae.isConnected||Ae.querySelector(".unav-fibers"))return;let o=document.createElement("div");o.className="unav-fibers",o.setAttribute("aria-hidden","true"),Ae.prepend(o);let r=!0;try{r=!sessionStorage.getItem("gf-intro"),sessionStorage.setItem("gf-intro","1")}catch{}ln(o,{glowColor:"#ff9a8f",secondaryColor:"#e0525a",lineColor:"#fff1ec",gradient:"along",layers:2,threads:44,density:.7,thickness:.9,scale:1,rotation:4,perspective:.55,waves:.8,twist:.9,speed:.28,flow:.25,rollSpeed:.1,depthOfField:.6,particles:.15,sparkle:.35,glow:.55,brightness:1,vignette:.3,grain:.03,hoverEffect:"focus",mouseStrength:.8,pulseOnClick:!1,intro:r})},t=()=>"requestIdleCallback"in window?requestIdleCallback(e,{timeout:2500}):setTimeout(e,600);document.readyState==="complete"?t():window.addEventListener("load",t,{once:!0})}var dn=`#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`,fn=`#version 300 es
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
}`,te=(e,t,o)=>Math.min(o,Math.max(t,e)),Et=e=>{let t=String(e||"").trim(),o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(t);if(o){let r=o[1].length===3?o[1].replace(/./g,a=>a+a):o[1];return[0,2,4].map(a=>parseInt(r.slice(a,a+2),16)/255)}return[1,1,1]},ro=(e,t,o)=>{let r=e.createShader(t);return r?(e.shaderSource(r,o),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(console.error(e.getShaderInfoLog(r)),e.deleteShader(r),null)):null},pn=e=>{let t=ro(e,e.VERTEX_SHADER,dn),o=ro(e,e.FRAGMENT_SHADER,fn),r=t&&o?e.createProgram():null;if(!t||!o||!r)return t&&e.deleteShader(t),o&&e.deleteShader(o),null;if(e.attachShader(r,t),e.attachShader(r,o),e.linkProgram(r),e.deleteShader(t),e.deleteShader(o),!e.getProgramParameter(r,e.LINK_STATUS))return console.error(e.getProgramInfoLog(r)),e.deleteProgram(r),null;let a={},c=e.getProgramParameter(r,e.ACTIVE_UNIFORMS);for(let u=0;u<c;u++){let s=e.getActiveUniform(r,u);s&&(a[s.name.replace(/\[0\]$/,"")]=e.getUniformLocation(r,s.name))}return{program:r,uniforms:a}},hn={color1:"#ffffff",color2:"#ffffff",color3:"#ffffff",colorCycleSpeed:1,speed:.3,lineCount:72,lineWidth:1.3,glow:.6,brightness:1,highlight:1,highlightWidth:1,warpIntensity:1,warpScale:1,rotation:-33,edgeFade:0,enableMouseInteraction:!0,mouseInfluence:2,clickRipple:!0,intro:!0,lightMode:!1,opacity:1,maxDevicePixelRatio:2},mn=e=>({color1:Et(e.color1),color2:Et(e.color2),color3:Et(e.color3),cycleSpeed:e.colorCycleSpeed,speed:Math.max(0,e.speed),lines:te(e.lineCount,2,400),width:te(e.lineWidth,.25,12),glow:Math.max(0,e.glow),brightness:Math.max(0,e.brightness),highlight:te(e.highlight,0,1),highlightWidth:te(e.highlightWidth,.2,5),warp:te(e.warpIntensity,0,3),scale:te(e.warpScale,.2,4),rotation:e.rotation*Math.PI/180,edge:te(e.edgeFade,0,1),mouse:e.enableMouseInteraction,influence:te(e.mouseInfluence,0,3),clickRipple:e.clickRipple,intro:e.intro,light:e.lightMode,opacity:te(e.opacity,0,1),maxRatio:te(e.maxDevicePixelRatio,.5,3)});function gn(e,t={}){let o=mn({...hn,...t}),r=document.createElement("canvas");r.className="line-waves__canvas",r.setAttribute("aria-hidden","true"),e.classList.add("line-waves"),e.appendChild(r);let a=()=>{},c=u=>{let s=r.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"low-power"}),y=s?pn(s):null;if(!s||!y){r.remove();return}let g=window.matchMedia("(prefers-reduced-motion: reduce)").matches,p=s.createVertexArray(),v={width:1,height:1,ratio:1},E={x:0,y:0,inside:!1},x={x:0,y:0,presence:0,ready:!1},m=[],L=new Float32Array(16),d=Math.random()*60,S=0,$=o.intro&&!g&&u===0?0:1,F=0,q=0,Z=!1,j=document.visibilityState!=="hidden",U=!1,G=!0,xe=()=>{let P=e.getBoundingClientRect(),C=Math.max(1,P.width),z=Math.max(1,P.height),W=Math.min(window.devicePixelRatio||1,o.maxRatio,Math.sqrt(24e5/(C*z))),ee=Math.max(1,Math.round(C*W)),M=Math.max(1,Math.round(z*W));(r.width!==ee||r.height!==M)&&(r.width=ee,r.height=M),v.width=C,v.height=z,v.ratio=ee/C},Ue=(P,C)=>[(P-v.width/2)/v.height,(v.height/2-C)/v.height],Ne=P=>{if(F=0,G&&(G=!1,xe()),U)return;let C=te((P-q)/1e3||0,0,.05);q=Math.max(q,P),g||(d+=C*o.speed*2.5,S+=C*o.speed*o.cycleSpeed*.05),$<1&&($=Math.min(1,$+C/1.8));let z=o.mouse&&E.inside&&!g;if(z){let[n,ne]=Ue(E.x,E.y);x.ready||(x.x=n,x.y=ne,x.ready=!0);let he=1-Math.exp(-C*10);x.x+=(n-x.x)*he,x.y+=(ne-x.y)*he}let W=z?1:0;x.presence+=(W-x.presence)*(1-Math.exp(-C*5)),x.presence<.002&&!z&&(x.ready=!1);for(let n=m.length-1;n>=0;n--)m[n].age+=C,m[n].age>2.6&&m.splice(n,1);L.fill(0),m.forEach((n,ne)=>{L[ne*4]=n.x,L[ne*4+1]=n.y,L[ne*4+2]=n.age,L[ne*4+3]=1});let ee=1-Math.pow(1-$,3);s.viewport(0,0,r.width,r.height),s.useProgram(y.program),s.bindVertexArray(p);let M=y.uniforms;s.uniform2f(M.uResolution,r.width,r.height),s.uniform1f(M.uPixel,v.ratio),s.uniform1f(M.uTime,d),s.uniform1f(M.uLines,o.lines),s.uniform1f(M.uWidth,o.width),s.uniform1f(M.uGlow,o.glow),s.uniform1f(M.uBrightness,o.brightness),s.uniform1f(M.uHighlight,o.highlight),s.uniform1f(M.uHighlightWidth,o.highlightWidth),s.uniform1f(M.uWarp,o.warp*(.25+.75*ee)),s.uniform1f(M.uScale,o.scale),s.uniform1f(M.uRotation,o.rotation),s.uniform3f(M.uColor1,o.color1[0],o.color1[1],o.color1[2]),s.uniform3f(M.uColor2,o.color2[0],o.color2[1],o.color2[2]),s.uniform3f(M.uColor3,o.color3[0],o.color3[1],o.color3[2]),s.uniform1f(M.uCycle,S),s.uniform1f(M.uEdge,o.edge),s.uniform4f(M.uMouse,x.x,x.y,x.presence*o.influence*.16,.2),s.uniform4fv(M.uRipples,L),s.uniform1f(M.uReveal,ee),s.uniform1f(M.uLight,o.light?1:0),s.uniform1f(M.uOpacity,o.opacity),s.drawArrays(s.TRIANGLES,0,3);let oe=Math.abs(W-x.presence)>.002;(o.speed>0&&!g||$<1||oe||m.length>0||z)&&Z&&j&&(F=requestAnimationFrame(Ne))},ce=()=>{F||U||!Z||!j||(q=performance.now(),F=requestAnimationFrame(Ne))},ct=()=>{G=!0,ce()},Oe=P=>{let C=e.getBoundingClientRect();return{x:P.clientX-C.left,y:P.clientY-C.top,inside:P.clientX>=C.left&&P.clientX<=C.right&&P.clientY>=C.top&&P.clientY<=C.bottom}},Be=P=>{if(P.pointerType!=="mouse")return;let C=Oe(P);E.x=C.x,E.y=C.y,E.inside=C.inside,ce()},qe=P=>{let C=Oe(P);if(!C.inside||!o.clickRipple||g)return;let[z,W]=Ue(C.x,C.y);m.push({x:z,y:W,age:0}),m.length>4&&m.shift(),ce()},Ve=()=>{E.inside=!1,ce()};window.addEventListener("pointermove",Be,{passive:!0}),window.addEventListener("pointerdown",qe,{passive:!0}),document.documentElement.addEventListener("pointerleave",Ve);let Ge=P=>{P.preventDefault(),U=!0,cancelAnimationFrame(F),F=0},He=()=>{a(),c(u+1)};r.addEventListener("webglcontextlost",Ge),r.addEventListener("webglcontextrestored",He);let ze=new ResizeObserver(ct);ze.observe(e);let We=new IntersectionObserver(P=>{Z=P.some(C=>C.isIntersecting),ce()});We.observe(e);let Xe=()=>{j=document.visibilityState!=="hidden",ce()};document.addEventListener("visibilitychange",Xe),a=()=>{cancelAnimationFrame(F),ze.disconnect(),We.disconnect(),window.removeEventListener("pointermove",Be),window.removeEventListener("pointerdown",qe),document.documentElement.removeEventListener("pointerleave",Ve),document.removeEventListener("visibilitychange",Xe),r.removeEventListener("webglcontextlost",Ge),r.removeEventListener("webglcontextrestored",He),s.isContextLost()||(s.deleteVertexArray(p),s.deleteProgram(y.program))}};return c(0),()=>{a(),r.remove()}}var Ie=document.querySelector("footer.ufoot"),vn=!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData&&!(typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=2);if(Ie&&vn&&!Ie.querySelector(".ufoot-waves")){let e=()=>{if(!Ie.isConnected||Ie.querySelector(".ufoot-waves"))return;let o=document.createElement("div");o.className="ufoot-waves",o.setAttribute("aria-hidden","true"),Ie.prepend(o);let r=document.body.matches(".user-photo-theme, .app-page"),a={speed:.22,lineCount:36,lineWidth:1.1,glow:.5,brightness:1.1,highlight:1,highlightWidth:1.7,warpIntensity:1.1,warpScale:1.3,rotation:-14,edgeFade:.25,mouseInfluence:1.8,clickRipple:!1};gn(o,r?{...a,color1:"#e0525a",color2:"#b91c1c",color3:"#f08a8f",opacity:.75}:{...a,color1:"#93000b",color2:"#b91c1c",color3:"#4a0a10",lightMode:!0,opacity:.55})},t=()=>"requestIdleCallback"in window?requestIdleCallback(e,{timeout:2500}):setTimeout(e,600);document.readyState==="complete"?t():window.addEventListener("load",t,{once:!0})}var io={land:"\u0110\u1EA5t \u0111ai & B\u1EA5t \u0111\u1ED9ng s\u1EA3n",business:"Doanh nghi\u1EC7p & H\u1ED9 kinh doanh",cooperative:"H\u1EE3p t\xE1c x\xE3",social_insurance:"B\u1EA3o hi\u1EC3m x\xE3 h\u1ED9i"},yn={source:"B\u1EA3n ngu\u1ED3n \xB7 Ch\u1EC9 xem",needs_review:"C\u1EA7n r\xE0 so\xE1t n\u1ED9i dung",specific_case:"M\u1EABu cho t\xECnh hu\u1ED1ng ri\xEAng"},kt={"coop-branch-registration":"HTX-001","vat-declaration":"DN-012","household-certificate-reissue":"HKD-003","social-insurance-authorization":"BHXH-001","land-allocation-rental":"DD-013","land-dispute-mediation":"DD-014","land-survey":"DD-015","agricultural-land-term-confirmation":"DD-016","land-allocation-method-change":"DD-017","topsoil-plan":"DD-022"},nt=e=>e.code||e.procedure_code||kt[e.key]||kt[e.procedure]||"",xn=e=>{let t=nt(e),o=(e?.name||"").trim();return t?!o||o===t?t:`${t} \xB7 ${o}`:o},Rt=e=>e.procedures||[{key:e.procedure,code:e.procedure_code??kt[e.procedure]??e.procedure,name:e.procedure_name}];var St=e=>String(e||"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim(),Tt=(e,t)=>!St(e)||St(e).includes(St(t)),so=(e,t)=>Tt(e?.name,t)?nt(e):xn(e);var Ct=null,ao=0,$e=null,wn=3e5;async function co(e=fetch,t=!1){let o=e===fetch,r=Date.now();if(o&&!t&&Ct&&r-ao<wn)return Ct;if(o&&!t&&$e)return $e;let a=async()=>{let u=await e(t?"/api/reference-catalog?refresh=1":"/api/reference-catalog",{cache:"no-cache"});if(!u.ok)throw new Error("REFERENCE_CATALOG_UNAVAILABLE");let s=await u.json(),y=s.data||s;if(!y.read_only||!Array.isArray(y.items)||y.items.some(g=>typeof g.id!="string"||typeof g.name!="string"||typeof g.text!="string"||g.procedure&&(typeof g.procedure!="string"||typeof g.procedure_name!="string"||!g.procedure_name.trim())||g.view_only!==!0||g.can_fill!==!1||!yn[g.content_status]||!Array.isArray(g.procedures)||!g.procedures.length||!Array.isArray(g.pages)||!g.pages.length||g.pages.length!==g.page_count||!Array.isArray(g.page_dimensions)||g.page_dimensions.length!==g.pages.length||g.page_dimensions.some(p=>!Number.isFinite(p.width)||p.width<=0||!Number.isFinite(p.height)||p.height<=0)||g.pages.some((p,v)=>!/^\/reference-templates\/[a-z0-9-]+\.png$/.test(p)&&(!/^\/api\/reference-assets\/[0-9a-f-]{36}-page-[1-9][0-9]{0,2}\.png$/.test(p)||p!==`/api/reference-assets/${g.id}-page-${v+1}.png`))))throw new Error("REFERENCE_CATALOG_INVALID");return o&&(Ct=y,ao=Date.now()),y};return o&&!t?($e=a().finally(()=>{$e=null}),$e):a()}function bn(e){if(e?.pdf&&typeof e.pdf=="string")return e.pdf;if(e?.pdf_url&&typeof e.pdf_url=="string")return e.pdf_url;if(Array.isArray(e?.pages)&&e.pages.length>0){let t=e.pages[0],o=String(t).match(/^(\/reference-templates\/)([a-f0-9]+)-page-/i);if(o)return`${o[1]}${o[2]}.pdf`;let r=String(t).match(/^(\/api\/reference-assets\/)([a-z0-9-]+?)-page-/i);if(r)return`${r[1]}${r[2]}.pdf`}return e?.id?`/api/reference-assets/${e.id}.pdf`:null}function _n(e){return String(e||"bieu-mau").replace(/[/\\?%*:|"<>]/g,"_").replace(/\s+/g," ").trim()}async function lo(e){let t=bn(e);if(!t)throw new Error("Kh\xF4ng t\xECm th\u1EA5y t\u1EC7p PDF c\u1EE7a bi\u1EC3u m\u1EABu.");let o=_n(e.name||"bieu-mau-tham-khao"),r=o.toLowerCase().endsWith(".pdf")?o:`${o}.pdf`;try{let a=await fetch(t);if(!a.ok)throw new Error(`M\xE1y ch\u1EE7 tr\u1EA3 v\u1EC1 m\xE3 l\u1ED7i ${a.status}`);let c=await a.blob(),u=URL.createObjectURL(c),s=document.createElement("a");s.href=u,s.download=r,document.body.appendChild(s),s.click(),s.remove(),setTimeout(()=>URL.revokeObjectURL(u),3e4)}catch{let c=document.createElement("a");c.href=t,c.download=r,c.target="_blank",document.body.appendChild(c),c.click(),c.remove()}}import{fetchCurrentUser as Bn,fetchProcedures as qn}from"/auth-api.js";var B=e=>document.getElementById(e),Vn=()=>{try{return JSON.parse(sessionStorage.getItem("ai_legal_user")||"null")?.role||null}catch{return null}},_o=e=>e==="land-form-templates"||e==="landforms"||e==="land-forms"||e==="businessforms"||e==="business-form-templates",Gn=[{pattern:/01\/gtgt|thue gia tri gia tang/i,code:"DN-012"},{pattern:/phuong an.*tang dat mat/i,code:"DD-022"},{pattern:/nghiem thu cong viec xay dung/i,code:"DD-020"},{pattern:/37\.\s*mau don giay phep sua chua/i,code:"DD-021"},{pattern:/sua chua, cai tao cong trinh nha o rieng le/i,code:"DD-019"},{pattern:/xay dung moi doi voi nha o rieng le/i,code:"DD-018"},{pattern:/chuyen hinh thuc giao dat/i,code:"DD-017"},{pattern:/xac nhan lai thoi han su dung dat nong nghiep/i,code:"DD-016"},{pattern:/do dac dia chinh/i,code:"DD-015"},{pattern:/hoa giai tranh chap dat dai/i,code:"DD-014"},{pattern:/giao dat, cho thue dat/i,code:"DD-013"},{pattern:/13-hsb|bao hiem xa hoi/i,code:"BHXH-001"},{pattern:/hop tac xa/i,code:"HTX-001"}],Hn=e=>String(e||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[đĐ]/g,"d").toLowerCase().trim(),zn=(e,t=[])=>{let o=nt(Rt(e)[0])||e?.procedure_code||e?.code||"",r=String(o).replace(/^mẫu\s*(số)?\s*/i,"").trim();if(/^(DD|HKD|DN|HTX|BHXH)-\d{3}$/i.test(r))return r.toUpperCase();let a=e?.procedure_id||e?.procedure;if(a){let u=t.find(s=>s.procedure_id===a||s.key===a||s.code===a);if(u?.code&&/^(DD|HKD|DN|HTX|BHXH)-\d{3}$/i.test(u.code))return u.code.toUpperCase()}let c=Hn(`${e?.name||""} ${e?.procedure_name||""} ${r}`);for(let u of Gn)if(u.pattern.test(c))return u.code;return r},bo=!1,Eo=(e="",t=!1)=>{let o=document.querySelector(".back-link");if(!o)return;let r=new URLSearchParams(window.location.search),a=r.get("from"),c=t||_o(a);if(c)o.href=a==="businessforms"||a==="business-form-templates"||e==="business"?"/business-form-templates":"/land-form-templates";else{let u=r.get("from_page"),s=r.get("domain"),y=r.get("procedure"),g=r.get("q"),p=new URLSearchParams;u&&parseInt(u,10)>1&&p.set("page",u),s&&p.set("domain",s),y&&p.set("procedure",y),g&&p.set("q",g),o.href=`/document-storages${p.toString()?"?"+p.toString():""}`}bo||(bo=!0,o.addEventListener("click",u=>{if(c){u.preventDefault(),window.location.href=o.href;return}window.history.length>1&&document.referrer&&document.referrer.includes("/document-storages")&&(u.preventDefault(),window.history.back())}))};Eo();try{let e=new URLSearchParams(location.search).get("template"),t=B("reader-report-btn");t&&e&&(t.dataset.reportTargetId=e);let o=null,r=[];if(e){let p=await fetch(`/api/reference-catalog/item/${encodeURIComponent(e)}`,{headers:{Accept:"application/json"}}).catch(()=>null);if(p?.ok){let v=await p.json().catch(()=>null);o=v?.data?.item||null,r=Array.isArray(v?.data?.classifications)?v.data.classifications:[]}else if(p?.status===404)throw new Error("NOT_FOUND")}if(!o){let p=await co().catch(()=>({items:[],classifications:[]})),v=p.items||[];if(r=p.classifications||[],o=e?v.find(E=>E.id===e):v[0],!o&&e){let{formTemplates:E}=await Promise.resolve().then(()=>(wo(),xo)),x=await E.getPublished(e).catch(()=>null);if(x){let m=x,L=m.domain==="dat_dai"?"land":"business",d=(m.content?.code||m.code||"").trim(),S=d?d.toLowerCase().startsWith("m\u1EABu")?d:`M\u1EABu s\u1ED1 ${d}`:"",$=r.find(U=>m.procedure_id&&(U.procedure_id===m.procedure_id||U.key===m.procedure_id||U.code===m.procedure_id)),F=$?$.key:m.procedure_id||"general",q=$&&$.code||S,Z=$?$.name:S||"M\u1EABu \u0111\u01A1n d\xF9ng chung",j=v.find(U=>q&&(U.procedure_code===q||(U.procedures||[]).some(G=>G.code===q))||F&&(U.procedure===F||(U.procedures||[]).some(G=>G.key===F))||m.procedure_id&&(U.procedure===m.procedure_id||(U.procedures||[]).some(G=>G.key===m.procedure_id||G.procedure_id===m.procedure_id)));o=j&&j.pages&&j.pages.length>0?j:{id:m.id,name:m.name,description:m.content?.description||"Bi\u1EC3u m\u1EABu do qu\u1EA3n tr\u1ECB vi\xEAn ban h\xE0nh, d\xF9ng \u0111\u1EC3 tham kh\u1EA3o v\xE0 \u0111\u1ED1i chi\u1EBFu.",domain:L,procedure:F,procedure_code:q,procedure_name:Z,procedures:[{key:F,code:q,name:Z}],page_count:1,format:"PDF",pdf:`/api/procedures/form-templates/${m.id}/reference-pdf`,pages:[],page_dimensions:[],is_custom_form:!0}}}}if(!o)throw new Error("NOT_FOUND");document.title=`${o.name} | Bi\u1EC3u m\u1EABu th\u1EE7 t\u1EE5c`,B("viewer-title").textContent=o.name,B("viewer-description").textContent=o.description,B("viewer-description").hidden=Tt(o.description,o.name),B("viewer-domain").textContent=io[o.domain]||"Bi\u1EC3u m\u1EABu",B("viewer-procedure").textContent=Rt(o).map(p=>so(p,o.name)).join(`
`);let a=zn(o,r),c=B("viewer-create"),u=new URLSearchParams(window.location.search).get("from"),s=p=>{let v=_o(u);if(Eo(o.domain,v),c)if(!a&&!o.id)c.hidden=!0,c.removeAttribute("href");else{let E=new URLSearchParams;if(a&&E.set("procedure",a),o.id&&E.set("templateId",o.id),o.name&&E.set("templateName",o.name),c.href=`/application-submission?${E.toString()}`,c.hidden=!1,!c.dataset.warmed){c.dataset.warmed="true";let x=()=>["land","business"].forEach(m=>qn(m).catch(()=>{}));"requestIdleCallback"in window?requestIdleCallback(x,{timeout:2e3}):setTimeout(x,300)}}if(p==="admin"&&v){let E=o.domain==="business"?"ho-so-ho-kinh-doanh":"ho-so-dat-dai",x=document.querySelector("header.unav .unav-links");x?.dataset.roleNav==="admin"&&x.querySelectorAll(".unav-link").forEach(m=>{let L=m.dataset.path===E;m.classList.toggle("is-active",L),L?m.setAttribute("aria-current","page"):m.removeAttribute("aria-current")})}};s(Vn()),Bn().then(p=>s(p?.role||null)).catch(()=>{}),B("viewer-page-count").textContent=o.is_custom_form?"Bi\u1EC3u m\u1EABu PDF":`PDF \xB7 ${o.page_count} trang`,B("reader-total").textContent=o.is_custom_form?"B\u1EA3n PDF tham kh\u1EA3o":`${o.page_count} trang \xB7 Ch\u1EC9 xem`;let y=async p=>{if(!p)return;let v=p.innerHTML;p.disabled=!0;try{if(o.is_custom_form&&o.pdf){let E=await fetch(o.pdf);if(!E.ok)throw new Error("Kh\xF4ng th\u1EC3 t\u1EA3i file PDF.");let x=await E.blob(),m=URL.createObjectURL(x),L=document.createElement("a");L.href=m,L.download=`${o.name.replace(/[^\w\s\u00C0-\u024F\u1EA0-\u1EF9-]/gi,"").trim().replace(/\s+/g,"_")||"mau-don"}.pdf`,L.click(),URL.revokeObjectURL(m)}else await lo(o)}catch(E){import("/report-ui.js").then(({showToast:x})=>x(E.message||"Kh\xF4ng th\u1EC3 t\u1EA3i t\u1EC7p PDF bi\u1EC3u m\u1EABu.",{tone:"error"})).catch(()=>alert(E.message||"Kh\xF4ng th\u1EC3 t\u1EA3i t\u1EC7p PDF bi\u1EC3u m\u1EABu."))}finally{p.disabled=!1,p.innerHTML=v}},g=B("viewer-download-btn");if(g?.addEventListener("click",()=>y(g)),o.is_custom_form){let p=B("viewer-pages");p.replaceChildren();let v=document.createElement("iframe");v.src=o.pdf,v.title=o.name,v.style.width="100%",v.style.height="850px",v.style.border="1px solid #dfd1cc",v.style.borderRadius="6px",v.style.background="#faf6f2",p.append(v)}else{let p=B("viewer-pages"),v=document.createDocumentFragment(),E=[];if(o.pages.forEach((x,m)=>{let L=document.createElement("figure"),d=document.createElement("figcaption");d.textContent=`Trang ${m+1} / ${o.page_count}`;let S=document.createElement("img");S.alt=`${o.name}, trang ${m+1}.`,S.width=o.page_dimensions[m].width,S.height=o.page_dimensions[m].height,S.decoding="async",m===0?(S.src=x,S.loading="eager",S.fetchPriority="high"):(S.dataset.src=x,S.loading="lazy",E.push(S)),S.addEventListener("error",()=>{B("viewer-status").hidden=!1,B("viewer-status").textContent="M\u1ED9t trang t\xE0i li\u1EC7u ch\u01B0a t\u1EA3i \u0111\u01B0\u1EE3c. H\xE3y t\u1EA3i l\u1EA1i trang \u0111\u1EC3 xem \u0111\u1EA7y \u0111\u1EE7."}),L.append(d,S),v.append(L)}),p.append(v),E.length)if("IntersectionObserver"in window){let x=new IntersectionObserver(m=>{m.forEach(L=>{if(!L.isIntersecting)return;let d=L.target;d.dataset.src&&(d.src=d.dataset.src,delete d.dataset.src),x.unobserve(d)})},{rootMargin:"450px 0px"});E.forEach(m=>x.observe(m))}else E.forEach(x=>{x.src=x.dataset.src,delete x.dataset.src})}B("viewer").hidden=!1,B("viewer-status").hidden=!0}catch(e){B("viewer-status").textContent=e.message==="NOT_FOUND"?"Kh\xF4ng t\xECm th\u1EA5y m\u1EABu n\xE0y. Quay l\u1EA1i kho \u0111\u1EC3 ch\u1ECDn m\u1EABu hi\u1EC7n c\xF3.":"Ch\u01B0a t\u1EA3i \u0111\u01B0\u1EE3c t\xE0i li\u1EC7u. Ki\u1EC3m tra k\u1EBFt n\u1ED1i r\u1ED3i t\u1EA3i l\u1EA1i trang."}
