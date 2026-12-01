import{clearSession as _t,confirmLogout as Ct,displayName as Pt,fetchCurrentUser as At,roleLabel as kt}from"/auth-api.js";var ht=()=>{let t=document.querySelector(".unav-links"),a=t?.querySelector(".is-active");!a||t.scrollWidth<=t.clientWidth||(t.scrollLeft=a.getBoundingClientRect().left-t.getBoundingClientRect().left+t.scrollLeft-(t.clientWidth-a.offsetWidth)/2)};ht();window.addEventListener("load",ht,{once:!0});var pt=t=>document.querySelector(`link[href="${t}"]`)?Promise.resolve():new Promise(a=>{let o=document.createElement("link");o.rel="stylesheet",o.href=t,o.onload=a,o.onerror=a,document.head.append(o)}),Ft=()=>{try{return JSON.parse(sessionStorage.getItem("ai_legal_user")||"null")}catch{return null}},ft="ai_legal_breadcrumbs",vt=t=>{try{let a=JSON.parse(sessionStorage.getItem(ft)||"[]");sessionStorage.setItem(ft,JSON.stringify([...a,t.slice(0,60)].slice(-20)))}catch{}};vt(`open ${location.pathname}`);var Fe=null,De=!1,gt=()=>(Fe||(Fe=Promise.all([pt("/report-ui.css"),import("/report-ui.js")]).then(([,t])=>(De=!0,t)).catch(t=>{throw Fe=null,t})),Fe),he=t=>{["citizen","lawyer"].includes(t?.role)?(document.documentElement.dataset.canReport="true",document.documentElement.dataset.reportRole=t.role,document.dispatchEvent(new Event("ai-legal:report-ready"))):t===null&&(delete document.documentElement.dataset.canReport,delete document.documentElement.dataset.reportRole)},pe=Ft();pe&&he(pe);window.addEventListener("ai-legal:user-ready",t=>{he(t.detail),Ye()});window.addEventListener("ai-legal:session-ended",()=>he(null));document.addEventListener("click",t=>{if(!De){let h=t.target.closest?.('button, a, [role="button"]'),f=(h?.getAttribute("aria-label")||h?.textContent||"").replace(/\s+/g," ").trim();f&&vt(`click ${f}`)}let a=t.target.closest?.("[data-report]");if(!a||De||document.documentElement.dataset.canReport!=="true")return;t.preventDefault();let o=a.dataset,r=h=>h?h.split(",").map(f=>f.trim()).filter(Boolean):void 0,s={target_type:o.reportTargetType,target_id:o.reportTargetId};gt().then(h=>o.report==="ticket"?h.openTicket({...s,category:o.reportCategory,reasons:r(o.reportReasons),heading:o.reportHeading}):h.openQuickError({...s,feature_code:o.reportFeature,action:o.reportAction,reason:o.reportReason})).catch(()=>{})},!0);window.addEventListener("ai-legal:api-error",t=>{if(De||document.documentElement.dataset.canReport!=="true")return;let a=t.detail;gt().then(()=>{window.dispatchEvent(new CustomEvent("ai-legal:api-error",{detail:a}))}).catch(()=>{})});var B=document.querySelector("[data-notification-bell]"),je=!1,me=null,Ie=({openAfter:t=!1}={})=>!B||je?me||Promise.resolve():(t&&(B.dataset.openOnMount="true"),me||(me=Promise.all([pt("/notification-bell.css"),import("/notification-bell.js")]).then(()=>{je=!0}).catch(()=>{me=null})),me),Dt=()=>{if(!B||B.dataset.mounted||B.dataset.placeholder)return;B.dataset.placeholder="true";let t=document.createElement("button");t.type="button",t.className="nbell-button",t.setAttribute("aria-haspopup","true"),t.setAttribute("aria-expanded","false"),t.setAttribute("aria-label","Th\xF4ng b\xE1o"),t.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.5L4.5 15v1.5h15V15L18 12.5V9a6 6 0 0 0-6-6Zm-2 15.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';let a=document.createElement("span");a.className="nbell-badge",a.setAttribute("aria-hidden","true"),a.hidden=!0,t.append(a),t.addEventListener("pointerenter",()=>{Ie({openAfter:!1})},{once:!0}),t.addEventListener("click",()=>{Ie({openAfter:!0})},{once:!0}),B.append(t),B.hidden=!1},mt=!1,Ye=()=>{if(!B||je||(Dt(),mt))return;mt=!0;let t=()=>{typeof window.requestIdleCallback=="function"?window.requestIdleCallback(()=>{Ie()},{timeout:2500}):window.setTimeout(()=>{Ie()},1200)};document.readyState==="complete"?t():window.addEventListener("load",t,{once:!0})};pe&&B&&Ye();var J=document.querySelector("header.unav[data-public]");if(J){let t=()=>{let s=J.querySelector(".unav-brand");s&&(s.href="/dashboard");let h=J.querySelector("[data-account-link]");h&&(h.href="/dashboard",h.title="V\u1EC1 trang qu\u1EA3n tr\u1ECB");let f=J.querySelector(".unav-links");if(!f||f.dataset.roleNav==="admin")return;f.dataset.roleNav="admin";let l=new URLSearchParams(location.search).get("from"),C=l==="businessforms"||l==="business-form-templates"?"ho-so-ho-kinh-doanh":"ho-so-dat-dai";f.innerHTML=[["tong-quan","/dashboard","T\u1ED5ng quan"],["ho-so-dat-dai","/land-form-templates","H\u1ED3 s\u01A1 \u0111\u1EA5t \u0111ai"],["ho-so-ho-kinh-doanh","/business-form-templates","H\u1ED3 s\u01A1 h\u1ED9 kinh doanh"],["quan-ly-nguoi-dung","/user-management","Qu\u1EA3n l\xFD ng\u01B0\u1EDDi d\xF9ng"],["quan-ly-van-ban-luat","/admin-legal-documents","Qu\u1EA3n l\xFD v\u0103n b\u1EA3n lu\u1EADt"]].map(([x,S,g])=>`<a class="unav-link${x===C?" is-active":""}"${x===C?' aria-current="page"':""} data-path="${x}" href="${S}">${g}</a>`).join("")},a=new URLSearchParams(location.search).get("from");(a==="land-form-templates"||a==="landforms"||a==="land-forms"||a==="businessforms"||a==="business-form-templates")&&t();let o=s=>{s?.role==="admin"&&t();let h={name:Pt(s),role:kt(s.role)};J.querySelectorAll("[data-user-field]").forEach(f=>{f.textContent=h[f.dataset.userField]??""})};pe&&o(pe);let r=await At().catch(()=>null);r?(o(r),he(r),Ye(),J.querySelector("[data-logout]").addEventListener("click",()=>Ct(r))):(_t(),he(null),B&&(B.hidden=!0),J.querySelector("[data-account-link]").hidden=!0,J.querySelector("[data-logout]").hidden=!0,J.querySelector(".unav-login").hidden=!1)}var ve=matchMedia("(prefers-reduced-motion: reduce)"),xt="pn-prev-active",Oe={get:t=>{try{return sessionStorage.getItem(t)}catch{return null}},set:(t,a)=>{try{sessionStorage.setItem(t,a)}catch{}}};function It(t){let a=document.createElement("span");a.className="pill-nav__dot",a.setAttribute("aria-hidden","true");let o=[],r=0,s=0,h=0,f=0,l=0,C=()=>{o=[...t.querySelectorAll("a.unav-link")],o.forEach(d=>{if(d.querySelector(".pill-nav__face"))return;let k=d.textContent.trim();d.textContent="",d.insertAdjacentHTML("beforeend",'<span class="pill-nav__fill" aria-hidden="true"></span><span class="pill-nav__face"></span><span class="pill-nav__face-alt" aria-hidden="true"></span>'),d.querySelector(".pill-nav__face").textContent=k,d.querySelector(".pill-nav__face-alt").textContent=k,d.addEventListener("pointerenter",V=>{V.pointerType!=="touch"&&d.toggleAttribute("data-hover",!0)}),d.addEventListener("pointerleave",()=>d.removeAttribute("data-hover")),d.addEventListener("focus",()=>{d.matches(":focus-visible")&&d.toggleAttribute("data-hover",!0)}),d.addEventListener("blur",()=>d.removeAttribute("data-hover"))}),a.isConnected||t.append(a),x()},x=()=>o.forEach(d=>d.style.setProperty("--pn-fill",`${Math.ceil(2*Math.hypot(d.offsetWidth/2,d.offsetHeight))+2}px`)),S=d=>d.offsetLeft+d.offsetWidth/2,g=()=>o.find(d=>d.getAttribute("aria-current")==="page"||d.classList.contains("is-active")),T=()=>{let d=Math.min(Math.abs(s)/700,2.2);a.style.transform=`translate3d(${r.toFixed(2)}px,0,0) scaleX(${(1+d).toFixed(3)})`,a.style.opacity=h.toFixed(3)},E=d=>{f=0;let k=l?Math.min(.05,(d-l)/1e3):1/60;l=d;let V=g(),O=!1;if(V){let X=S(V),Q=360,ne=1-.5*.3,Z=Math.ceil(k*240),ee=k/Z;for(let se=0;se<Z;se++)s+=(-Q*(r-X)-2*ne*Math.sqrt(Q)*s)*ee,r+=s*ee;h+=(1-h)*(1-Math.exp(-k/.1)),O=Math.abs(r-X)>.05||Math.abs(s)>.5||h<.999,O||(r=X,s=0,h=1)}T(),O&&(f=requestAnimationFrame(E))},L=()=>{f||(l=0,f=requestAnimationFrame(E))};C();let F=g();if(F){let d=o.find(k=>k.dataset.path===Oe.get(xt));r=S(d&&!ve.matches?d:F),h=d||ve.matches?1:0,Oe.set(xt,F.dataset.path||""),ve.matches?(r=S(F),h=1,T()):L()}return new ResizeObserver(()=>{x();let d=g();d&&!f&&(r=S(d),T())}).observe(t),document.fonts?.ready.then(()=>{x();let d=g();d&&!f&&(r=S(d),T())}),new MutationObserver(()=>{(o.some(d=>!d.isConnected)||t.querySelector("a.unav-link:not(:has(.pill-nav__face))"))&&(C(),L())}).observe(t,{childList:!0}),t}var Ot=t=>{ve.matches||Oe.get("pn-intro")||(Oe.set("pn-intro","1"),document.querySelector(".unav-brand img")?.animate([{opacity:0,transform:"scale(.6)"},{opacity:1,transform:"scale(1)"}],{duration:700,easing:"cubic-bezier(.34,1.56,.64,1)",fill:"backwards"}),t.querySelectorAll("a.unav-link").forEach((a,o)=>a.animate([{opacity:0,transform:"translateX(-10px)"},{opacity:1,transform:"none"}],{duration:560,delay:200+o*50,easing:"cubic-bezier(.22,1,.36,1)",fill:"backwards"})))},Ke=document.querySelector(".unav-brand img");Ke?.closest("a")?.addEventListener("pointerenter",t=>{t.pointerType==="touch"||ve.matches||Ke.getAnimations().length||Ke.animate([{transform:"rotate(0)"},{transform:"rotate(360deg)"}],{duration:900,easing:"cubic-bezier(.65,0,.25,1)"})});var Je=document.querySelector(".unav-links");Je&&(It(Je),Ot(Je));var Nt={focus:0,part:1,none:2},Ut={dots:0,dashes:.45,lines:1},Vt={depth:0,along:1,across:2},qt=[0,.75,.35],yt=[[0,0,0,0],[1.9,-4.6,-.08,2.4],[-1.05,2,.12,4.1]],Gt=[1,.5,.55],Bt=Math.PI/180,zt=1/(2*Math.tan(.56/2)),re=`#version 300 es
precision highp float;
`,Wt=`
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
${Wt}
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
  float focalPx = uViewport.y * ${zt.toFixed(5)} / max(depth, 0.1);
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
}`,wt=`${re}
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
}`,Ne=`${re}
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
}`,Jt=["uTime","uTwist","uRoll","uWaves","uWidth","uRibbon","uOrient","uScale","uPlace","uVolume"],Qt=[...Jt,"uViewProj","uEye","uViewport","uDpr","uFibers","uDots","uFlow","uSize","uFocus","uDof","uMaxCoc","uFocal","uIntro","uPulse","uHover","uPart","uDotLength","uSparkle","uDepthSpread","uGain","uTips","uTint","uGradient","uFold","uGlowColor","uLineColor","uSecondaryColor"],Zt=["uViewProj","uViewport","uDpr","uTime","uSize","uFocus","uDof","uMaxCoc","uFocal","uIntro","uSparkle","uScale","uGradient","uGain","uGlowColor","uLineColor","uSecondaryColor"],Qe=["uSource","uTexel"],eo=["uScene","uBloom","uGlow","uBrightness","uLightMode","uGrain","uVignette","uFrame","uView","uDpr"],D=(t,a,o)=>Math.min(o,Math.max(a,t)),bt=(t,a,o)=>{let r=t.createShader(a);return r?(t.shaderSource(r,o),t.compileShader(r),t.getShaderParameter(r,t.COMPILE_STATUS)?r:(t.deleteShader(r),null)):null},de=(t,a,o,r)=>{let s=bt(t,t.VERTEX_SHADER,a),h=bt(t,t.FRAGMENT_SHADER,o),f=t.createProgram();if(!s||!h||!f)return null;if(t.attachShader(f,s),t.attachShader(f,h),t.linkProgram(f),t.deleteShader(s),t.deleteShader(h),!t.getProgramParameter(f,t.LINK_STATUS))return t.deleteProgram(f),null;let l={};for(let C of r)l[C]=t.getUniformLocation(f,C);return{program:f,uniforms:l}},to=(t,a,o,r)=>{let s=1/Math.tan(t/2),h=1/(o-r);return[s/a,0,0,0,0,s,0,0,0,0,(r+o)*h,-1,0,0,2*r*o*h,0]},oo=(t,a)=>{let o=new Array(16);for(let r=0;r<4;r+=1)for(let s=0;s<4;s+=1)o[r*4+s]=t[s]*a[r*4]+t[4+s]*a[r*4+1]+t[8+s]*a[r*4+2]+t[12+s]*a[r*4+3];return o},ro=(t,a,o)=>{let r=Math.cos(t),s=Math.sin(t),h=Math.cos(a),f=Math.sin(a),l=Math.cos(o),C=Math.sin(o),x=[r,0,-s,0,1,0,s,0,r],S=[1,0,0,0,h,f,0,-f,h],g=[l,C,0,-C,l,0,0,0,1],T=(E,L)=>{let F=new Array(9);for(let d=0;d<3;d+=1)for(let k=0;k<3;k+=1)F[d*3+k]=E[k]*L[d*3]+E[3+k]*L[d*3+1]+E[6+k]*L[d*3+2];return F};return T(g,T(S,x))},no=(t,a)=>[t[0]*a[0]+t[3]*a[1]+t[6]*a[2],t[1]*a[0]+t[4]*a[1]+t[7]*a[2],t[2]*a[0]+t[5]*a[1]+t[8]*a[2]];function ao(t,a={}){let{glowColor:o="#8b5cf6",lineColor:r,secondaryColor:s,gradient:h="depth",speed:f=.5,scale:l=1,rotation:C=18,rollSpeed:x=.15,layers:S=3,waves:g=1,twist:T=1.2,threads:E=72,volume:L=.7,spread:F=1,density:d=1,thickness:k=1,flow:V=.4,fiberStyle:O="dots",tips:X=0,foldGlow:Q=1,perspective:ne=.65,depthOfField:Z=.85,focusDepth:ee=0,particles:se=.5,sparkle:ye=.5,glow:we=.8,brightness:te=1,vignette:Ue=.3,grain:be=.06,mouseInteraction:Ee=!0,hoverEffect:Se="focus",mouseStrength:Re=1,pulseOnClick:Me=!0,intro:Le=!0,lightMode:Te=!1,paused:_e=!1,dpr:Ce}=a,y={current:{glowColor:String(o),lineColor:r?String(r):"",secondaryColor:s?String(s):"",gradient:Vt[h]??0,speed:Math.max(0,f),scale:D(l,.3,3),rotation:C*Bt,rollSpeed:x,layers:D(Math.round(S),1,3),waves:Math.max(0,g),twist:Math.max(0,T),threads:D(Math.round(E),6,180),volume:D(L,0,2),spread:D(F,.2,3),density:D(d,.2,3),thickness:D(k,.2,4),flow:V,dotLength:Ut[O]??0,tips:D(X,0,1),foldGlow:D(Q,0,3),perspective:D(ne,0,1),depthOfField:D(Z,0,2),focusDepth:D(ee,-1,1),particles:D(se,0,2),sparkle:D(ye,0,2),glow:Math.max(0,we),brightness:Math.max(0,te),vignette:D(Ue,0,1),grain:Math.max(0,be),mouseInteraction:Ee,hover:Nt[Se]??0,mouseStrength:Math.max(0,Re),pulseOnClick:Me,intro:Le,lightMode:Te,paused:_e,dpr:Ce}},N={current:null},U={current:document.createElement("div")},z={current:document.createElement("canvas")};U.current.className="ghost-fibers-container",z.current.className="ghost-fibers-canvas",z.current.setAttribute("aria-hidden","true"),U.current.append(z.current),t.append(U.current);let M=(()=>{let H=U.current,P=z.current,e=P?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!H||!P||!e)return()=>{};let $=!!e.getExtension("EXT_color_buffer_float"),ae=de(e,Xt,wt,Qt),Pe=de(e,Ht,wt,Zt),Ve=de(e,Ne,$t,Qe),qe=de(e,Ne,jt,Qe),Ge=de(e,Ne,Yt,Qe),Ae=de(e,Ne,Kt,eo);if(!ae||!Pe||!Ve||!qe||!Ge||!Ae)return()=>{};let St=$?e.RGBA16F:e.RGBA8,et=()=>({texture:null,framebuffer:e.createFramebuffer(),width:0,height:0}),tt=(n,c,u)=>{if(n.texture&&n.width===c&&n.height===u)return;n.texture&&e.deleteTexture(n.texture);let m=e.createTexture();e.bindTexture(e.TEXTURE_2D,m),e.texStorage2D(e.TEXTURE_2D,1,St,c,u),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.bindFramebuffer(e.FRAMEBUFFER,n.framebuffer),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,m,0),n.texture=m,n.width=c,n.height=u},oe=et(),q=Array.from({length:5},et),Be=e.createVertexArray(),ze=document.createElement("canvas");ze.width=1,ze.height=1;let ce=ze.getContext("2d",{willReadFrequently:!0}),fe=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,i={time:0,roll:0,flow:0,frame:0,intro:y.current.intro&&!fe?0:2.6,width:1,height:1,fit:1,colorKey:"",glow:[.55,.36,.96],line:[1,.85,.98],secondary:[.44,.29,.77],pointer:{x:0,y:0,inside:!1},hover:{x:0,y:0,presence:0,placed:!1},look:{x:0,y:0,vx:0,vy:0},focus:7.5+y.current.focusDepth*3,pulse:{s:0,age:9,strength:0,ribbon:0},camera:null},le=0,ue=0,ke=!0,We=!0,Xe=(n,c)=>{if(!ce||!n)return c;let u=/^[0-9a-f]{3,8}$/i.test(n)?`#${n}`:n;ce.clearRect(0,0,1,1),ce.fillStyle="#000000",ce.fillStyle=u,ce.fillRect(0,0,1,1);let[m,R,w]=ce.getImageData(0,0,1,1).data;return[m/255,R/255,w/255]},Rt=n=>{let c=`${n.glowColor}|${n.lineColor}|${n.secondaryColor}|${n.lightMode}`;c!==i.colorKey&&(i.colorKey=c,i.glow=Xe(n.glowColor,[.55,.36,.96]),i.secondary=n.secondaryColor?Xe(n.secondaryColor,i.glow):i.glow.map(u=>u*.8),n.lineColor?i.line=Xe(n.lineColor,i.glow):i.line=n.lightMode?i.glow:i.glow.map(u=>u+(1-u)*.72))},Mt=(n,c,u,m)=>{let R=yt[u],w=R[3],b=n*24,A=m*(.52*Math.sin(b*.43+c*.31+w)+.26*Math.sin(b*.79-c*.23+1.3+w*.7))+R[0]+b*R[2],G=m*.65*Math.sin(b*.33+c*.19+.7+w*1.3)+R[1];return[b,A,G]},Lt=n=>{let c=i.width/Math.max(i.height,1),u=[0,0,7.5],m=to(.56,c,.1,60),R=[1,0,0,0,0,1,0,0,0,0,1,0,-u[0],-u[1],-u[2],1],w=ro(n.perspective*.85+i.look.x*.22,.12-i.look.y*.14,n.rotation);return{eye:u,viewProj:oo(m,R),orient:w}},Tt=(n,c)=>{let u=n.viewProj,m=u[0]*c[0]+u[4]*c[1]+u[8]*c[2]+u[12],R=u[1]*c[0]+u[5]*c[1]+u[9]*c[2]+u[13],w=u[3]*c[0]+u[7]*c[1]+u[11]*c[2]+u[15];return{x:(m/w*.5+.5)*i.width,y:(.5-R/w*.5)*i.height,depth:w}},ot=(n,c,u)=>{let m=i.camera;if(!m)return null;let R=null;for(let w=0;w<n.layers;w+=1)for(let b=0;b<=96;b+=1){let A=b/96-.5,G=Mt(A,i.time,w,n.waves).map(I=>I*n.scale*i.fit),v=no(m.orient,G),j=Tt(m,v),Y=Math.hypot(j.x-c,j.y-u);(!R||Y<R.gap)&&(R={gap:Y,s:A,ribbon:w,depth:j.depth})}return R},rt=()=>{let n=y.current,c=Math.max(1,H.clientWidth),u=Math.max(1,H.clientHeight),m=Math.min(n.dpr||window.devicePixelRatio||1,2),R=Math.max(c,u)*m,w=R>2400?m*2400/R:m,b=Math.max(1,Math.round(c*w)),A=Math.max(1,Math.round(u*w));(P.width!==b||P.height!==A)&&(P.width=b,P.height=A),i.width=c,i.height=u,i.fit=D(c/u/1.5,.6,1),$e()},He=(n,c,u,m)=>{e.bindFramebuffer(e.FRAMEBUFFER,c.framebuffer),e.viewport(0,0,c.width,c.height),e.useProgram(n.program),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,u.texture),e.uniform1i(n.uniforms.uSource,0),e.uniform2f(n.uniforms.uTexel,m[0],m[1]),e.drawArrays(e.TRIANGLES,0,3)},$e=()=>{let n=y.current;Rt(n);let c=Lt(n);i.camera=c;let u=P.height/Math.max(i.height,1),m=n.paused||fe?1:D(i.intro/2.6,0,1),R=1-(1-m)*(1-m)*(1-m);tt(oe,P.width,P.height),e.bindVertexArray(Be),e.bindFramebuffer(e.FRAMEBUFFER,oe.framebuffer),e.viewport(0,0,P.width,P.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE);let w=Math.round(260*n.density),b=22*D(Math.sqrt(56e3/(n.threads*w*n.layers)),.45,1),A=Math.max(.8*n.thickness,.45)**2/.64,G=Math.pow(n.threads/72*n.density*A,-.75);e.useProgram(ae.program);let v=ae.uniforms;e.uniform1f(v.uTime,i.time),e.uniform1f(v.uTwist,n.twist),e.uniform1f(v.uRoll,i.roll),e.uniform1f(v.uWaves,n.waves),e.uniform1f(v.uWidth,.62*n.spread),e.uniformMatrix3fv(v.uOrient,!1,c.orient),e.uniform1f(v.uScale,n.scale*i.fit),e.uniformMatrix4fv(v.uViewProj,!1,c.viewProj),e.uniform3f(v.uEye,c.eye[0],c.eye[1],c.eye[2]),e.uniform2f(v.uViewport,P.width,P.height),e.uniform1f(v.uDpr,u),e.uniform1f(v.uFibers,n.threads),e.uniform1f(v.uDots,w),e.uniform1f(v.uFlow,i.flow),e.uniform1f(v.uSize,1.6*n.thickness),e.uniform1f(v.uFocus,i.focus),e.uniform1f(v.uDof,n.depthOfField),e.uniform1f(v.uMaxCoc,b),e.uniform1f(v.uFocal,7.5),e.uniform1f(v.uIntro,R),e.uniform4f(v.uPulse,i.pulse.s,i.pulse.age,i.pulse.strength,i.pulse.ribbon),e.uniform4f(v.uHover,i.hover.x*u,(i.height-i.hover.y)*u,140*u,i.hover.presence*n.mouseStrength),e.uniform1f(v.uPart,n.hover===1?1:0),e.uniform1f(v.uDotLength,n.dotLength),e.uniform1f(v.uSparkle,n.sparkle),e.uniform1f(v.uDepthSpread,.12),e.uniform1f(v.uVolume,n.volume),e.uniform3f(v.uGlowColor,i.glow[0],i.glow[1],i.glow[2]),e.uniform3f(v.uLineColor,i.line[0],i.line[1],i.line[2]),e.uniform3f(v.uSecondaryColor,i.secondary[0],i.secondary[1],i.secondary[2]),e.uniform1f(v.uTips,n.tips),e.uniform1f(v.uGradient,n.gradient),e.uniform1f(v.uFold,n.foldGlow);for(let p=0;p<n.layers;p+=1){let K=yt[p];e.uniform1f(v.uRibbon,p),e.uniform4f(v.uPlace,K[0],K[1],K[2],K[3]),e.uniform1f(v.uGain,Gt[p]*G),e.uniform1f(v.uTint,qt[p]),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,n.threads*w)}let j=Math.round(420*n.particles);if(j>0){e.useProgram(Pe.program);let p=Pe.uniforms;e.uniformMatrix4fv(p.uViewProj,!1,c.viewProj),e.uniform2f(p.uViewport,P.width,P.height),e.uniform1f(p.uDpr,u),e.uniform1f(p.uTime,i.time),e.uniform1f(p.uSize,2.2*n.thickness),e.uniform1f(p.uFocus,i.focus),e.uniform1f(p.uDof,n.depthOfField),e.uniform1f(p.uMaxCoc,22),e.uniform1f(p.uFocal,7.5),e.uniform1f(p.uIntro,R),e.uniform1f(p.uSparkle,n.sparkle),e.uniform1f(p.uScale,n.scale*i.fit),e.uniform1f(p.uGradient,n.gradient),e.uniform1f(p.uGain,1/n.thickness),e.uniform3f(p.uGlowColor,i.glow[0],i.glow[1],i.glow[2]),e.uniform3f(p.uLineColor,i.line[0],i.line[1],i.line[2]),e.uniform3f(p.uSecondaryColor,i.secondary[0],i.secondary[1],i.secondary[2]),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,j)}e.disable(e.BLEND);let Y=n.glow>.001&&!n.lightMode;if(e.bindVertexArray(Be),Y){q.forEach((p,K)=>{tt(p,Math.max(1,Math.round(P.width/2**(K+1))),Math.max(1,Math.round(P.height/2**(K+1))))}),He(Ve,q[0],oe,[.5/oe.width,.5/oe.height]);for(let p=1;p<5;p+=1)He(qe,q[p],q[p-1],[1/q[p-1].width,1/q[p-1].height]);e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE);for(let p=4;p>0;p-=1)He(Ge,q[p-1],q[p],[.5/q[p].width,.5/q[p].height]);e.disable(e.BLEND)}e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,P.width,P.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.useProgram(Ae.program);let I=Ae.uniforms;e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,oe.texture),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,Y?q[0].texture:oe.texture),e.uniform1i(I.uScene,0),e.uniform1i(I.uBloom,1),e.uniform1f(I.uGlow,Y?n.glow:0),e.uniform1f(I.uBrightness,n.brightness),e.uniform1f(I.uLightMode,n.lightMode?1:0),e.uniform1f(I.uGrain,n.grain),e.uniform1f(I.uVignette,n.vignette),e.uniform1f(I.uFrame,i.frame%977),e.uniform2f(I.uView,P.width,P.height),e.uniform1f(I.uDpr,u),e.drawArrays(e.TRIANGLES,0,3),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,null),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,null),e.bindVertexArray(null)},nt=n=>{if(le=0,!We||!ke||document.hidden)return;let c=y.current,u=ue?(n-ue)/1e3:1/60,m=Math.min(.05,u);ue=n;let R=!c.paused&&!fe;R?(i.frame+=1,i.time+=m*c.speed,i.roll+=m*c.speed*c.rollSpeed,i.flow+=m*c.flow*12,i.intro+=Math.min(u,1)):i.intro<2.6&&(i.intro=2.6),i.pulse.age+=m,i.pulse.strength=Math.max(0,1-i.pulse.age/1.8)**2;let{pointer:w,hover:b,look:A}=i,G=c.mouseInteraction&&w.inside&&!fe;G&&!b.placed&&(b.x=w.x,b.y=w.y,b.placed=!0),b.x+=(w.x-b.x)*(1-Math.exp(-m/.08)),b.y+=(w.y-b.y)*(1-Math.exp(-m/.08));let v=G?1:0;b.presence+=(v-b.presence)*(1-Math.exp(-m/(v>b.presence?.3:.6))),!G&&b.presence<.001&&(b.placed=!1);let j=G?(w.x/i.width-.5)*.5:0,Y=G?(.5-w.y/i.height)*.5:0;A.vx+=(30*(j-A.x)-11*A.vx)*m,A.vy+=(30*(Y-A.y)-11*A.vy)*m,A.x+=A.vx*m,A.y+=A.vy*m;let I=7.5+c.focusDepth*3,p=I;if(G&&c.hover===0){let dt=ot(c,b.x,b.y);dt&&(p=I+(dt.depth-I)*b.presence*Math.min(1,c.mouseStrength))}i.focus+=(p-i.focus)*(1-Math.exp(-m/.35)),$e();let K=Math.abs(v-b.presence)>.002||Math.abs(j-A.x)>2e-4||Math.abs(Y-A.y)>2e-4||Math.abs(p-i.focus)>.001||i.pulse.strength>.001;R||K?le=requestAnimationFrame(nt):ue=0},ie=()=>{!le&&We&&ke&&!document.hidden&&(le=requestAnimationFrame(nt))},at=n=>{let c=H.getBoundingClientRect(),u=n.clientX-c.left,m=n.clientY-c.top;i.pointer.x=u,i.pointer.y=m,i.pointer.inside=u>=0&&m>=0&&u<=c.width&&m<=c.height,ie()},it=n=>{let c=y.current;if(!c.mouseInteraction||!c.pulseOnClick||n.button!==0||fe||n.target instanceof Element&&n.target.closest('a, button, input, textarea, select, label, [role="button"]'))return;let u=H.getBoundingClientRect(),m=n.clientX-u.left,R=n.clientY-u.top;if(m<0||R<0||m>u.width||R>u.height)return;let w=ot(c,m,R);w&&(i.pulse={s:w.s,age:0,strength:1,ribbon:w.ribbon}),ie()},st=()=>{i.pointer.inside=!1,ie()},ct=()=>{ue=0,ie()},lt=new ResizeObserver(rt);lt.observe(H);let ut=new IntersectionObserver(n=>{ke=n.some(c=>c.isIntersecting),ke&&(ue=0,ie())});return ut.observe(H),window.addEventListener("pointermove",at,{passive:!0}),window.addEventListener("pointerdown",it),document.documentElement.addEventListener("pointerleave",st),document.addEventListener("visibilitychange",ct),rt(),ie(),N.current=()=>{le||$e(),ie()},()=>{We=!1,cancelAnimationFrame(le),N.current=null,lt.disconnect(),ut.disconnect(),window.removeEventListener("pointermove",at),window.removeEventListener("pointerdown",it),document.documentElement.removeEventListener("pointerleave",st),document.removeEventListener("visibilitychange",ct),e.deleteVertexArray(Be),[oe,...q].forEach(n=>{n.texture&&e.deleteTexture(n.texture),e.deleteFramebuffer(n.framebuffer)}),[ae,Pe,Ve,qe,Ge,Ae].forEach(n=>e.deleteProgram(n.program))}})();return()=>{M(),U.current.remove()}}var ge=document.querySelector(".unav-top"),io=!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData&&!(typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=2);if(ge&&io&&!ge.querySelector(".unav-fibers")){let t=()=>{if(!ge.isConnected||ge.querySelector(".unav-fibers"))return;let o=document.createElement("div");o.className="unav-fibers",o.setAttribute("aria-hidden","true"),ge.prepend(o);let r=!0;try{r=!sessionStorage.getItem("gf-intro"),sessionStorage.setItem("gf-intro","1")}catch{}ao(o,{glowColor:"#ff9a8f",secondaryColor:"#e0525a",lineColor:"#fff1ec",gradient:"along",layers:2,threads:44,density:.7,thickness:.9,scale:1,rotation:4,perspective:.55,waves:.8,twist:.9,speed:.28,flow:.25,rollSpeed:.1,depthOfField:.6,particles:.15,sparkle:.35,glow:.55,brightness:1,vignette:.3,grain:.03,hoverEffect:"focus",mouseStrength:.8,pulseOnClick:!1,intro:r})},a=()=>"requestIdleCallback"in window?requestIdleCallback(t,{timeout:2500}):setTimeout(t,600);document.readyState==="complete"?a():window.addEventListener("load",a,{once:!0})}var so=`#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`,co=`#version 300 es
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
}`,W=(t,a,o)=>Math.min(o,Math.max(a,t)),Ze=t=>{let a=String(t||"").trim(),o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(a);if(o){let r=o[1].length===3?o[1].replace(/./g,s=>s+s):o[1];return[0,2,4].map(s=>parseInt(r.slice(s,s+2),16)/255)}return[1,1,1]},Et=(t,a,o)=>{let r=t.createShader(a);return r?(t.shaderSource(r,o),t.compileShader(r),t.getShaderParameter(r,t.COMPILE_STATUS)?r:(console.error(t.getShaderInfoLog(r)),t.deleteShader(r),null)):null},lo=t=>{let a=Et(t,t.VERTEX_SHADER,so),o=Et(t,t.FRAGMENT_SHADER,co),r=a&&o?t.createProgram():null;if(!a||!o||!r)return a&&t.deleteShader(a),o&&t.deleteShader(o),null;if(t.attachShader(r,a),t.attachShader(r,o),t.linkProgram(r),t.deleteShader(a),t.deleteShader(o),!t.getProgramParameter(r,t.LINK_STATUS))return console.error(t.getProgramInfoLog(r)),t.deleteProgram(r),null;let s={},h=t.getProgramParameter(r,t.ACTIVE_UNIFORMS);for(let f=0;f<h;f++){let l=t.getActiveUniform(r,f);l&&(s[l.name.replace(/\[0\]$/,"")]=t.getUniformLocation(r,l.name))}return{program:r,uniforms:s}},uo={color1:"#ffffff",color2:"#ffffff",color3:"#ffffff",colorCycleSpeed:1,speed:.3,lineCount:72,lineWidth:1.3,glow:.6,brightness:1,highlight:1,highlightWidth:1,warpIntensity:1,warpScale:1,rotation:-33,edgeFade:0,enableMouseInteraction:!0,mouseInfluence:2,clickRipple:!0,intro:!0,lightMode:!1,opacity:1,maxDevicePixelRatio:2},fo=t=>({color1:Ze(t.color1),color2:Ze(t.color2),color3:Ze(t.color3),cycleSpeed:t.colorCycleSpeed,speed:Math.max(0,t.speed),lines:W(t.lineCount,2,400),width:W(t.lineWidth,.25,12),glow:Math.max(0,t.glow),brightness:Math.max(0,t.brightness),highlight:W(t.highlight,0,1),highlightWidth:W(t.highlightWidth,.2,5),warp:W(t.warpIntensity,0,3),scale:W(t.warpScale,.2,4),rotation:t.rotation*Math.PI/180,edge:W(t.edgeFade,0,1),mouse:t.enableMouseInteraction,influence:W(t.mouseInfluence,0,3),clickRipple:t.clickRipple,intro:t.intro,light:t.lightMode,opacity:W(t.opacity,0,1),maxRatio:W(t.maxDevicePixelRatio,.5,3)});function mo(t,a={}){let o=fo({...uo,...a}),r=document.createElement("canvas");r.className="line-waves__canvas",r.setAttribute("aria-hidden","true"),t.classList.add("line-waves"),t.appendChild(r);let s=()=>{},h=f=>{let l=r.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"low-power"}),C=l?lo(l):null;if(!l||!C){r.remove();return}let x=window.matchMedia("(prefers-reduced-motion: reduce)").matches,S=l.createVertexArray(),g={width:1,height:1,ratio:1},T={x:0,y:0,inside:!1},E={x:0,y:0,presence:0,ready:!1},L=[],F=new Float32Array(16),d=Math.random()*60,k=0,V=o.intro&&!x&&f===0?0:1,O=0,X=0,Q=!1,ne=document.visibilityState!=="hidden",Z=!1,ee=!0,se=()=>{let _=t.getBoundingClientRect(),y=Math.max(1,_.width),N=Math.max(1,_.height),U=Math.min(window.devicePixelRatio||1,o.maxRatio,Math.sqrt(24e5/(y*N))),z=Math.max(1,Math.round(y*U)),M=Math.max(1,Math.round(N*U));(r.width!==z||r.height!==M)&&(r.width=z,r.height=M),g.width=y,g.height=N,g.ratio=z/y},ye=(_,y)=>[(_-g.width/2)/g.height,(g.height/2-y)/g.height],we=_=>{if(O=0,ee&&(ee=!1,se()),Z)return;let y=W((_-X)/1e3||0,0,.05);X=Math.max(X,_),x||(d+=y*o.speed*2.5,k+=y*o.speed*o.cycleSpeed*.05),V<1&&(V=Math.min(1,V+y/1.8));let N=o.mouse&&T.inside&&!x;if(N){let[e,$]=ye(T.x,T.y);E.ready||(E.x=e,E.y=$,E.ready=!0);let ae=1-Math.exp(-y*10);E.x+=(e-E.x)*ae,E.y+=($-E.y)*ae}let U=N?1:0;E.presence+=(U-E.presence)*(1-Math.exp(-y*5)),E.presence<.002&&!N&&(E.ready=!1);for(let e=L.length-1;e>=0;e--)L[e].age+=y,L[e].age>2.6&&L.splice(e,1);F.fill(0),L.forEach((e,$)=>{F[$*4]=e.x,F[$*4+1]=e.y,F[$*4+2]=e.age,F[$*4+3]=1});let z=1-Math.pow(1-V,3);l.viewport(0,0,r.width,r.height),l.useProgram(C.program),l.bindVertexArray(S);let M=C.uniforms;l.uniform2f(M.uResolution,r.width,r.height),l.uniform1f(M.uPixel,g.ratio),l.uniform1f(M.uTime,d),l.uniform1f(M.uLines,o.lines),l.uniform1f(M.uWidth,o.width),l.uniform1f(M.uGlow,o.glow),l.uniform1f(M.uBrightness,o.brightness),l.uniform1f(M.uHighlight,o.highlight),l.uniform1f(M.uHighlightWidth,o.highlightWidth),l.uniform1f(M.uWarp,o.warp*(.25+.75*z)),l.uniform1f(M.uScale,o.scale),l.uniform1f(M.uRotation,o.rotation),l.uniform3f(M.uColor1,o.color1[0],o.color1[1],o.color1[2]),l.uniform3f(M.uColor2,o.color2[0],o.color2[1],o.color2[2]),l.uniform3f(M.uColor3,o.color3[0],o.color3[1],o.color3[2]),l.uniform1f(M.uCycle,k),l.uniform1f(M.uEdge,o.edge),l.uniform4f(M.uMouse,E.x,E.y,E.presence*o.influence*.16,.2),l.uniform4fv(M.uRipples,F),l.uniform1f(M.uReveal,z),l.uniform1f(M.uLight,o.light?1:0),l.uniform1f(M.uOpacity,o.opacity),l.drawArrays(l.TRIANGLES,0,3);let H=Math.abs(U-E.presence)>.002;(o.speed>0&&!x||V<1||H||L.length>0||N)&&Q&&ne&&(O=requestAnimationFrame(we))},te=()=>{O||Z||!Q||!ne||(X=performance.now(),O=requestAnimationFrame(we))},Ue=()=>{ee=!0,te()},be=_=>{let y=t.getBoundingClientRect();return{x:_.clientX-y.left,y:_.clientY-y.top,inside:_.clientX>=y.left&&_.clientX<=y.right&&_.clientY>=y.top&&_.clientY<=y.bottom}},Ee=_=>{if(_.pointerType!=="mouse")return;let y=be(_);T.x=y.x,T.y=y.y,T.inside=y.inside,te()},Se=_=>{let y=be(_);if(!y.inside||!o.clickRipple||x)return;let[N,U]=ye(y.x,y.y);L.push({x:N,y:U,age:0}),L.length>4&&L.shift(),te()},Re=()=>{T.inside=!1,te()};window.addEventListener("pointermove",Ee,{passive:!0}),window.addEventListener("pointerdown",Se,{passive:!0}),document.documentElement.addEventListener("pointerleave",Re);let Me=_=>{_.preventDefault(),Z=!0,cancelAnimationFrame(O),O=0},Le=()=>{s(),h(f+1)};r.addEventListener("webglcontextlost",Me),r.addEventListener("webglcontextrestored",Le);let Te=new ResizeObserver(Ue);Te.observe(t);let _e=new IntersectionObserver(_=>{Q=_.some(y=>y.isIntersecting),te()});_e.observe(t);let Ce=()=>{ne=document.visibilityState!=="hidden",te()};document.addEventListener("visibilitychange",Ce),s=()=>{cancelAnimationFrame(O),Te.disconnect(),_e.disconnect(),window.removeEventListener("pointermove",Ee),window.removeEventListener("pointerdown",Se),document.documentElement.removeEventListener("pointerleave",Re),document.removeEventListener("visibilitychange",Ce),r.removeEventListener("webglcontextlost",Me),r.removeEventListener("webglcontextrestored",Le),l.isContextLost()||(l.deleteVertexArray(S),l.deleteProgram(C.program))}};return h(0),()=>{s(),r.remove()}}var xe=document.querySelector("footer.ufoot"),ho=!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData&&!(typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=2);if(xe&&ho&&!xe.querySelector(".ufoot-waves")){let t=()=>{if(!xe.isConnected||xe.querySelector(".ufoot-waves"))return;let o=document.createElement("div");o.className="ufoot-waves",o.setAttribute("aria-hidden","true"),xe.prepend(o);let r=document.body.matches(".user-photo-theme, .app-page"),s={speed:.22,lineCount:36,lineWidth:1.1,glow:.5,brightness:1.1,highlight:1,highlightWidth:1.7,warpIntensity:1.1,warpScale:1.3,rotation:-14,edgeFade:.25,mouseInfluence:1.8,clickRipple:!1};mo(o,r?{...s,color1:"#e0525a",color2:"#b91c1c",color3:"#f08a8f",opacity:.75}:{...s,color1:"#93000b",color2:"#b91c1c",color3:"#4a0a10",lightMode:!0,opacity:.55})},a=()=>"requestIdleCallback"in window?requestIdleCallback(t,{timeout:2500}):setTimeout(t,600);document.readyState==="complete"?a():window.addEventListener("load",a,{once:!0})}(()=>{if(document.querySelector(".admin-ai-chat, .ai-chat-facade"))return;let t="ai-chat-facade-style";if(!document.getElementById(t)){let x=document.createElement("style");x.id=t,x.textContent=`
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
`,document.head.append(x)}let a,o,r=null,s=!1,h=()=>document.querySelector('link[href^="/admin-ai-chat.css"]')?Promise.resolve():new Promise(x=>{let S=document.createElement("link");S.rel="stylesheet",S.href="/admin-ai-chat.css",S.onload=x,S.onerror=x,document.head.append(S)}),f=async(x=null)=>{if(!s)return r||(o?.classList.add("is-loading"),r=(async()=>{await Promise.all([h(),import("/admin-ai-chat.js")]),s=!0,a?.remove(),document.getElementById(t)?.remove(),document.removeEventListener("admin-ai:open",l),x?document.dispatchEvent(new CustomEvent("admin-ai:open",{detail:x})):document.getElementById("admin-ai-chat-toggle")?.click()})().catch(()=>{o?.classList.remove("is-loading"),r=null}),r)},l=x=>{s||f(x.detail||{})},C=()=>{if(s||document.querySelector(".admin-ai-chat, .ai-chat-facade"))return;a=document.createElement("section"),a.className="ai-chat-facade",a.setAttribute("aria-label","Chatbot h\u1ED7 tr\u1EE3 tra c\u1EE9u th\u1EE7 t\u1EE5c"),o=document.createElement("button"),o.type="button",o.className="ai-chat-facade__btn",o.id="ai-chat-facade-toggle",o.setAttribute("aria-expanded","false"),o.setAttribute("aria-label","M\u1EDF chatbot h\u1ED7 tr\u1EE3 tra c\u1EE9u th\u1EE7 t\u1EE5c"),o.title="Chatbot h\u1ED7 tr\u1EE3",o.innerHTML=`<svg viewBox="0 0 64 64" focusable="false" aria-hidden="true">
      <path d="M32 8v7M29 8h6" />
      <rect x="12" y="17" width="40" height="34" rx="12" />
      <path d="M12 31H7v9h5m40-9h5v9h-5M22 52v5m20-5v5" />
      <circle cx="24" cy="32" r="2.5" /><circle cx="40" cy="32" r="2.5" />
      <path d="M25 41c4 4 10 4 14 0" />
    </svg>`;let x=!1,S=()=>{x||s||!o||window.matchMedia("(prefers-reduced-motion: reduce)").matches||navigator.connection?.saveData||(x=!0,import("/vendor/dotlottie/dotlottie-wc.js").then(({setWasmUrl:g})=>(g("/vendor/dotlottie/dotlottie-player.wasm"),customElements.whenDefined("dotlottie-wc"))).then(()=>{if(s||!o)return;let g=document.createElement("dotlottie-wc");g.setAttribute("src","/ai-robot.lottie"),g.setAttribute("loop",""),g.setAttribute("speed","0.48"),g.setAttribute("autoplay",""),g.setAttribute("aria-hidden","true"),o.append(g);let T=(E=0)=>{let L=g.dotLottie;if(!L){E<40&&!s&&window.setTimeout(()=>T(E+1),100);return}let F=()=>o?.classList.add("is-player-ready");L.isLoaded?F():L.addEventListener("load",F,{once:!0})};T()}).catch(()=>{}))};o.addEventListener("pointerenter",S,{once:!0}),o.addEventListener("focus",S,{once:!0}),o.addEventListener("click",()=>{f(null)}),a.append(o),document.body.append(a)};document.addEventListener("admin-ai:open",l),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",C,{once:!0}):C()})();(()=>{let t=document.querySelector(".hero-carousel");if(t){let r=Array.from(t.querySelectorAll("[data-carousel-slide]")),s=Array.from(document.querySelectorAll("[data-carousel-to]")),h=window.matchMedia("(prefers-reduced-motion: reduce)"),f=0,l,C=g=>{g?.dataset?.src&&!g.getAttribute("src")&&(g.src=g.dataset.src,delete g.dataset.src)},x=g=>{f=(g+r.length)%r.length,C(r[f]),r.forEach((T,E)=>{let L=E===f;T.classList.toggle("is-active",L),T.setAttribute("aria-hidden",String(!L)),s[E]?.setAttribute("aria-pressed",String(L))})},S=()=>{window.clearInterval(l),!h.matches&&!document.hidden&&(l=window.setInterval(()=>x(f+1),6e3))};document.querySelector("[data-carousel-prev]")?.addEventListener("click",()=>{x(f-1),S()}),document.querySelector("[data-carousel-next]")?.addEventListener("click",()=>{x(f+1),S()}),s.forEach((g,T)=>g.addEventListener("click",()=>{x(T),S()})),x(f),S(),document.addEventListener("visibilitychange",S),h.addEventListener("change",S)}let a=document.querySelectorAll("[data-reveal]");if(window.matchMedia("(prefers-reduced-motion: reduce)").matches||!("IntersectionObserver"in window)){a.forEach(r=>r.classList.add("is-visible"));return}document.documentElement.classList.add("dashboard-motion-ready");let o=new IntersectionObserver(r=>{r.forEach(s=>{s.isIntersecting&&(s.target.classList.add("is-visible"),o.unobserve(s.target))})},{threshold:.12,rootMargin:"0px 0px -24px 0px"});a.forEach(r=>o.observe(r))})();
