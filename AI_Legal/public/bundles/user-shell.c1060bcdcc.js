import{clearSession as Ct,confirmLogout as Pt,displayName as Ft,fetchCurrentUser as _t,roleLabel as kt}from"/auth-api.js";var ht=()=>{let t=document.querySelector(".unav-links"),i=t?.querySelector(".is-active");!i||t.scrollWidth<=t.clientWidth||(t.scrollLeft=i.getBoundingClientRect().left-t.getBoundingClientRect().left+t.scrollLeft-(t.clientWidth-i.offsetWidth)/2)};ht();window.addEventListener("load",ht,{once:!0});var pt=t=>document.querySelector(`link[href="${t}"]`)?Promise.resolve():new Promise(i=>{let r=document.createElement("link");r.rel="stylesheet",r.href=t,r.onload=i,r.onerror=i,document.head.append(r)}),At=()=>{try{return JSON.parse(sessionStorage.getItem("ai_legal_user")||"null")}catch{return null}},dt="ai_legal_breadcrumbs",vt=t=>{try{let i=JSON.parse(sessionStorage.getItem(dt)||"[]");sessionStorage.setItem(dt,JSON.stringify([...i,t.slice(0,60)].slice(-20)))}catch{}};vt(`open ${location.pathname}`);var Ae=null,De=!1,gt=()=>(Ae||(Ae=Promise.all([pt("/report-ui.css"),import("/report-ui.js")]).then(([,t])=>(De=!0,t)).catch(t=>{throw Ae=null,t})),Ae),he=t=>{["citizen","lawyer"].includes(t?.role)?(document.documentElement.dataset.canReport="true",document.documentElement.dataset.reportRole=t.role,document.dispatchEvent(new Event("ai-legal:report-ready"))):t===null&&(delete document.documentElement.dataset.canReport,delete document.documentElement.dataset.reportRole)},pe=At();pe&&he(pe);window.addEventListener("ai-legal:user-ready",t=>{he(t.detail),Ye()});window.addEventListener("ai-legal:session-ended",()=>he(null));document.addEventListener("click",t=>{if(!De){let v=t.target.closest?.('button, a, [role="button"]'),p=(v?.getAttribute("aria-label")||v?.textContent||"").replace(/\s+/g," ").trim();p&&vt(`click ${p}`)}let i=t.target.closest?.("[data-report]");if(!i||De||document.documentElement.dataset.canReport!=="true")return;t.preventDefault();let r=i.dataset,n=v=>v?v.split(",").map(p=>p.trim()).filter(Boolean):void 0,f={target_type:r.reportTargetType,target_id:r.reportTargetId};gt().then(v=>r.report==="ticket"?v.openTicket({...f,category:r.reportCategory,reasons:n(r.reportReasons),heading:r.reportHeading}):v.openQuickError({...f,feature_code:r.reportFeature,action:r.reportAction,reason:r.reportReason})).catch(()=>{})},!0);window.addEventListener("ai-legal:api-error",t=>{if(De||document.documentElement.dataset.canReport!=="true")return;let i=t.detail;gt().then(()=>{window.dispatchEvent(new CustomEvent("ai-legal:api-error",{detail:i}))}).catch(()=>{})});var B=document.querySelector("[data-notification-bell]"),je=!1,me=null,Ie=({openAfter:t=!1}={})=>!B||je?me||Promise.resolve():(t&&(B.dataset.openOnMount="true"),me||(me=Promise.all([pt("/notification-bell.css"),import("/notification-bell.js")]).then(()=>{je=!0}).catch(()=>{me=null})),me),Dt=()=>{if(!B||B.dataset.mounted||B.dataset.placeholder)return;B.dataset.placeholder="true";let t=document.createElement("button");t.type="button",t.className="nbell-button",t.setAttribute("aria-haspopup","true"),t.setAttribute("aria-expanded","false"),t.setAttribute("aria-label","Th\xF4ng b\xE1o"),t.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.5L4.5 15v1.5h15V15L18 12.5V9a6 6 0 0 0-6-6Zm-2 15.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';let i=document.createElement("span");i.className="nbell-badge",i.setAttribute("aria-hidden","true"),i.hidden=!0,t.append(i),t.addEventListener("pointerenter",()=>{Ie({openAfter:!1})},{once:!0}),t.addEventListener("click",()=>{Ie({openAfter:!0})},{once:!0}),B.append(t),B.hidden=!1},mt=!1,Ye=()=>{if(!B||je||(Dt(),mt))return;mt=!0;let t=()=>{typeof window.requestIdleCallback=="function"?window.requestIdleCallback(()=>{Ie()},{timeout:2500}):window.setTimeout(()=>{Ie()},1200)};document.readyState==="complete"?t():window.addEventListener("load",t,{once:!0})};pe&&B&&Ye();var J=document.querySelector("header.unav[data-public]");if(J){let t=()=>{let f=J.querySelector(".unav-brand");f&&(f.href="/dashboard");let v=J.querySelector("[data-account-link]");v&&(v.href="/dashboard",v.title="V\u1EC1 trang qu\u1EA3n tr\u1ECB");let p=J.querySelector(".unav-links");if(!p||p.dataset.roleNav==="admin")return;p.dataset.roleNav="admin";let c=new URLSearchParams(location.search).get("from"),C=c==="businessforms"||c==="business-form-templates"?"ho-so-ho-kinh-doanh":"ho-so-dat-dai";p.innerHTML=[["tong-quan","/dashboard","T\u1ED5ng quan"],["ho-so-dat-dai","/land-form-templates","H\u1ED3 s\u01A1 \u0111\u1EA5t \u0111ai"],["ho-so-ho-kinh-doanh","/business-form-templates","H\u1ED3 s\u01A1 h\u1ED9 kinh doanh"],["quan-ly-nguoi-dung","/user-management","Qu\u1EA3n l\xFD ng\u01B0\u1EDDi d\xF9ng"],["quan-ly-van-ban-luat","/admin-legal-documents","Qu\u1EA3n l\xFD v\u0103n b\u1EA3n lu\u1EADt"]].map(([_,I,L])=>`<a class="unav-link${_===C?" is-active":""}"${_===C?' aria-current="page"':""} data-path="${_}" href="${I}">${L}</a>`).join("")},i=new URLSearchParams(location.search).get("from");(i==="land-form-templates"||i==="landforms"||i==="land-forms"||i==="businessforms"||i==="business-form-templates")&&t();let r=f=>{f?.role==="admin"&&t();let v={name:Ft(f),role:kt(f.role)};J.querySelectorAll("[data-user-field]").forEach(p=>{p.textContent=v[p.dataset.userField]??""})};pe&&r(pe);let n=await _t().catch(()=>null);n?(r(n),he(n),Ye(),J.querySelector("[data-logout]").addEventListener("click",()=>Pt(n))):(Ct(),he(null),B&&(B.hidden=!0),J.querySelector("[data-account-link]").hidden=!0,J.querySelector("[data-logout]").hidden=!0,J.querySelector(".unav-login").hidden=!1)}var ve=matchMedia("(prefers-reduced-motion: reduce)"),xt="pn-prev-active",Oe={get:t=>{try{return sessionStorage.getItem(t)}catch{return null}},set:(t,i)=>{try{sessionStorage.setItem(t,i)}catch{}}};function It(t){let i=document.createElement("span");i.className="pill-nav__dot",i.setAttribute("aria-hidden","true");let r=[],n=0,f=0,v=0,p=0,c=0,C=()=>{r=[...t.querySelectorAll("a.unav-link")],r.forEach(u=>{if(u.querySelector(".pill-nav__face"))return;let T=u.textContent.trim();u.textContent="",u.insertAdjacentHTML("beforeend",'<span class="pill-nav__fill" aria-hidden="true"></span><span class="pill-nav__face"></span><span class="pill-nav__face-alt" aria-hidden="true"></span>'),u.querySelector(".pill-nav__face").textContent=T,u.querySelector(".pill-nav__face-alt").textContent=T,u.addEventListener("pointerenter",V=>{V.pointerType!=="touch"&&u.toggleAttribute("data-hover",!0)}),u.addEventListener("pointerleave",()=>u.removeAttribute("data-hover")),u.addEventListener("focus",()=>{u.matches(":focus-visible")&&u.toggleAttribute("data-hover",!0)}),u.addEventListener("blur",()=>u.removeAttribute("data-hover"))}),i.isConnected||t.append(i),_()},_=()=>r.forEach(u=>u.style.setProperty("--pn-fill",`${Math.ceil(2*Math.hypot(u.offsetWidth/2,u.offsetHeight))+2}px`)),I=u=>u.offsetLeft+u.offsetWidth/2,L=()=>r.find(u=>u.getAttribute("aria-current")==="page"||u.classList.contains("is-active")),k=()=>{let u=Math.min(Math.abs(f)/700,2.2);i.style.transform=`translate3d(${n.toFixed(2)}px,0,0) scaleX(${(1+u).toFixed(3)})`,i.style.opacity=v.toFixed(3)},E=u=>{p=0;let T=c?Math.min(.05,(u-c)/1e3):1/60;c=u;let V=L(),O=!1;if(V){let X=I(V),Q=360,ne=1-.5*.3,Z=Math.ceil(T*240),ee=T/Z;for(let se=0;se<Z;se++)f+=(-Q*(n-X)-2*ne*Math.sqrt(Q)*f)*ee,n+=f*ee;v+=(1-v)*(1-Math.exp(-T/.1)),O=Math.abs(n-X)>.05||Math.abs(f)>.5||v<.999,O||(n=X,f=0,v=1)}k(),O&&(p=requestAnimationFrame(E))},P=()=>{p||(c=0,p=requestAnimationFrame(E))};C();let A=L();if(A){let u=r.find(T=>T.dataset.path===Oe.get(xt));n=I(u&&!ve.matches?u:A),v=u||ve.matches?1:0,Oe.set(xt,A.dataset.path||""),ve.matches?(n=I(A),v=1,k()):P()}return new ResizeObserver(()=>{_();let u=L();u&&!p&&(n=I(u),k())}).observe(t),document.fonts?.ready.then(()=>{_();let u=L();u&&!p&&(n=I(u),k())}),new MutationObserver(()=>{(r.some(u=>!u.isConnected)||t.querySelector("a.unav-link:not(:has(.pill-nav__face))"))&&(C(),P())}).observe(t,{childList:!0}),t}var Ot=t=>{ve.matches||Oe.get("pn-intro")||(Oe.set("pn-intro","1"),document.querySelector(".unav-brand img")?.animate([{opacity:0,transform:"scale(.6)"},{opacity:1,transform:"scale(1)"}],{duration:700,easing:"cubic-bezier(.34,1.56,.64,1)",fill:"backwards"}),t.querySelectorAll("a.unav-link").forEach((i,r)=>i.animate([{opacity:0,transform:"translateX(-10px)"},{opacity:1,transform:"none"}],{duration:560,delay:200+r*50,easing:"cubic-bezier(.22,1,.36,1)",fill:"backwards"})))},Ke=document.querySelector(".unav-brand img");Ke?.closest("a")?.addEventListener("pointerenter",t=>{t.pointerType==="touch"||ve.matches||Ke.getAnimations().length||Ke.animate([{transform:"rotate(0)"},{transform:"rotate(360deg)"}],{duration:900,easing:"cubic-bezier(.65,0,.25,1)"})});var Je=document.querySelector(".unav-links");Je&&(It(Je),Ot(Je));var Ut={focus:0,part:1,none:2},Nt={dots:0,dashes:.45,lines:1},Vt={depth:0,along:1,across:2},Gt=[0,.75,.35],wt=[[0,0,0,0],[1.9,-4.6,-.08,2.4],[-1.05,2,.12,4.1]],qt=[1,.5,.55],Bt=Math.PI/180,Wt=1/(2*Math.tan(.56/2)),re=`#version 300 es
precision highp float;
`,zt=`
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
`,Xt=`${re}
${zt}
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
  float focalPx = uViewport.y * ${Wt.toFixed(5)} / max(depth, 0.1);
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
}`,Ht=`${re}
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
}`,yt=`${re}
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
}`,Ue=`${re}
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`,$t=`${re}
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
}`,jt=`${re}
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
}`,Yt=`${re}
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
}`,Kt=`${re}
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
}`,Jt=["uTime","uTwist","uRoll","uWaves","uWidth","uRibbon","uOrient","uScale","uPlace","uVolume"],Qt=[...Jt,"uViewProj","uEye","uViewport","uDpr","uFibers","uDots","uFlow","uSize","uFocus","uDof","uMaxCoc","uFocal","uIntro","uPulse","uHover","uPart","uDotLength","uSparkle","uDepthSpread","uGain","uTips","uTint","uGradient","uFold","uGlowColor","uLineColor","uSecondaryColor"],Zt=["uViewProj","uViewport","uDpr","uTime","uSize","uFocus","uDof","uMaxCoc","uFocal","uIntro","uSparkle","uScale","uGradient","uGain","uGlowColor","uLineColor","uSecondaryColor"],Qe=["uSource","uTexel"],eo=["uScene","uBloom","uGlow","uBrightness","uLightMode","uGrain","uVignette","uFrame","uView","uDpr"],F=(t,i,r)=>Math.min(r,Math.max(i,t)),bt=(t,i,r)=>{let n=t.createShader(i);return n?(t.shaderSource(n,r),t.compileShader(n),t.getShaderParameter(n,t.COMPILE_STATUS)?n:(t.deleteShader(n),null)):null},fe=(t,i,r,n)=>{let f=bt(t,t.VERTEX_SHADER,i),v=bt(t,t.FRAGMENT_SHADER,r),p=t.createProgram();if(!f||!v||!p)return null;if(t.attachShader(p,f),t.attachShader(p,v),t.linkProgram(p),t.deleteShader(f),t.deleteShader(v),!t.getProgramParameter(p,t.LINK_STATUS))return t.deleteProgram(p),null;let c={};for(let C of n)c[C]=t.getUniformLocation(p,C);return{program:p,uniforms:c}},to=(t,i,r,n)=>{let f=1/Math.tan(t/2),v=1/(r-n);return[f/i,0,0,0,0,f,0,0,0,0,(n+r)*v,-1,0,0,2*n*r*v,0]},oo=(t,i)=>{let r=new Array(16);for(let n=0;n<4;n+=1)for(let f=0;f<4;f+=1)r[n*4+f]=t[f]*i[n*4]+t[4+f]*i[n*4+1]+t[8+f]*i[n*4+2]+t[12+f]*i[n*4+3];return r},ro=(t,i,r)=>{let n=Math.cos(t),f=Math.sin(t),v=Math.cos(i),p=Math.sin(i),c=Math.cos(r),C=Math.sin(r),_=[n,0,-f,0,1,0,f,0,n],I=[1,0,0,0,v,p,0,-p,v],L=[c,C,0,-C,c,0,0,0,1],k=(E,P)=>{let A=new Array(9);for(let u=0;u<3;u+=1)for(let T=0;T<3;T+=1)A[u*3+T]=E[T]*P[u*3]+E[3+T]*P[u*3+1]+E[6+T]*P[u*3+2];return A};return k(L,k(I,_))},no=(t,i)=>[t[0]*i[0]+t[3]*i[1]+t[6]*i[2],t[1]*i[0]+t[4]*i[1]+t[7]*i[2],t[2]*i[0]+t[5]*i[1]+t[8]*i[2]];function io(t,i={}){let{glowColor:r="#8b5cf6",lineColor:n,secondaryColor:f,gradient:v="depth",speed:p=.5,scale:c=1,rotation:C=18,rollSpeed:_=.15,layers:I=3,waves:L=1,twist:k=1.2,threads:E=72,volume:P=.7,spread:A=1,density:u=1,thickness:T=1,flow:V=.4,fiberStyle:O="dots",tips:X=0,foldGlow:Q=1,perspective:ne=.65,depthOfField:Z=.85,focusDepth:ee=0,particles:se=.5,sparkle:we=.5,glow:ye=.8,brightness:te=1,vignette:Ne=.3,grain:be=.06,mouseInteraction:Ee=!0,hoverEffect:Se="focus",mouseStrength:Re=1,pulseOnClick:Me=!0,intro:Te=!0,lightMode:Le=!1,paused:Ce=!1,dpr:Pe}=i,g={current:{glowColor:String(r),lineColor:n?String(n):"",secondaryColor:f?String(f):"",gradient:Vt[v]??0,speed:Math.max(0,p),scale:F(c,.3,3),rotation:C*Bt,rollSpeed:_,layers:F(Math.round(I),1,3),waves:Math.max(0,L),twist:Math.max(0,k),threads:F(Math.round(E),6,180),volume:F(P,0,2),spread:F(A,.2,3),density:F(u,.2,3),thickness:F(T,.2,4),flow:V,dotLength:Nt[O]??0,tips:F(X,0,1),foldGlow:F(Q,0,3),perspective:F(ne,0,1),depthOfField:F(Z,0,2),focusDepth:F(ee,-1,1),particles:F(se,0,2),sparkle:F(we,0,2),glow:Math.max(0,ye),brightness:Math.max(0,te),vignette:F(Ne,0,1),grain:Math.max(0,be),mouseInteraction:Ee,hover:Ut[Se]??0,mouseStrength:Math.max(0,Re),pulseOnClick:Me,intro:Te,lightMode:Le,paused:Ce,dpr:Pe}},U={current:null},N={current:document.createElement("div")},W={current:document.createElement("canvas")};N.current.className="ghost-fibers-container",W.current.className="ghost-fibers-canvas",W.current.setAttribute("aria-hidden","true"),N.current.append(W.current),t.append(N.current);let b=(()=>{let H=N.current,R=W.current,e=R?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!H||!R||!e)return()=>{};let $=!!e.getExtension("EXT_color_buffer_float"),ie=fe(e,Xt,yt,Qt),Fe=fe(e,Ht,yt,Zt),Ve=fe(e,Ue,$t,Qe),Ge=fe(e,Ue,jt,Qe),qe=fe(e,Ue,Yt,Qe),_e=fe(e,Ue,Kt,eo);if(!ie||!Fe||!Ve||!Ge||!qe||!_e)return()=>{};let St=$?e.RGBA16F:e.RGBA8,et=()=>({texture:null,framebuffer:e.createFramebuffer(),width:0,height:0}),tt=(o,s,l)=>{if(o.texture&&o.width===s&&o.height===l)return;o.texture&&e.deleteTexture(o.texture);let d=e.createTexture();e.bindTexture(e.TEXTURE_2D,d),e.texStorage2D(e.TEXTURE_2D,1,St,s,l),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.bindFramebuffer(e.FRAMEBUFFER,o.framebuffer),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,d,0),o.texture=d,o.width=s,o.height=l},oe=et(),G=Array.from({length:5},et),Be=e.createVertexArray(),We=document.createElement("canvas");We.width=1,We.height=1;let le=We.getContext("2d",{willReadFrequently:!0}),de=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,a={time:0,roll:0,flow:0,frame:0,intro:g.current.intro&&!de?0:2.6,width:1,height:1,fit:1,colorKey:"",glow:[.55,.36,.96],line:[1,.85,.98],secondary:[.44,.29,.77],pointer:{x:0,y:0,inside:!1},hover:{x:0,y:0,presence:0,placed:!1},look:{x:0,y:0,vx:0,vy:0},focus:7.5+g.current.focusDepth*3,pulse:{s:0,age:9,strength:0,ribbon:0},camera:null},ce=0,ue=0,ke=!0,ze=!0,Xe=(o,s)=>{if(!le||!o)return s;let l=/^[0-9a-f]{3,8}$/i.test(o)?`#${o}`:o;le.clearRect(0,0,1,1),le.fillStyle="#000000",le.fillStyle=l,le.fillRect(0,0,1,1);let[d,y,x]=le.getImageData(0,0,1,1).data;return[d/255,y/255,x/255]},Rt=o=>{let s=`${o.glowColor}|${o.lineColor}|${o.secondaryColor}|${o.lightMode}`;s!==a.colorKey&&(a.colorKey=s,a.glow=Xe(o.glowColor,[.55,.36,.96]),a.secondary=o.secondaryColor?Xe(o.secondaryColor,a.glow):a.glow.map(l=>l*.8),o.lineColor?a.line=Xe(o.lineColor,a.glow):a.line=o.lightMode?a.glow:a.glow.map(l=>l+(1-l)*.72))},Mt=(o,s,l,d)=>{let y=wt[l],x=y[3],w=o*24,M=d*(.52*Math.sin(w*.43+s*.31+x)+.26*Math.sin(w*.79-s*.23+1.3+x*.7))+y[0]+w*y[2],q=d*.65*Math.sin(w*.33+s*.19+.7+x*1.3)+y[1];return[w,M,q]},Tt=o=>{let s=a.width/Math.max(a.height,1),l=[0,0,7.5],d=to(.56,s,.1,60),y=[1,0,0,0,0,1,0,0,0,0,1,0,-l[0],-l[1],-l[2],1],x=ro(o.perspective*.85+a.look.x*.22,.12-a.look.y*.14,o.rotation);return{eye:l,viewProj:oo(d,y),orient:x}},Lt=(o,s)=>{let l=o.viewProj,d=l[0]*s[0]+l[4]*s[1]+l[8]*s[2]+l[12],y=l[1]*s[0]+l[5]*s[1]+l[9]*s[2]+l[13],x=l[3]*s[0]+l[7]*s[1]+l[11]*s[2]+l[15];return{x:(d/x*.5+.5)*a.width,y:(.5-y/x*.5)*a.height,depth:x}},ot=(o,s,l)=>{let d=a.camera;if(!d)return null;let y=null;for(let x=0;x<o.layers;x+=1)for(let w=0;w<=96;w+=1){let M=w/96-.5,q=Mt(M,a.time,x,o.waves).map(D=>D*o.scale*a.fit),h=no(d.orient,q),j=Lt(d,h),Y=Math.hypot(j.x-s,j.y-l);(!y||Y<y.gap)&&(y={gap:Y,s:M,ribbon:x,depth:j.depth})}return y},rt=()=>{let o=g.current,s=Math.max(1,H.clientWidth),l=Math.max(1,H.clientHeight),d=Math.min(o.dpr||window.devicePixelRatio||1,2),y=Math.max(s,l)*d,x=y>2400?d*2400/y:d,w=Math.max(1,Math.round(s*x)),M=Math.max(1,Math.round(l*x));(R.width!==w||R.height!==M)&&(R.width=w,R.height=M),a.width=s,a.height=l,a.fit=F(s/l/1.5,.6,1),$e()},He=(o,s,l,d)=>{e.bindFramebuffer(e.FRAMEBUFFER,s.framebuffer),e.viewport(0,0,s.width,s.height),e.useProgram(o.program),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,l.texture),e.uniform1i(o.uniforms.uSource,0),e.uniform2f(o.uniforms.uTexel,d[0],d[1]),e.drawArrays(e.TRIANGLES,0,3)},$e=()=>{let o=g.current;Rt(o);let s=Tt(o);a.camera=s;let l=R.height/Math.max(a.height,1),d=o.paused||de?1:F(a.intro/2.6,0,1),y=1-(1-d)*(1-d)*(1-d);tt(oe,R.width,R.height),e.bindVertexArray(Be),e.bindFramebuffer(e.FRAMEBUFFER,oe.framebuffer),e.viewport(0,0,R.width,R.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE);let x=Math.round(260*o.density),w=22*F(Math.sqrt(56e3/(o.threads*x*o.layers)),.45,1),M=Math.max(.8*o.thickness,.45)**2/.64,q=Math.pow(o.threads/72*o.density*M,-.75);e.useProgram(ie.program);let h=ie.uniforms;e.uniform1f(h.uTime,a.time),e.uniform1f(h.uTwist,o.twist),e.uniform1f(h.uRoll,a.roll),e.uniform1f(h.uWaves,o.waves),e.uniform1f(h.uWidth,.62*o.spread),e.uniformMatrix3fv(h.uOrient,!1,s.orient),e.uniform1f(h.uScale,o.scale*a.fit),e.uniformMatrix4fv(h.uViewProj,!1,s.viewProj),e.uniform3f(h.uEye,s.eye[0],s.eye[1],s.eye[2]),e.uniform2f(h.uViewport,R.width,R.height),e.uniform1f(h.uDpr,l),e.uniform1f(h.uFibers,o.threads),e.uniform1f(h.uDots,x),e.uniform1f(h.uFlow,a.flow),e.uniform1f(h.uSize,1.6*o.thickness),e.uniform1f(h.uFocus,a.focus),e.uniform1f(h.uDof,o.depthOfField),e.uniform1f(h.uMaxCoc,w),e.uniform1f(h.uFocal,7.5),e.uniform1f(h.uIntro,y),e.uniform4f(h.uPulse,a.pulse.s,a.pulse.age,a.pulse.strength,a.pulse.ribbon),e.uniform4f(h.uHover,a.hover.x*l,(a.height-a.hover.y)*l,140*l,a.hover.presence*o.mouseStrength),e.uniform1f(h.uPart,o.hover===1?1:0),e.uniform1f(h.uDotLength,o.dotLength),e.uniform1f(h.uSparkle,o.sparkle),e.uniform1f(h.uDepthSpread,.12),e.uniform1f(h.uVolume,o.volume),e.uniform3f(h.uGlowColor,a.glow[0],a.glow[1],a.glow[2]),e.uniform3f(h.uLineColor,a.line[0],a.line[1],a.line[2]),e.uniform3f(h.uSecondaryColor,a.secondary[0],a.secondary[1],a.secondary[2]),e.uniform1f(h.uTips,o.tips),e.uniform1f(h.uGradient,o.gradient),e.uniform1f(h.uFold,o.foldGlow);for(let m=0;m<o.layers;m+=1){let K=wt[m];e.uniform1f(h.uRibbon,m),e.uniform4f(h.uPlace,K[0],K[1],K[2],K[3]),e.uniform1f(h.uGain,qt[m]*q),e.uniform1f(h.uTint,Gt[m]),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,o.threads*x)}let j=Math.round(420*o.particles);if(j>0){e.useProgram(Fe.program);let m=Fe.uniforms;e.uniformMatrix4fv(m.uViewProj,!1,s.viewProj),e.uniform2f(m.uViewport,R.width,R.height),e.uniform1f(m.uDpr,l),e.uniform1f(m.uTime,a.time),e.uniform1f(m.uSize,2.2*o.thickness),e.uniform1f(m.uFocus,a.focus),e.uniform1f(m.uDof,o.depthOfField),e.uniform1f(m.uMaxCoc,22),e.uniform1f(m.uFocal,7.5),e.uniform1f(m.uIntro,y),e.uniform1f(m.uSparkle,o.sparkle),e.uniform1f(m.uScale,o.scale*a.fit),e.uniform1f(m.uGradient,o.gradient),e.uniform1f(m.uGain,1/o.thickness),e.uniform3f(m.uGlowColor,a.glow[0],a.glow[1],a.glow[2]),e.uniform3f(m.uLineColor,a.line[0],a.line[1],a.line[2]),e.uniform3f(m.uSecondaryColor,a.secondary[0],a.secondary[1],a.secondary[2]),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,j)}e.disable(e.BLEND);let Y=o.glow>.001&&!o.lightMode;if(e.bindVertexArray(Be),Y){G.forEach((m,K)=>{tt(m,Math.max(1,Math.round(R.width/2**(K+1))),Math.max(1,Math.round(R.height/2**(K+1))))}),He(Ve,G[0],oe,[.5/oe.width,.5/oe.height]);for(let m=1;m<5;m+=1)He(Ge,G[m],G[m-1],[1/G[m-1].width,1/G[m-1].height]);e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE);for(let m=4;m>0;m-=1)He(qe,G[m-1],G[m],[.5/G[m].width,.5/G[m].height]);e.disable(e.BLEND)}e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,R.width,R.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.useProgram(_e.program);let D=_e.uniforms;e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,oe.texture),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,Y?G[0].texture:oe.texture),e.uniform1i(D.uScene,0),e.uniform1i(D.uBloom,1),e.uniform1f(D.uGlow,Y?o.glow:0),e.uniform1f(D.uBrightness,o.brightness),e.uniform1f(D.uLightMode,o.lightMode?1:0),e.uniform1f(D.uGrain,o.grain),e.uniform1f(D.uVignette,o.vignette),e.uniform1f(D.uFrame,a.frame%977),e.uniform2f(D.uView,R.width,R.height),e.uniform1f(D.uDpr,l),e.drawArrays(e.TRIANGLES,0,3),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,null),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,null),e.bindVertexArray(null)},nt=o=>{if(ce=0,!ze||!ke||document.hidden)return;let s=g.current,l=ue?(o-ue)/1e3:1/60,d=Math.min(.05,l);ue=o;let y=!s.paused&&!de;y?(a.frame+=1,a.time+=d*s.speed,a.roll+=d*s.speed*s.rollSpeed,a.flow+=d*s.flow*12,a.intro+=Math.min(l,1)):a.intro<2.6&&(a.intro=2.6),a.pulse.age+=d,a.pulse.strength=Math.max(0,1-a.pulse.age/1.8)**2;let{pointer:x,hover:w,look:M}=a,q=s.mouseInteraction&&x.inside&&!de;q&&!w.placed&&(w.x=x.x,w.y=x.y,w.placed=!0),w.x+=(x.x-w.x)*(1-Math.exp(-d/.08)),w.y+=(x.y-w.y)*(1-Math.exp(-d/.08));let h=q?1:0;w.presence+=(h-w.presence)*(1-Math.exp(-d/(h>w.presence?.3:.6))),!q&&w.presence<.001&&(w.placed=!1);let j=q?(x.x/a.width-.5)*.5:0,Y=q?(.5-x.y/a.height)*.5:0;M.vx+=(30*(j-M.x)-11*M.vx)*d,M.vy+=(30*(Y-M.y)-11*M.vy)*d,M.x+=M.vx*d,M.y+=M.vy*d;let D=7.5+s.focusDepth*3,m=D;if(q&&s.hover===0){let ft=ot(s,w.x,w.y);ft&&(m=D+(ft.depth-D)*w.presence*Math.min(1,s.mouseStrength))}a.focus+=(m-a.focus)*(1-Math.exp(-d/.35)),$e();let K=Math.abs(h-w.presence)>.002||Math.abs(j-M.x)>2e-4||Math.abs(Y-M.y)>2e-4||Math.abs(m-a.focus)>.001||a.pulse.strength>.001;y||K?ce=requestAnimationFrame(nt):ue=0},ae=()=>{!ce&&ze&&ke&&!document.hidden&&(ce=requestAnimationFrame(nt))},it=o=>{let s=H.getBoundingClientRect(),l=o.clientX-s.left,d=o.clientY-s.top;a.pointer.x=l,a.pointer.y=d,a.pointer.inside=l>=0&&d>=0&&l<=s.width&&d<=s.height,ae()},at=o=>{let s=g.current;if(!s.mouseInteraction||!s.pulseOnClick||o.button!==0||de||o.target instanceof Element&&o.target.closest('a, button, input, textarea, select, label, [role="button"]'))return;let l=H.getBoundingClientRect(),d=o.clientX-l.left,y=o.clientY-l.top;if(d<0||y<0||d>l.width||y>l.height)return;let x=ot(s,d,y);x&&(a.pulse={s:x.s,age:0,strength:1,ribbon:x.ribbon}),ae()},st=()=>{a.pointer.inside=!1,ae()},lt=()=>{ue=0,ae()},ct=new ResizeObserver(rt);ct.observe(H);let ut=new IntersectionObserver(o=>{ke=o.some(s=>s.isIntersecting),ke&&(ue=0,ae())});return ut.observe(H),window.addEventListener("pointermove",it,{passive:!0}),window.addEventListener("pointerdown",at),document.documentElement.addEventListener("pointerleave",st),document.addEventListener("visibilitychange",lt),rt(),ae(),U.current=()=>{ce||$e(),ae()},()=>{ze=!1,cancelAnimationFrame(ce),U.current=null,ct.disconnect(),ut.disconnect(),window.removeEventListener("pointermove",it),window.removeEventListener("pointerdown",at),document.documentElement.removeEventListener("pointerleave",st),document.removeEventListener("visibilitychange",lt),e.deleteVertexArray(Be),[oe,...G].forEach(o=>{o.texture&&e.deleteTexture(o.texture),e.deleteFramebuffer(o.framebuffer)}),[ie,Fe,Ve,Ge,qe,_e].forEach(o=>e.deleteProgram(o.program))}})();return()=>{b(),N.current.remove()}}var ge=document.querySelector(".unav-top"),ao=!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData&&!(typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=2);if(ge&&ao&&!ge.querySelector(".unav-fibers")){let t=()=>{if(!ge.isConnected||ge.querySelector(".unav-fibers"))return;let r=document.createElement("div");r.className="unav-fibers",r.setAttribute("aria-hidden","true"),ge.prepend(r);let n=!0;try{n=!sessionStorage.getItem("gf-intro"),sessionStorage.setItem("gf-intro","1")}catch{}io(r,{glowColor:"#ff9a8f",secondaryColor:"#e0525a",lineColor:"#fff1ec",gradient:"along",layers:2,threads:44,density:.7,thickness:.9,scale:1,rotation:4,perspective:.55,waves:.8,twist:.9,speed:.28,flow:.25,rollSpeed:.1,depthOfField:.6,particles:.15,sparkle:.35,glow:.55,brightness:1,vignette:.3,grain:.03,hoverEffect:"focus",mouseStrength:.8,pulseOnClick:!1,intro:n})},i=()=>"requestIdleCallback"in window?requestIdleCallback(t,{timeout:2500}):setTimeout(t,600);document.readyState==="complete"?i():window.addEventListener("load",i,{once:!0})}var so=`#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`,lo=`#version 300 es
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
}`,z=(t,i,r)=>Math.min(r,Math.max(i,t)),Ze=t=>{let i=String(t||"").trim(),r=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(i);if(r){let n=r[1].length===3?r[1].replace(/./g,f=>f+f):r[1];return[0,2,4].map(f=>parseInt(n.slice(f,f+2),16)/255)}return[1,1,1]},Et=(t,i,r)=>{let n=t.createShader(i);return n?(t.shaderSource(n,r),t.compileShader(n),t.getShaderParameter(n,t.COMPILE_STATUS)?n:(console.error(t.getShaderInfoLog(n)),t.deleteShader(n),null)):null},co=t=>{let i=Et(t,t.VERTEX_SHADER,so),r=Et(t,t.FRAGMENT_SHADER,lo),n=i&&r?t.createProgram():null;if(!i||!r||!n)return i&&t.deleteShader(i),r&&t.deleteShader(r),null;if(t.attachShader(n,i),t.attachShader(n,r),t.linkProgram(n),t.deleteShader(i),t.deleteShader(r),!t.getProgramParameter(n,t.LINK_STATUS))return console.error(t.getProgramInfoLog(n)),t.deleteProgram(n),null;let f={},v=t.getProgramParameter(n,t.ACTIVE_UNIFORMS);for(let p=0;p<v;p++){let c=t.getActiveUniform(n,p);c&&(f[c.name.replace(/\[0\]$/,"")]=t.getUniformLocation(n,c.name))}return{program:n,uniforms:f}},uo={color1:"#ffffff",color2:"#ffffff",color3:"#ffffff",colorCycleSpeed:1,speed:.3,lineCount:72,lineWidth:1.3,glow:.6,brightness:1,highlight:1,highlightWidth:1,warpIntensity:1,warpScale:1,rotation:-33,edgeFade:0,enableMouseInteraction:!0,mouseInfluence:2,clickRipple:!0,intro:!0,lightMode:!1,opacity:1,maxDevicePixelRatio:2},fo=t=>({color1:Ze(t.color1),color2:Ze(t.color2),color3:Ze(t.color3),cycleSpeed:t.colorCycleSpeed,speed:Math.max(0,t.speed),lines:z(t.lineCount,2,400),width:z(t.lineWidth,.25,12),glow:Math.max(0,t.glow),brightness:Math.max(0,t.brightness),highlight:z(t.highlight,0,1),highlightWidth:z(t.highlightWidth,.2,5),warp:z(t.warpIntensity,0,3),scale:z(t.warpScale,.2,4),rotation:t.rotation*Math.PI/180,edge:z(t.edgeFade,0,1),mouse:t.enableMouseInteraction,influence:z(t.mouseInfluence,0,3),clickRipple:t.clickRipple,intro:t.intro,light:t.lightMode,opacity:z(t.opacity,0,1),maxRatio:z(t.maxDevicePixelRatio,.5,3)});function mo(t,i={}){let r=fo({...uo,...i}),n=document.createElement("canvas");n.className="line-waves__canvas",n.setAttribute("aria-hidden","true"),t.classList.add("line-waves"),t.appendChild(n);let f=()=>{},v=p=>{let c=n.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"low-power"}),C=c?co(c):null;if(!c||!C){n.remove();return}let _=window.matchMedia("(prefers-reduced-motion: reduce)").matches,I=c.createVertexArray(),L={width:1,height:1,ratio:1},k={x:0,y:0,inside:!1},E={x:0,y:0,presence:0,ready:!1},P=[],A=new Float32Array(16),u=Math.random()*60,T=0,V=r.intro&&!_&&p===0?0:1,O=0,X=0,Q=!1,ne=document.visibilityState!=="hidden",Z=!1,ee=!0,se=()=>{let S=t.getBoundingClientRect(),g=Math.max(1,S.width),U=Math.max(1,S.height),N=Math.min(window.devicePixelRatio||1,r.maxRatio,Math.sqrt(24e5/(g*U))),W=Math.max(1,Math.round(g*N)),b=Math.max(1,Math.round(U*N));(n.width!==W||n.height!==b)&&(n.width=W,n.height=b),L.width=g,L.height=U,L.ratio=W/g},we=(S,g)=>[(S-L.width/2)/L.height,(L.height/2-g)/L.height],ye=S=>{if(O=0,ee&&(ee=!1,se()),Z)return;let g=z((S-X)/1e3||0,0,.05);X=Math.max(X,S),_||(u+=g*r.speed*2.5,T+=g*r.speed*r.cycleSpeed*.05),V<1&&(V=Math.min(1,V+g/1.8));let U=r.mouse&&k.inside&&!_;if(U){let[e,$]=we(k.x,k.y);E.ready||(E.x=e,E.y=$,E.ready=!0);let ie=1-Math.exp(-g*10);E.x+=(e-E.x)*ie,E.y+=($-E.y)*ie}let N=U?1:0;E.presence+=(N-E.presence)*(1-Math.exp(-g*5)),E.presence<.002&&!U&&(E.ready=!1);for(let e=P.length-1;e>=0;e--)P[e].age+=g,P[e].age>2.6&&P.splice(e,1);A.fill(0),P.forEach((e,$)=>{A[$*4]=e.x,A[$*4+1]=e.y,A[$*4+2]=e.age,A[$*4+3]=1});let W=1-Math.pow(1-V,3);c.viewport(0,0,n.width,n.height),c.useProgram(C.program),c.bindVertexArray(I);let b=C.uniforms;c.uniform2f(b.uResolution,n.width,n.height),c.uniform1f(b.uPixel,L.ratio),c.uniform1f(b.uTime,u),c.uniform1f(b.uLines,r.lines),c.uniform1f(b.uWidth,r.width),c.uniform1f(b.uGlow,r.glow),c.uniform1f(b.uBrightness,r.brightness),c.uniform1f(b.uHighlight,r.highlight),c.uniform1f(b.uHighlightWidth,r.highlightWidth),c.uniform1f(b.uWarp,r.warp*(.25+.75*W)),c.uniform1f(b.uScale,r.scale),c.uniform1f(b.uRotation,r.rotation),c.uniform3f(b.uColor1,r.color1[0],r.color1[1],r.color1[2]),c.uniform3f(b.uColor2,r.color2[0],r.color2[1],r.color2[2]),c.uniform3f(b.uColor3,r.color3[0],r.color3[1],r.color3[2]),c.uniform1f(b.uCycle,T),c.uniform1f(b.uEdge,r.edge),c.uniform4f(b.uMouse,E.x,E.y,E.presence*r.influence*.16,.2),c.uniform4fv(b.uRipples,A),c.uniform1f(b.uReveal,W),c.uniform1f(b.uLight,r.light?1:0),c.uniform1f(b.uOpacity,r.opacity),c.drawArrays(c.TRIANGLES,0,3);let H=Math.abs(N-E.presence)>.002;(r.speed>0&&!_||V<1||H||P.length>0||U)&&Q&&ne&&(O=requestAnimationFrame(ye))},te=()=>{O||Z||!Q||!ne||(X=performance.now(),O=requestAnimationFrame(ye))},Ne=()=>{ee=!0,te()},be=S=>{let g=t.getBoundingClientRect();return{x:S.clientX-g.left,y:S.clientY-g.top,inside:S.clientX>=g.left&&S.clientX<=g.right&&S.clientY>=g.top&&S.clientY<=g.bottom}},Ee=S=>{if(S.pointerType!=="mouse")return;let g=be(S);k.x=g.x,k.y=g.y,k.inside=g.inside,te()},Se=S=>{let g=be(S);if(!g.inside||!r.clickRipple||_)return;let[U,N]=we(g.x,g.y);P.push({x:U,y:N,age:0}),P.length>4&&P.shift(),te()},Re=()=>{k.inside=!1,te()};window.addEventListener("pointermove",Ee,{passive:!0}),window.addEventListener("pointerdown",Se,{passive:!0}),document.documentElement.addEventListener("pointerleave",Re);let Me=S=>{S.preventDefault(),Z=!0,cancelAnimationFrame(O),O=0},Te=()=>{f(),v(p+1)};n.addEventListener("webglcontextlost",Me),n.addEventListener("webglcontextrestored",Te);let Le=new ResizeObserver(Ne);Le.observe(t);let Ce=new IntersectionObserver(S=>{Q=S.some(g=>g.isIntersecting),te()});Ce.observe(t);let Pe=()=>{ne=document.visibilityState!=="hidden",te()};document.addEventListener("visibilitychange",Pe),f=()=>{cancelAnimationFrame(O),Le.disconnect(),Ce.disconnect(),window.removeEventListener("pointermove",Ee),window.removeEventListener("pointerdown",Se),document.documentElement.removeEventListener("pointerleave",Re),document.removeEventListener("visibilitychange",Pe),n.removeEventListener("webglcontextlost",Me),n.removeEventListener("webglcontextrestored",Te),c.isContextLost()||(c.deleteVertexArray(I),c.deleteProgram(C.program))}};return v(0),()=>{f(),n.remove()}}var xe=document.querySelector("footer.ufoot"),ho=!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData&&!(typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=2);if(xe&&ho&&!xe.querySelector(".ufoot-waves")){let t=()=>{if(!xe.isConnected||xe.querySelector(".ufoot-waves"))return;let r=document.createElement("div");r.className="ufoot-waves",r.setAttribute("aria-hidden","true"),xe.prepend(r);let n=document.body.matches(".user-photo-theme, .app-page"),f={speed:.22,lineCount:36,lineWidth:1.1,glow:.5,brightness:1.1,highlight:1,highlightWidth:1.7,warpIntensity:1.1,warpScale:1.3,rotation:-14,edgeFade:.25,mouseInfluence:1.8,clickRipple:!1};mo(r,n?{...f,color1:"#e0525a",color2:"#b91c1c",color3:"#f08a8f",opacity:.75}:{...f,color1:"#93000b",color2:"#b91c1c",color3:"#4a0a10",lightMode:!0,opacity:.55})},i=()=>"requestIdleCallback"in window?requestIdleCallback(t,{timeout:2500}):setTimeout(t,600);document.readyState==="complete"?i():window.addEventListener("load",i,{once:!0})}
