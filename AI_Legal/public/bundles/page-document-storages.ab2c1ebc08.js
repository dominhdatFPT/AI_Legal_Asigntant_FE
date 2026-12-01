import{clearSession as lo,confirmLogout as uo,displayName as fo,fetchCurrentUser as po,roleLabel as ho}from"/auth-api.js";var Ft=()=>{let e=document.querySelector(".unav-links"),n=e?.querySelector(".is-active");!n||e.scrollWidth<=e.clientWidth||(e.scrollLeft=n.getBoundingClientRect().left-e.getBoundingClientRect().left+e.scrollLeft-(e.clientWidth-n.offsetWidth)/2)};Ft();window.addEventListener("load",Ft,{once:!0});var Nt=e=>document.querySelector(`link[href="${e}"]`)?Promise.resolve():new Promise(n=>{let o=document.createElement("link");o.rel="stylesheet",o.href=e,o.onload=n,o.onerror=n,document.head.append(o)}),mo=()=>{try{return JSON.parse(sessionStorage.getItem("ai_legal_user")||"null")}catch{return null}},Dt="ai_legal_breadcrumbs",Ot=e=>{try{let n=JSON.parse(sessionStorage.getItem(Dt)||"[]");sessionStorage.setItem(Dt,JSON.stringify([...n,e.slice(0,60)].slice(-20)))}catch{}};Ot(`open ${location.pathname}`);var Ve=null,$e=!1,Ut=()=>(Ve||(Ve=Promise.all([Nt("/report-ui.css"),import("/report-ui.js")]).then(([,e])=>($e=!0,e)).catch(e=>{throw Ve=null,e})),Ve),Ie=e=>{["citizen","lawyer"].includes(e?.role)?(document.documentElement.dataset.canReport="true",document.documentElement.dataset.reportRole=e.role,document.dispatchEvent(new Event("ai-legal:report-ready"))):e===null&&(delete document.documentElement.dataset.canReport,delete document.documentElement.dataset.reportRole)},Fe=mo();Fe&&Ie(Fe);window.addEventListener("ai-legal:user-ready",e=>{Ie(e.detail),at()});window.addEventListener("ai-legal:session-ended",()=>Ie(null));document.addEventListener("click",e=>{if(!$e){let c=e.target.closest?.('button, a, [role="button"]'),l=(c?.getAttribute("aria-label")||c?.textContent||"").replace(/\s+/g," ").trim();l&&Ot(`click ${l}`)}let n=e.target.closest?.("[data-report]");if(!n||$e||document.documentElement.dataset.canReport!=="true")return;e.preventDefault();let o=n.dataset,r=c=>c?c.split(",").map(l=>l.trim()).filter(Boolean):void 0,s={target_type:o.reportTargetType,target_id:o.reportTargetId};Ut().then(c=>o.report==="ticket"?c.openTicket({...s,category:o.reportCategory,reasons:r(o.reportReasons),heading:o.reportHeading}):c.openQuickError({...s,feature_code:o.reportFeature,action:o.reportAction,reason:o.reportReason})).catch(()=>{})},!0);window.addEventListener("ai-legal:api-error",e=>{if($e||document.documentElement.dataset.canReport!=="true")return;let n=e.detail;Ut().then(()=>{window.dispatchEvent(new CustomEvent("ai-legal:api-error",{detail:n}))}).catch(()=>{})});var re=document.querySelector("[data-notification-bell]"),rt=!1,De=null,He=({openAfter:e=!1}={})=>!re||rt?De||Promise.resolve():(e&&(re.dataset.openOnMount="true"),De||(De=Promise.all([Nt("/notification-bell.css"),import("/notification-bell.js")]).then(()=>{rt=!0}).catch(()=>{De=null})),De),go=()=>{if(!re||re.dataset.mounted||re.dataset.placeholder)return;re.dataset.placeholder="true";let e=document.createElement("button");e.type="button",e.className="nbell-button",e.setAttribute("aria-haspopup","true"),e.setAttribute("aria-expanded","false"),e.setAttribute("aria-label","Th\xF4ng b\xE1o"),e.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.5L4.5 15v1.5h15V15L18 12.5V9a6 6 0 0 0-6-6Zm-2 15.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';let n=document.createElement("span");n.className="nbell-badge",n.setAttribute("aria-hidden","true"),n.hidden=!0,e.append(n),e.addEventListener("pointerenter",()=>{He({openAfter:!1})},{once:!0}),e.addEventListener("click",()=>{He({openAfter:!0})},{once:!0}),re.append(e),re.hidden=!1},It=!1,at=()=>{if(!re||rt||(go(),It))return;It=!0;let e=()=>{typeof window.requestIdleCallback=="function"?window.requestIdleCallback(()=>{He()},{timeout:2500}):window.setTimeout(()=>{He()},1200)};document.readyState==="complete"?e():window.addEventListener("load",e,{once:!0})};Fe&&re&&at();var pe=document.querySelector("header.unav[data-public]");if(pe){let e=()=>{let s=pe.querySelector(".unav-brand");s&&(s.href="/dashboard");let c=pe.querySelector("[data-account-link]");c&&(c.href="/dashboard",c.title="V\u1EC1 trang qu\u1EA3n tr\u1ECB");let l=pe.querySelector(".unav-links");if(!l||l.dataset.roleNav==="admin")return;l.dataset.roleNav="admin";let u=new URLSearchParams(location.search).get("from"),v=u==="businessforms"||u==="business-form-templates"?"ho-so-ho-kinh-doanh":"ho-so-dat-dai";l.innerHTML=[["tong-quan","/dashboard","T\u1ED5ng quan"],["ho-so-dat-dai","/land-form-templates","H\u1ED3 s\u01A1 \u0111\u1EA5t \u0111ai"],["ho-so-ho-kinh-doanh","/business-form-templates","H\u1ED3 s\u01A1 h\u1ED9 kinh doanh"],["quan-ly-nguoi-dung","/user-management","Qu\u1EA3n l\xFD ng\u01B0\u1EDDi d\xF9ng"],["quan-ly-van-ban-luat","/admin-legal-documents","Qu\u1EA3n l\xFD v\u0103n b\u1EA3n lu\u1EADt"]].map(([L,D,_])=>`<a class="unav-link${L===v?" is-active":""}"${L===v?' aria-current="page"':""} data-path="${L}" href="${D}">${_}</a>`).join("")},n=new URLSearchParams(location.search).get("from");(n==="land-form-templates"||n==="landforms"||n==="land-forms"||n==="businessforms"||n==="business-form-templates")&&e();let o=s=>{s?.role==="admin"&&e();let c={name:fo(s),role:ho(s.role)};pe.querySelectorAll("[data-user-field]").forEach(l=>{l.textContent=c[l.dataset.userField]??""})};Fe&&o(Fe);let r=await po().catch(()=>null);r?(o(r),Ie(r),at(),pe.querySelector("[data-logout]").addEventListener("click",()=>uo(r))):(lo(),Ie(null),re&&(re.hidden=!0),pe.querySelector("[data-account-link]").hidden=!0,pe.querySelector("[data-logout]").hidden=!0,pe.querySelector(".unav-login").hidden=!1)}var Ne=matchMedia("(prefers-reduced-motion: reduce)"),qt="pn-prev-active",ze={get:e=>{try{return sessionStorage.getItem(e)}catch{return null}},set:(e,n)=>{try{sessionStorage.setItem(e,n)}catch{}}};function vo(e){let n=document.createElement("span");n.className="pill-nav__dot",n.setAttribute("aria-hidden","true");let o=[],r=0,s=0,c=0,l=0,u=0,v=()=>{o=[...e.querySelectorAll("a.unav-link")],o.forEach(f=>{if(f.querySelector(".pill-nav__face"))return;let q=f.textContent.trim();f.textContent="",f.insertAdjacentHTML("beforeend",'<span class="pill-nav__fill" aria-hidden="true"></span><span class="pill-nav__face"></span><span class="pill-nav__face-alt" aria-hidden="true"></span>'),f.querySelector(".pill-nav__face").textContent=q,f.querySelector(".pill-nav__face-alt").textContent=q,f.addEventListener("pointerenter",A=>{A.pointerType!=="touch"&&f.toggleAttribute("data-hover",!0)}),f.addEventListener("pointerleave",()=>f.removeAttribute("data-hover")),f.addEventListener("focus",()=>{f.matches(":focus-visible")&&f.toggleAttribute("data-hover",!0)}),f.addEventListener("blur",()=>f.removeAttribute("data-hover"))}),n.isConnected||e.append(n),L()},L=()=>o.forEach(f=>f.style.setProperty("--pn-fill",`${Math.ceil(2*Math.hypot(f.offsetWidth/2,f.offsetHeight))+2}px`)),D=f=>f.offsetLeft+f.offsetWidth/2,_=()=>o.find(f=>f.getAttribute("aria-current")==="page"||f.classList.contains("is-active")),g=()=>{let f=Math.min(Math.abs(s)/700,2.2);n.style.transform=`translate3d(${r.toFixed(2)}px,0,0) scaleX(${(1+f).toFixed(3)})`,n.style.opacity=c.toFixed(3)},y=f=>{l=0;let q=u?Math.min(.05,(f-u)/1e3):1/60;u=f;let A=_(),T=!1;if(A){let P=D(A),G=360,J=1-.5*.3,ce=Math.ceil(q*240),Q=q/ce;for(let he=0;he<ce;he++)s+=(-G*(r-P)-2*J*Math.sqrt(G)*s)*Q,r+=s*Q;c+=(1-c)*(1-Math.exp(-q/.1)),T=Math.abs(r-P)>.05||Math.abs(s)>.5||c<.999,T||(r=P,s=0,c=1)}g(),T&&(l=requestAnimationFrame(y))},R=()=>{l||(u=0,l=requestAnimationFrame(y))};v();let S=_();if(S){let f=o.find(q=>q.dataset.path===ze.get(qt));r=D(f&&!Ne.matches?f:S),c=f||Ne.matches?1:0,ze.set(qt,S.dataset.path||""),Ne.matches?(r=D(S),c=1,g()):R()}return new ResizeObserver(()=>{L();let f=_();f&&!l&&(r=D(f),g())}).observe(e),document.fonts?.ready.then(()=>{L();let f=_();f&&!l&&(r=D(f),g())}),new MutationObserver(()=>{(o.some(f=>!f.isConnected)||e.querySelector("a.unav-link:not(:has(.pill-nav__face))"))&&(v(),R())}).observe(e,{childList:!0}),e}var xo=e=>{Ne.matches||ze.get("pn-intro")||(ze.set("pn-intro","1"),document.querySelector(".unav-brand img")?.animate([{opacity:0,transform:"scale(.6)"},{opacity:1,transform:"scale(1)"}],{duration:700,easing:"cubic-bezier(.34,1.56,.64,1)",fill:"backwards"}),e.querySelectorAll("a.unav-link").forEach((n,o)=>n.animate([{opacity:0,transform:"translateX(-10px)"},{opacity:1,transform:"none"}],{duration:560,delay:200+o*50,easing:"cubic-bezier(.22,1,.36,1)",fill:"backwards"})))},it=document.querySelector(".unav-brand img");it?.closest("a")?.addEventListener("pointerenter",e=>{e.pointerType==="touch"||Ne.matches||it.getAnimations().length||it.animate([{transform:"rotate(0)"},{transform:"rotate(360deg)"}],{duration:900,easing:"cubic-bezier(.65,0,.25,1)"})});var st=document.querySelector(".unav-links");st&&(vo(st),xo(st));var bo={focus:0,part:1,none:2},yo={dots:0,dashes:.45,lines:1},wo={depth:0,along:1,across:2},Eo=[0,.75,.35],Gt=[[0,0,0,0],[1.9,-4.6,-.08,2.4],[-1.05,2,.12,4.1]],So=[1,.5,.55],Lo=Math.PI/180,_o=1/(2*Math.tan(.56/2)),be=`#version 300 es
precision highp float;
`,Mo=`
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
`,To=`${be}
${Mo}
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
  float focalPx = uViewport.y * ${_o.toFixed(5)} / max(depth, 0.1);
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
}`,Co=`${be}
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
}`,Bt=`${be}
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
}`,We=`${be}
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`,Ro=`${be}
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
}`,Ao=`${be}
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
}`,ko=`${be}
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
}`,Po=`${be}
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
}`,Do=["uTime","uTwist","uRoll","uWaves","uWidth","uRibbon","uOrient","uScale","uPlace","uVolume"],Io=[...Do,"uViewProj","uEye","uViewport","uDpr","uFibers","uDots","uFlow","uSize","uFocus","uDof","uMaxCoc","uFocal","uIntro","uPulse","uHover","uPart","uDotLength","uSparkle","uDepthSpread","uGain","uTips","uTint","uGradient","uFold","uGlowColor","uLineColor","uSecondaryColor"],Fo=["uViewProj","uViewport","uDpr","uTime","uSize","uFocus","uDof","uMaxCoc","uFocal","uIntro","uSparkle","uScale","uGradient","uGain","uGlowColor","uLineColor","uSecondaryColor"],ct=["uSource","uTexel"],No=["uScene","uBloom","uGlow","uBrightness","uLightMode","uGrain","uVignette","uFrame","uView","uDpr"],W=(e,n,o)=>Math.min(o,Math.max(n,e)),Vt=(e,n,o)=>{let r=e.createShader(n);return r?(e.shaderSource(r,o),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(e.deleteShader(r),null)):null},ke=(e,n,o,r)=>{let s=Vt(e,e.VERTEX_SHADER,n),c=Vt(e,e.FRAGMENT_SHADER,o),l=e.createProgram();if(!s||!c||!l)return null;if(e.attachShader(l,s),e.attachShader(l,c),e.linkProgram(l),e.deleteShader(s),e.deleteShader(c),!e.getProgramParameter(l,e.LINK_STATUS))return e.deleteProgram(l),null;let u={};for(let v of r)u[v]=e.getUniformLocation(l,v);return{program:l,uniforms:u}},Oo=(e,n,o,r)=>{let s=1/Math.tan(e/2),c=1/(o-r);return[s/n,0,0,0,0,s,0,0,0,0,(r+o)*c,-1,0,0,2*r*o*c,0]},Uo=(e,n)=>{let o=new Array(16);for(let r=0;r<4;r+=1)for(let s=0;s<4;s+=1)o[r*4+s]=e[s]*n[r*4]+e[4+s]*n[r*4+1]+e[8+s]*n[r*4+2]+e[12+s]*n[r*4+3];return o},qo=(e,n,o)=>{let r=Math.cos(e),s=Math.sin(e),c=Math.cos(n),l=Math.sin(n),u=Math.cos(o),v=Math.sin(o),L=[r,0,-s,0,1,0,s,0,r],D=[1,0,0,0,c,l,0,-l,c],_=[u,v,0,-v,u,0,0,0,1],g=(y,R)=>{let S=new Array(9);for(let f=0;f<3;f+=1)for(let q=0;q<3;q+=1)S[f*3+q]=y[q]*R[f*3]+y[3+q]*R[f*3+1]+y[6+q]*R[f*3+2];return S};return g(_,g(D,L))},Go=(e,n)=>[e[0]*n[0]+e[3]*n[1]+e[6]*n[2],e[1]*n[0]+e[4]*n[1]+e[7]*n[2],e[2]*n[0]+e[5]*n[1]+e[8]*n[2]];function Bo(e,n={}){let{glowColor:o="#8b5cf6",lineColor:r,secondaryColor:s,gradient:c="depth",speed:l=.5,scale:u=1,rotation:v=18,rollSpeed:L=.15,layers:D=3,waves:_=1,twist:g=1.2,threads:y=72,volume:R=.7,spread:S=1,density:f=1,thickness:q=1,flow:A=.4,fiberStyle:T="dots",tips:P=0,foldGlow:G=1,perspective:J=.65,depthOfField:ce=.85,focusDepth:Q=0,particles:he=.5,sparkle:Te=.5,glow:ae=.8,brightness:se=1,vignette:me=.3,grain:ge=.06,mouseInteraction:ve=!0,hoverEffect:ee="focus",mouseStrength:we=1,pulseOnClick:Ee=!0,intro:Se=!0,lightMode:m=!1,paused:C=!1,dpr:O}=n,h={current:{glowColor:String(o),lineColor:r?String(r):"",secondaryColor:s?String(s):"",gradient:wo[c]??0,speed:Math.max(0,l),scale:W(u,.3,3),rotation:v*Lo,rollSpeed:L,layers:W(Math.round(D),1,3),waves:Math.max(0,_),twist:Math.max(0,g),threads:W(Math.round(y),6,180),volume:W(R,0,2),spread:W(S,.2,3),density:W(f,.2,3),thickness:W(q,.2,4),flow:A,dotLength:yo[T]??0,tips:W(P,0,1),foldGlow:W(G,0,3),perspective:W(J,0,1),depthOfField:W(ce,0,2),focusDepth:W(Q,-1,1),particles:W(he,0,2),sparkle:W(Te,0,2),glow:Math.max(0,ae),brightness:Math.max(0,se),vignette:W(me,0,1),grain:Math.max(0,ge),mouseInteraction:ve,hover:bo[ee]??0,mouseStrength:Math.max(0,we),pulseOnClick:Ee,intro:Se,lightMode:m,paused:C,dpr:O}},U={current:null},V={current:document.createElement("div")},j={current:document.createElement("canvas")};V.current.className="ghost-fibers-container",j.current.className="ghost-fibers-canvas",j.current.setAttribute("aria-hidden","true"),V.current.append(j.current),e.append(V.current);let I=(()=>{let te=V.current,M=j.current,t=M?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!te||!M||!t)return()=>{};let le=!!t.getExtension("EXT_color_buffer_float"),Le=ke(t,To,Bt,Io),qe=ke(t,Co,Bt,Fo),Ke=ke(t,We,Ro,ct),Ye=ke(t,We,Ao,ct),Je=ke(t,We,ko,ct),Ge=ke(t,We,Po,No);if(!Le||!qe||!Ke||!Ye||!Je||!Ge)return()=>{};let ro=le?t.RGBA16F:t.RGBA8,wt=()=>({texture:null,framebuffer:t.createFramebuffer(),width:0,height:0}),Et=(a,d,p)=>{if(a.texture&&a.width===d&&a.height===p)return;a.texture&&t.deleteTexture(a.texture);let b=t.createTexture();t.bindTexture(t.TEXTURE_2D,b),t.texStorage2D(t.TEXTURE_2D,1,ro,d,p),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.bindFramebuffer(t.FRAMEBUFFER,a.framebuffer),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,b,0),a.texture=b,a.width=d,a.height=p},xe=wt(),oe=Array.from({length:5},wt),Qe=t.createVertexArray(),Ze=document.createElement("canvas");Ze.width=1,Ze.height=1;let Ce=Ze.getContext("2d",{willReadFrequently:!0}),Pe=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,i={time:0,roll:0,flow:0,frame:0,intro:h.current.intro&&!Pe?0:2.6,width:1,height:1,fit:1,colorKey:"",glow:[.55,.36,.96],line:[1,.85,.98],secondary:[.44,.29,.77],pointer:{x:0,y:0,inside:!1},hover:{x:0,y:0,presence:0,placed:!1},look:{x:0,y:0,vx:0,vy:0},focus:7.5+h.current.focusDepth*3,pulse:{s:0,age:9,strength:0,ribbon:0},camera:null},Re=0,Ae=0,Be=!0,et=!0,tt=(a,d)=>{if(!Ce||!a)return d;let p=/^[0-9a-f]{3,8}$/i.test(a)?`#${a}`:a;Ce.clearRect(0,0,1,1),Ce.fillStyle="#000000",Ce.fillStyle=p,Ce.fillRect(0,0,1,1);let[b,B,k]=Ce.getImageData(0,0,1,1).data;return[b/255,B/255,k/255]},ao=a=>{let d=`${a.glowColor}|${a.lineColor}|${a.secondaryColor}|${a.lightMode}`;d!==i.colorKey&&(i.colorKey=d,i.glow=tt(a.glowColor,[.55,.36,.96]),i.secondary=a.secondaryColor?tt(a.secondaryColor,i.glow):i.glow.map(p=>p*.8),a.lineColor?i.line=tt(a.lineColor,i.glow):i.line=a.lightMode?i.glow:i.glow.map(p=>p+(1-p)*.72))},io=(a,d,p,b)=>{let B=Gt[p],k=B[3],F=a*24,$=b*(.52*Math.sin(F*.43+d*.31+k)+.26*Math.sin(F*.79-d*.23+1.3+k*.7))+B[0]+F*B[2],ne=b*.65*Math.sin(F*.33+d*.19+.7+k*1.3)+B[1];return[F,$,ne]},so=a=>{let d=i.width/Math.max(i.height,1),p=[0,0,7.5],b=Oo(.56,d,.1,60),B=[1,0,0,0,0,1,0,0,0,0,1,0,-p[0],-p[1],-p[2],1],k=qo(a.perspective*.85+i.look.x*.22,.12-i.look.y*.14,a.rotation);return{eye:p,viewProj:Uo(b,B),orient:k}},co=(a,d)=>{let p=a.viewProj,b=p[0]*d[0]+p[4]*d[1]+p[8]*d[2]+p[12],B=p[1]*d[0]+p[5]*d[1]+p[9]*d[2]+p[13],k=p[3]*d[0]+p[7]*d[1]+p[11]*d[2]+p[15];return{x:(b/k*.5+.5)*i.width,y:(.5-B/k*.5)*i.height,depth:k}},St=(a,d,p)=>{let b=i.camera;if(!b)return null;let B=null;for(let k=0;k<a.layers;k+=1)for(let F=0;F<=96;F+=1){let $=F/96-.5,ne=io($,i.time,k,a.waves).map(K=>K*a.scale*i.fit),E=Go(b.orient,ne),ue=co(b,E),de=Math.hypot(ue.x-d,ue.y-p);(!B||de<B.gap)&&(B={gap:de,s:$,ribbon:k,depth:ue.depth})}return B},Lt=()=>{let a=h.current,d=Math.max(1,te.clientWidth),p=Math.max(1,te.clientHeight),b=Math.min(a.dpr||window.devicePixelRatio||1,2),B=Math.max(d,p)*b,k=B>2400?b*2400/B:b,F=Math.max(1,Math.round(d*k)),$=Math.max(1,Math.round(p*k));(M.width!==F||M.height!==$)&&(M.width=F,M.height=$),i.width=d,i.height=p,i.fit=W(d/p/1.5,.6,1),nt()},ot=(a,d,p,b)=>{t.bindFramebuffer(t.FRAMEBUFFER,d.framebuffer),t.viewport(0,0,d.width,d.height),t.useProgram(a.program),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,p.texture),t.uniform1i(a.uniforms.uSource,0),t.uniform2f(a.uniforms.uTexel,b[0],b[1]),t.drawArrays(t.TRIANGLES,0,3)},nt=()=>{let a=h.current;ao(a);let d=so(a);i.camera=d;let p=M.height/Math.max(i.height,1),b=a.paused||Pe?1:W(i.intro/2.6,0,1),B=1-(1-b)*(1-b)*(1-b);Et(xe,M.width,M.height),t.bindVertexArray(Qe),t.bindFramebuffer(t.FRAMEBUFFER,xe.framebuffer),t.viewport(0,0,M.width,M.height),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE);let k=Math.round(260*a.density),F=22*W(Math.sqrt(56e3/(a.threads*k*a.layers)),.45,1),$=Math.max(.8*a.thickness,.45)**2/.64,ne=Math.pow(a.threads/72*a.density*$,-.75);t.useProgram(Le.program);let E=Le.uniforms;t.uniform1f(E.uTime,i.time),t.uniform1f(E.uTwist,a.twist),t.uniform1f(E.uRoll,i.roll),t.uniform1f(E.uWaves,a.waves),t.uniform1f(E.uWidth,.62*a.spread),t.uniformMatrix3fv(E.uOrient,!1,d.orient),t.uniform1f(E.uScale,a.scale*i.fit),t.uniformMatrix4fv(E.uViewProj,!1,d.viewProj),t.uniform3f(E.uEye,d.eye[0],d.eye[1],d.eye[2]),t.uniform2f(E.uViewport,M.width,M.height),t.uniform1f(E.uDpr,p),t.uniform1f(E.uFibers,a.threads),t.uniform1f(E.uDots,k),t.uniform1f(E.uFlow,i.flow),t.uniform1f(E.uSize,1.6*a.thickness),t.uniform1f(E.uFocus,i.focus),t.uniform1f(E.uDof,a.depthOfField),t.uniform1f(E.uMaxCoc,F),t.uniform1f(E.uFocal,7.5),t.uniform1f(E.uIntro,B),t.uniform4f(E.uPulse,i.pulse.s,i.pulse.age,i.pulse.strength,i.pulse.ribbon),t.uniform4f(E.uHover,i.hover.x*p,(i.height-i.hover.y)*p,140*p,i.hover.presence*a.mouseStrength),t.uniform1f(E.uPart,a.hover===1?1:0),t.uniform1f(E.uDotLength,a.dotLength),t.uniform1f(E.uSparkle,a.sparkle),t.uniform1f(E.uDepthSpread,.12),t.uniform1f(E.uVolume,a.volume),t.uniform3f(E.uGlowColor,i.glow[0],i.glow[1],i.glow[2]),t.uniform3f(E.uLineColor,i.line[0],i.line[1],i.line[2]),t.uniform3f(E.uSecondaryColor,i.secondary[0],i.secondary[1],i.secondary[2]),t.uniform1f(E.uTips,a.tips),t.uniform1f(E.uGradient,a.gradient),t.uniform1f(E.uFold,a.foldGlow);for(let w=0;w<a.layers;w+=1){let fe=Gt[w];t.uniform1f(E.uRibbon,w),t.uniform4f(E.uPlace,fe[0],fe[1],fe[2],fe[3]),t.uniform1f(E.uGain,So[w]*ne),t.uniform1f(E.uTint,Eo[w]),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,a.threads*k)}let ue=Math.round(420*a.particles);if(ue>0){t.useProgram(qe.program);let w=qe.uniforms;t.uniformMatrix4fv(w.uViewProj,!1,d.viewProj),t.uniform2f(w.uViewport,M.width,M.height),t.uniform1f(w.uDpr,p),t.uniform1f(w.uTime,i.time),t.uniform1f(w.uSize,2.2*a.thickness),t.uniform1f(w.uFocus,i.focus),t.uniform1f(w.uDof,a.depthOfField),t.uniform1f(w.uMaxCoc,22),t.uniform1f(w.uFocal,7.5),t.uniform1f(w.uIntro,B),t.uniform1f(w.uSparkle,a.sparkle),t.uniform1f(w.uScale,a.scale*i.fit),t.uniform1f(w.uGradient,a.gradient),t.uniform1f(w.uGain,1/a.thickness),t.uniform3f(w.uGlowColor,i.glow[0],i.glow[1],i.glow[2]),t.uniform3f(w.uLineColor,i.line[0],i.line[1],i.line[2]),t.uniform3f(w.uSecondaryColor,i.secondary[0],i.secondary[1],i.secondary[2]),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,ue)}t.disable(t.BLEND);let de=a.glow>.001&&!a.lightMode;if(t.bindVertexArray(Qe),de){oe.forEach((w,fe)=>{Et(w,Math.max(1,Math.round(M.width/2**(fe+1))),Math.max(1,Math.round(M.height/2**(fe+1))))}),ot(Ke,oe[0],xe,[.5/xe.width,.5/xe.height]);for(let w=1;w<5;w+=1)ot(Ye,oe[w],oe[w-1],[1/oe[w-1].width,1/oe[w-1].height]);t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE);for(let w=4;w>0;w-=1)ot(Je,oe[w-1],oe[w],[.5/oe[w].width,.5/oe[w].height]);t.disable(t.BLEND)}t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,M.width,M.height),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.useProgram(Ge.program);let K=Ge.uniforms;t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,xe.texture),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,de?oe[0].texture:xe.texture),t.uniform1i(K.uScene,0),t.uniform1i(K.uBloom,1),t.uniform1f(K.uGlow,de?a.glow:0),t.uniform1f(K.uBrightness,a.brightness),t.uniform1f(K.uLightMode,a.lightMode?1:0),t.uniform1f(K.uGrain,a.grain),t.uniform1f(K.uVignette,a.vignette),t.uniform1f(K.uFrame,i.frame%977),t.uniform2f(K.uView,M.width,M.height),t.uniform1f(K.uDpr,p),t.drawArrays(t.TRIANGLES,0,3),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,null),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,null),t.bindVertexArray(null)},_t=a=>{if(Re=0,!et||!Be||document.hidden)return;let d=h.current,p=Ae?(a-Ae)/1e3:1/60,b=Math.min(.05,p);Ae=a;let B=!d.paused&&!Pe;B?(i.frame+=1,i.time+=b*d.speed,i.roll+=b*d.speed*d.rollSpeed,i.flow+=b*d.flow*12,i.intro+=Math.min(p,1)):i.intro<2.6&&(i.intro=2.6),i.pulse.age+=b,i.pulse.strength=Math.max(0,1-i.pulse.age/1.8)**2;let{pointer:k,hover:F,look:$}=i,ne=d.mouseInteraction&&k.inside&&!Pe;ne&&!F.placed&&(F.x=k.x,F.y=k.y,F.placed=!0),F.x+=(k.x-F.x)*(1-Math.exp(-b/.08)),F.y+=(k.y-F.y)*(1-Math.exp(-b/.08));let E=ne?1:0;F.presence+=(E-F.presence)*(1-Math.exp(-b/(E>F.presence?.3:.6))),!ne&&F.presence<.001&&(F.placed=!1);let ue=ne?(k.x/i.width-.5)*.5:0,de=ne?(.5-k.y/i.height)*.5:0;$.vx+=(30*(ue-$.x)-11*$.vx)*b,$.vy+=(30*(de-$.y)-11*$.vy)*b,$.x+=$.vx*b,$.y+=$.vy*b;let K=7.5+d.focusDepth*3,w=K;if(ne&&d.hover===0){let Pt=St(d,F.x,F.y);Pt&&(w=K+(Pt.depth-K)*F.presence*Math.min(1,d.mouseStrength))}i.focus+=(w-i.focus)*(1-Math.exp(-b/.35)),nt();let fe=Math.abs(E-F.presence)>.002||Math.abs(ue-$.x)>2e-4||Math.abs(de-$.y)>2e-4||Math.abs(w-i.focus)>.001||i.pulse.strength>.001;B||fe?Re=requestAnimationFrame(_t):Ae=0},_e=()=>{!Re&&et&&Be&&!document.hidden&&(Re=requestAnimationFrame(_t))},Mt=a=>{let d=te.getBoundingClientRect(),p=a.clientX-d.left,b=a.clientY-d.top;i.pointer.x=p,i.pointer.y=b,i.pointer.inside=p>=0&&b>=0&&p<=d.width&&b<=d.height,_e()},Tt=a=>{let d=h.current;if(!d.mouseInteraction||!d.pulseOnClick||a.button!==0||Pe||a.target instanceof Element&&a.target.closest('a, button, input, textarea, select, label, [role="button"]'))return;let p=te.getBoundingClientRect(),b=a.clientX-p.left,B=a.clientY-p.top;if(b<0||B<0||b>p.width||B>p.height)return;let k=St(d,b,B);k&&(i.pulse={s:k.s,age:0,strength:1,ribbon:k.ribbon}),_e()},Ct=()=>{i.pointer.inside=!1,_e()},Rt=()=>{Ae=0,_e()},At=new ResizeObserver(Lt);At.observe(te);let kt=new IntersectionObserver(a=>{Be=a.some(d=>d.isIntersecting),Be&&(Ae=0,_e())});return kt.observe(te),window.addEventListener("pointermove",Mt,{passive:!0}),window.addEventListener("pointerdown",Tt),document.documentElement.addEventListener("pointerleave",Ct),document.addEventListener("visibilitychange",Rt),Lt(),_e(),U.current=()=>{Re||nt(),_e()},()=>{et=!1,cancelAnimationFrame(Re),U.current=null,At.disconnect(),kt.disconnect(),window.removeEventListener("pointermove",Mt),window.removeEventListener("pointerdown",Tt),document.documentElement.removeEventListener("pointerleave",Ct),document.removeEventListener("visibilitychange",Rt),t.deleteVertexArray(Qe),[xe,...oe].forEach(a=>{a.texture&&t.deleteTexture(a.texture),t.deleteFramebuffer(a.framebuffer)}),[Le,qe,Ke,Ye,Je,Ge].forEach(a=>t.deleteProgram(a.program))}})();return()=>{I(),V.current.remove()}}var Oe=document.querySelector(".unav-top"),Vo=!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData&&!(typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=2);if(Oe&&Vo&&!Oe.querySelector(".unav-fibers")){let e=()=>{if(!Oe.isConnected||Oe.querySelector(".unav-fibers"))return;let o=document.createElement("div");o.className="unav-fibers",o.setAttribute("aria-hidden","true"),Oe.prepend(o);let r=!0;try{r=!sessionStorage.getItem("gf-intro"),sessionStorage.setItem("gf-intro","1")}catch{}Bo(o,{glowColor:"#ff9a8f",secondaryColor:"#e0525a",lineColor:"#fff1ec",gradient:"along",layers:2,threads:44,density:.7,thickness:.9,scale:1,rotation:4,perspective:.55,waves:.8,twist:.9,speed:.28,flow:.25,rollSpeed:.1,depthOfField:.6,particles:.15,sparkle:.35,glow:.55,brightness:1,vignette:.3,grain:.03,hoverEffect:"focus",mouseStrength:.8,pulseOnClick:!1,intro:r})},n=()=>"requestIdleCallback"in window?requestIdleCallback(e,{timeout:2500}):setTimeout(e,600);document.readyState==="complete"?n():window.addEventListener("load",n,{once:!0})}var $o=`#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`,Ho=`#version 300 es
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
}`,ie=(e,n,o)=>Math.min(o,Math.max(n,e)),lt=e=>{let n=String(e||"").trim(),o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(n);if(o){let r=o[1].length===3?o[1].replace(/./g,s=>s+s):o[1];return[0,2,4].map(s=>parseInt(r.slice(s,s+2),16)/255)}return[1,1,1]},$t=(e,n,o)=>{let r=e.createShader(n);return r?(e.shaderSource(r,o),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(console.error(e.getShaderInfoLog(r)),e.deleteShader(r),null)):null},zo=e=>{let n=$t(e,e.VERTEX_SHADER,$o),o=$t(e,e.FRAGMENT_SHADER,Ho),r=n&&o?e.createProgram():null;if(!n||!o||!r)return n&&e.deleteShader(n),o&&e.deleteShader(o),null;if(e.attachShader(r,n),e.attachShader(r,o),e.linkProgram(r),e.deleteShader(n),e.deleteShader(o),!e.getProgramParameter(r,e.LINK_STATUS))return console.error(e.getProgramInfoLog(r)),e.deleteProgram(r),null;let s={},c=e.getProgramParameter(r,e.ACTIVE_UNIFORMS);for(let l=0;l<c;l++){let u=e.getActiveUniform(r,l);u&&(s[u.name.replace(/\[0\]$/,"")]=e.getUniformLocation(r,u.name))}return{program:r,uniforms:s}},Wo={color1:"#ffffff",color2:"#ffffff",color3:"#ffffff",colorCycleSpeed:1,speed:.3,lineCount:72,lineWidth:1.3,glow:.6,brightness:1,highlight:1,highlightWidth:1,warpIntensity:1,warpScale:1,rotation:-33,edgeFade:0,enableMouseInteraction:!0,mouseInfluence:2,clickRipple:!0,intro:!0,lightMode:!1,opacity:1,maxDevicePixelRatio:2},Xo=e=>({color1:lt(e.color1),color2:lt(e.color2),color3:lt(e.color3),cycleSpeed:e.colorCycleSpeed,speed:Math.max(0,e.speed),lines:ie(e.lineCount,2,400),width:ie(e.lineWidth,.25,12),glow:Math.max(0,e.glow),brightness:Math.max(0,e.brightness),highlight:ie(e.highlight,0,1),highlightWidth:ie(e.highlightWidth,.2,5),warp:ie(e.warpIntensity,0,3),scale:ie(e.warpScale,.2,4),rotation:e.rotation*Math.PI/180,edge:ie(e.edgeFade,0,1),mouse:e.enableMouseInteraction,influence:ie(e.mouseInfluence,0,3),clickRipple:e.clickRipple,intro:e.intro,light:e.lightMode,opacity:ie(e.opacity,0,1),maxRatio:ie(e.maxDevicePixelRatio,.5,3)});function jo(e,n={}){let o=Xo({...Wo,...n}),r=document.createElement("canvas");r.className="line-waves__canvas",r.setAttribute("aria-hidden","true"),e.classList.add("line-waves"),e.appendChild(r);let s=()=>{},c=l=>{let u=r.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"low-power"}),v=u?zo(u):null;if(!u||!v){r.remove();return}let L=window.matchMedia("(prefers-reduced-motion: reduce)").matches,D=u.createVertexArray(),_={width:1,height:1,ratio:1},g={x:0,y:0,inside:!1},y={x:0,y:0,presence:0,ready:!1},R=[],S=new Float32Array(16),f=Math.random()*60,q=0,A=o.intro&&!L&&l===0?0:1,T=0,P=0,G=!1,J=document.visibilityState!=="hidden",ce=!1,Q=!0,he=()=>{let x=e.getBoundingClientRect(),h=Math.max(1,x.width),U=Math.max(1,x.height),V=Math.min(window.devicePixelRatio||1,o.maxRatio,Math.sqrt(24e5/(h*U))),j=Math.max(1,Math.round(h*V)),I=Math.max(1,Math.round(U*V));(r.width!==j||r.height!==I)&&(r.width=j,r.height=I),_.width=h,_.height=U,_.ratio=j/h},Te=(x,h)=>[(x-_.width/2)/_.height,(_.height/2-h)/_.height],ae=x=>{if(T=0,Q&&(Q=!1,he()),ce)return;let h=ie((x-P)/1e3||0,0,.05);P=Math.max(P,x),L||(f+=h*o.speed*2.5,q+=h*o.speed*o.cycleSpeed*.05),A<1&&(A=Math.min(1,A+h/1.8));let U=o.mouse&&g.inside&&!L;if(U){let[t,le]=Te(g.x,g.y);y.ready||(y.x=t,y.y=le,y.ready=!0);let Le=1-Math.exp(-h*10);y.x+=(t-y.x)*Le,y.y+=(le-y.y)*Le}let V=U?1:0;y.presence+=(V-y.presence)*(1-Math.exp(-h*5)),y.presence<.002&&!U&&(y.ready=!1);for(let t=R.length-1;t>=0;t--)R[t].age+=h,R[t].age>2.6&&R.splice(t,1);S.fill(0),R.forEach((t,le)=>{S[le*4]=t.x,S[le*4+1]=t.y,S[le*4+2]=t.age,S[le*4+3]=1});let j=1-Math.pow(1-A,3);u.viewport(0,0,r.width,r.height),u.useProgram(v.program),u.bindVertexArray(D);let I=v.uniforms;u.uniform2f(I.uResolution,r.width,r.height),u.uniform1f(I.uPixel,_.ratio),u.uniform1f(I.uTime,f),u.uniform1f(I.uLines,o.lines),u.uniform1f(I.uWidth,o.width),u.uniform1f(I.uGlow,o.glow),u.uniform1f(I.uBrightness,o.brightness),u.uniform1f(I.uHighlight,o.highlight),u.uniform1f(I.uHighlightWidth,o.highlightWidth),u.uniform1f(I.uWarp,o.warp*(.25+.75*j)),u.uniform1f(I.uScale,o.scale),u.uniform1f(I.uRotation,o.rotation),u.uniform3f(I.uColor1,o.color1[0],o.color1[1],o.color1[2]),u.uniform3f(I.uColor2,o.color2[0],o.color2[1],o.color2[2]),u.uniform3f(I.uColor3,o.color3[0],o.color3[1],o.color3[2]),u.uniform1f(I.uCycle,q),u.uniform1f(I.uEdge,o.edge),u.uniform4f(I.uMouse,y.x,y.y,y.presence*o.influence*.16,.2),u.uniform4fv(I.uRipples,S),u.uniform1f(I.uReveal,j),u.uniform1f(I.uLight,o.light?1:0),u.uniform1f(I.uOpacity,o.opacity),u.drawArrays(u.TRIANGLES,0,3);let te=Math.abs(V-y.presence)>.002;(o.speed>0&&!L||A<1||te||R.length>0||U)&&G&&J&&(T=requestAnimationFrame(ae))},se=()=>{T||ce||!G||!J||(P=performance.now(),T=requestAnimationFrame(ae))},me=()=>{Q=!0,se()},ge=x=>{let h=e.getBoundingClientRect();return{x:x.clientX-h.left,y:x.clientY-h.top,inside:x.clientX>=h.left&&x.clientX<=h.right&&x.clientY>=h.top&&x.clientY<=h.bottom}},ve=x=>{if(x.pointerType!=="mouse")return;let h=ge(x);g.x=h.x,g.y=h.y,g.inside=h.inside,se()},ee=x=>{let h=ge(x);if(!h.inside||!o.clickRipple||L)return;let[U,V]=Te(h.x,h.y);R.push({x:U,y:V,age:0}),R.length>4&&R.shift(),se()},we=()=>{g.inside=!1,se()};window.addEventListener("pointermove",ve,{passive:!0}),window.addEventListener("pointerdown",ee,{passive:!0}),document.documentElement.addEventListener("pointerleave",we);let Ee=x=>{x.preventDefault(),ce=!0,cancelAnimationFrame(T),T=0},Se=()=>{s(),c(l+1)};r.addEventListener("webglcontextlost",Ee),r.addEventListener("webglcontextrestored",Se);let m=new ResizeObserver(me);m.observe(e);let C=new IntersectionObserver(x=>{G=x.some(h=>h.isIntersecting),se()});C.observe(e);let O=()=>{J=document.visibilityState!=="hidden",se()};document.addEventListener("visibilitychange",O),s=()=>{cancelAnimationFrame(T),m.disconnect(),C.disconnect(),window.removeEventListener("pointermove",ve),window.removeEventListener("pointerdown",ee),document.documentElement.removeEventListener("pointerleave",we),document.removeEventListener("visibilitychange",O),r.removeEventListener("webglcontextlost",Ee),r.removeEventListener("webglcontextrestored",Se),u.isContextLost()||(u.deleteVertexArray(D),u.deleteProgram(v.program))}};return c(0),()=>{s(),r.remove()}}var Ue=document.querySelector("footer.ufoot"),Ko=!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData&&!(typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=2);if(Ue&&Ko&&!Ue.querySelector(".ufoot-waves")){let e=()=>{if(!Ue.isConnected||Ue.querySelector(".ufoot-waves"))return;let o=document.createElement("div");o.className="ufoot-waves",o.setAttribute("aria-hidden","true"),Ue.prepend(o);let r=document.body.matches(".user-photo-theme, .app-page"),s={speed:.22,lineCount:36,lineWidth:1.1,glow:.5,brightness:1.1,highlight:1,highlightWidth:1.7,warpIntensity:1.1,warpScale:1.3,rotation:-14,edgeFade:.25,mouseInfluence:1.8,clickRipple:!1};jo(o,r?{...s,color1:"#e0525a",color2:"#b91c1c",color3:"#f08a8f",opacity:.75}:{...s,color1:"#93000b",color2:"#b91c1c",color3:"#4a0a10",lightMode:!0,opacity:.55})},n=()=>"requestIdleCallback"in window?requestIdleCallback(e,{timeout:2500}):setTimeout(e,600);document.readyState==="complete"?n():window.addEventListener("load",n,{once:!0})}(()=>{if(document.querySelector(".admin-ai-chat, .ai-chat-facade"))return;let e="ai-chat-facade-style";if(!document.getElementById(e)){let L=document.createElement("style");L.id=e,L.textContent=`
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
`,document.head.append(L)}let n,o,r=null,s=!1,c=()=>document.querySelector('link[href^="/admin-ai-chat.css"]')?Promise.resolve():new Promise(L=>{let D=document.createElement("link");D.rel="stylesheet",D.href="/admin-ai-chat.css",D.onload=L,D.onerror=L,document.head.append(D)}),l=async(L=null)=>{if(!s)return r||(o?.classList.add("is-loading"),r=(async()=>{await Promise.all([c(),import("/admin-ai-chat.js")]),s=!0,n?.remove(),document.getElementById(e)?.remove(),document.removeEventListener("admin-ai:open",u),L?document.dispatchEvent(new CustomEvent("admin-ai:open",{detail:L})):document.getElementById("admin-ai-chat-toggle")?.click()})().catch(()=>{o?.classList.remove("is-loading"),r=null}),r)},u=L=>{s||l(L.detail||{})},v=()=>{if(s||document.querySelector(".admin-ai-chat, .ai-chat-facade"))return;n=document.createElement("section"),n.className="ai-chat-facade",n.setAttribute("aria-label","Chatbot h\u1ED7 tr\u1EE3 tra c\u1EE9u th\u1EE7 t\u1EE5c"),o=document.createElement("button"),o.type="button",o.className="ai-chat-facade__btn",o.id="ai-chat-facade-toggle",o.setAttribute("aria-expanded","false"),o.setAttribute("aria-label","M\u1EDF chatbot h\u1ED7 tr\u1EE3 tra c\u1EE9u th\u1EE7 t\u1EE5c"),o.title="Chatbot h\u1ED7 tr\u1EE3",o.innerHTML=`<svg viewBox="0 0 64 64" focusable="false" aria-hidden="true">
      <path d="M32 8v7M29 8h6" />
      <rect x="12" y="17" width="40" height="34" rx="12" />
      <path d="M12 31H7v9h5m40-9h5v9h-5M22 52v5m20-5v5" />
      <circle cx="24" cy="32" r="2.5" /><circle cx="40" cy="32" r="2.5" />
      <path d="M25 41c4 4 10 4 14 0" />
    </svg>`;let L=!1,D=()=>{L||s||!o||window.matchMedia("(prefers-reduced-motion: reduce)").matches||navigator.connection?.saveData||(L=!0,import("/vendor/dotlottie/dotlottie-wc.js").then(({setWasmUrl:_})=>(_("/vendor/dotlottie/dotlottie-player.wasm"),customElements.whenDefined("dotlottie-wc"))).then(()=>{if(s||!o)return;let _=document.createElement("dotlottie-wc");_.setAttribute("src","/ai-robot.lottie"),_.setAttribute("loop",""),_.setAttribute("speed","0.48"),_.setAttribute("autoplay",""),_.setAttribute("aria-hidden","true"),o.append(_);let g=(y=0)=>{let R=_.dotLottie;if(!R){y<40&&!s&&window.setTimeout(()=>g(y+1),100);return}let S=()=>o?.classList.add("is-player-ready");R.isLoaded?S():R.addEventListener("load",S,{once:!0})};g()}).catch(()=>{}))};o.addEventListener("pointerenter",D,{once:!0}),o.addEventListener("focus",D,{once:!0}),o.addEventListener("click",()=>{l(null)}),n.append(o),document.body.append(n)};document.addEventListener("admin-ai:open",u),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",v,{once:!0}):v()})();var ft={land:"\u0110\u1EA5t \u0111ai & B\u1EA5t \u0111\u1ED9ng s\u1EA3n",business:"Doanh nghi\u1EC7p & H\u1ED9 kinh doanh",cooperative:"H\u1EE3p t\xE1c x\xE3",social_insurance:"B\u1EA3o hi\u1EC3m x\xE3 h\u1ED9i"};var dt={"coop-branch-registration":"HTX-001","vat-declaration":"DN-012","household-certificate-reissue":"HKD-003","social-insurance-authorization":"BHXH-001","land-allocation-rental":"DD-013","land-dispute-mediation":"DD-014","land-survey":"DD-015","agricultural-land-term-confirmation":"DD-016","land-allocation-method-change":"DD-017","topsoil-plan":"DD-022"},Ht=e=>e.code||e.procedure_code||dt[e.key]||dt[e.procedure]||"",Yo=e=>{let n=Ht(e),o=(e?.name||"").trim();return n?!o||o===n?n:`${n} \xB7 ${o}`:o},zt=e=>e.procedures||[{key:e.procedure,code:e.procedure_code??dt[e.procedure]??e.procedure,name:e.procedure_name}];var ut=e=>String(e||"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim(),pt=(e,n)=>!ut(e)||ut(e).includes(ut(n)),Wt=(e,n)=>pt(e?.name,n)?Ht(e):Yo(e);var Xt=matchMedia("(prefers-reduced-motion: reduce)"),ht=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value"),Xe=e=>e.toLocaleLowerCase("vi").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").trim().replace(/\s+/g," "),Jo='<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>',Qo='<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7.5 5.5 10.5 11.5 3.5"/></svg>',Z=(e,n,o)=>{let r=document.createElement(e);return n&&(r.className=n),o!==void 0&&(r.textContent=o),r},Zo=0;function mt(e,n={}){let o={search:"auto",searchThreshold:8,emptyIsPlaceholder:!1,searchPlaceholder:"G\xF5 \u0111\u1EC3 t\xECm trong danh s\xE1ch\u2026",emptyText:"Kh\xF4ng t\xECm th\u1EA5y k\u1EBFt qu\u1EA3",...n},r=`gs${++Zo}`,s=140,c=Z("div","glide-select"),l=Z("button","glide-select__trigger");l.type="button",l.id=`${r}-trigger`,l.setAttribute("role","combobox"),l.setAttribute("aria-haspopup","listbox"),l.setAttribute("aria-expanded","false"),l.setAttribute("aria-controls",`${r}-list`);let u=e.id?document.querySelector(`label[for="${e.id}"]`):null,v=e.getAttribute("aria-label")||"";if(!v&&u){let m=u.cloneNode(!0);m.querySelector("select, .glide-select")?.remove(),v=m.textContent.replace(/\s+/g," ").replace(/^\d+\s/,"").replace(/\*/g,"").trim()}l.setAttribute("aria-label",v||"Ch\u1ECDn"),u&&(u.htmlFor=l.id);let L=Z("span","glide-select__label"),D=Z("span","glide-select__chevron");D.innerHTML=Jo,l.append(L,D),c.append(l),e.after(c),e.classList.add("glide-select__native"),e.tabIndex=-1,e.setAttribute("aria-hidden","true");let _=[],g=[],y=[],R=-1,S="closed",f="bottom",q=0,A,T,P,G,J,ce="",Q=()=>{_=[...e.options].map(m=>({value:m.value,label:m.textContent.trim(),disabled:m.disabled,blank:m.value===""}))},he=()=>o.search===!0||o.search==="auto"&&_.filter(m=>!(o.emptyIsPlaceholder&&m.blank)).length>o.searchThreshold,Te=m=>m.findIndex(C=>C.value===e.value),ae=()=>{let m=e.selectedOptions[0];L.textContent=m?m.textContent.trim():"",L.toggleAttribute("data-empty",!!(m&&m.value===""&&o.emptyIsPlaceholder)),l.disabled=e.disabled,c.toggleAttribute("data-disabled",e.disabled),e.disabled&&S!=="closed"&&ee(!0)},se=(m,C)=>{let O=y[m];if(!P||!O){P&&(P.style.opacity="0");return}let x=P.style.opacity==="1";(C||!x||Xt.matches)&&(P.style.transition="none"),P.style.height=`${O.offsetHeight}px`,P.style.transform=`translateY(${O.offsetTop}px)`,P.style.opacity="1",P.style.transition==="none"&&(P.offsetHeight,P.style.transition="")},me=(m,{instant:C=!1,scroll:O=!1}={})=>{R=m,T.toggleAttribute("data-live",m>=0);let x=y[m],h=x?x.id:"";for(let U of[l,G])U&&(h?U.setAttribute("aria-activedescendant",h):U.removeAttribute("aria-activedescendant"));if(!x){P.style.opacity="0";return}if(O){let U=x.offsetTop-4,V=x.offsetTop+x.offsetHeight+4;U<T.scrollTop?T.scrollTop=U:V>T.scrollTop+T.clientHeight&&(T.scrollTop=V-T.clientHeight)}se(m,C)},ge=(m="")=>{let C=Xe(m);g=_.filter(O=>!(o.emptyIsPlaceholder&&O.blank)&&(!C||Xe(O.label).includes(C))),T.scrollTop=0,T.replaceChildren(P),y=g.map((O,x)=>{let h=Z("div","glide-select__option");h.id=`${r}-${x}`,h.setAttribute("role","option"),h.dataset.index=String(x);let U=O.value===e.value;h.setAttribute("aria-selected",String(U)),O.disabled&&h.setAttribute("aria-disabled","true");let V=Z("span","glide-select__name",O.label),j=Z("span","glide-select__check");return j.innerHTML=Qo,h.append(V,j),T.append(h),h}),J.hidden=g.length>0,P.style.opacity="0",R=-1},ve=m=>{if(e.disabled||S==="open")return;clearTimeout(q),S==="closing"&&A.remove(),Q();for(let M of document.querySelectorAll(".glide-select[data-open]"))M!==c&&M.dispatchEvent(new Event("glide:close"));if(A=Z("div","glide-select__menu"),A.setAttribute("data-lenis-prevent",""),A.addEventListener("click",M=>M.preventDefault()),he()){let M=Z("div","glide-select__search");G=Z("input"),G.type="search",G.autocomplete="off",G.placeholder=o.searchPlaceholder,G.setAttribute("aria-label",`T\xECm trong danh s\xE1ch ${l.getAttribute("aria-label").toLocaleLowerCase("vi")}`),G.setAttribute("aria-controls",`${r}-list`),M.append(G),A.append(M),G.addEventListener("input",()=>{ge(G.value),g.length&&G.value&&me(0,{instant:!0})})}else G=null;T=Z("div","glide-select__list"),T.id=`${r}-list`,T.setAttribute("role","listbox"),T.setAttribute("aria-label",l.getAttribute("aria-label")),P=Z("span","glide-select__pill"),P.setAttribute("aria-hidden","true"),J=Z("p","glide-select__empty",o.emptyText),J.setAttribute("role","status"),J.hidden=!0,A.append(T,J),T.addEventListener("pointerover",M=>{if(M.pointerType==="touch")return;let t=M.target.closest("[data-index]");t&&Number(t.dataset.index)!==R&&me(Number(t.dataset.index))}),T.addEventListener("click",M=>{let t=M.target.closest("[data-index]");t&&we(Number(t.dataset.index))}),ge(),c.append(A),c.setAttribute("data-open",""),l.setAttribute("aria-expanded","true");let C=c.getBoundingClientRect(),O=A.offsetHeight+8,x=0,h=window.innerHeight;for(let M=c.parentElement;M;M=M.parentElement)if(/(auto|scroll|hidden|clip)/.test(getComputedStyle(M).overflowY)){let t=M.getBoundingClientRect();x=Math.max(x,t.top),h=Math.min(h,t.bottom)}let U=h-C.bottom,V=C.top-x;f=U<O&&V>U?"top":"bottom",A.dataset.side=f;let j=Math.max(0,(f==="top"?V:U)-14);A.style.maxHeight=`${j}px`;let I=Te(g);I>=0&&(T.scrollTop=Math.max(0,y[I].offsetTop-T.clientHeight/2+y[I].offsetHeight/2)),A.dataset.state="closed",A.offsetHeight,A.dataset.state="open",S="open";let te=I>=0?I:m?0:-1;te>=0&&me(te,{instant:!0,scroll:!0}),G&&G.focus({preventScroll:!0})},ee=(m,C)=>{if(S==="closed"||!A)return;clearTimeout(q),c.removeAttribute("data-open"),l.setAttribute("aria-expanded","false"),l.removeAttribute("aria-activedescendant");let O=A,x=()=>{O.remove(),A===O&&(S="closed",A=null)};m||Xt.matches?x():(S="closing",O.dataset.state="closed",q=setTimeout(x,s)),m&&(S="closed"),C&&l.focus({preventScroll:!0})},we=m=>{let C=g[m];!C||C.disabled||(C.value!==e.value&&(ht.set.call(e,C.value),ae(),c.dataset.swap="",e.dispatchEvent(new Event("input",{bubbles:!0})),e.dispatchEvent(new Event("change",{bubbles:!0}))),ee(!1,!0))};l.addEventListener("click",()=>S==="open"?ee(!1):ve(!1)),c.addEventListener("animationend",m=>{m.animationName==="gs-swap"&&delete c.dataset.swap}),c.addEventListener("glide:close",()=>ee(!1)),c.addEventListener("keydown",m=>{let C=m.key;if(S!=="open"){m.target===l&&["ArrowDown","ArrowUp"].includes(C)&&(m.preventDefault(),ve(!0));return}let O=g.length,x=h=>{m.preventDefault(),O&&me(Math.min(O-1,Math.max(0,h)),{instant:!0,scroll:!0})};if(C==="ArrowDown"||C==="ArrowUp")x(R<0?C==="ArrowDown"?0:O-1:R+(C==="ArrowDown"?1:-1));else if(C==="Home"&&!G)x(0);else if(C==="End"&&!G)x(O-1);else if(C==="Enter"||C===" "&&!G)m.preventDefault(),R>=0&&we(R);else if(C==="Escape")m.preventDefault(),ee(!1,!0);else if(C==="Tab")ee(!0);else if(!G&&C.length===1&&!m.metaKey&&!m.ctrlKey&&!m.altKey){let h=Xe(C);for(let U=1;U<=O;U++){let V=(Math.max(0,R)+U)%O;if(Xe(g[V].label).startsWith(h)){x(V);break}}}});let Ee=m=>{S==="open"&&!c.contains(m.target)&&ee(!1)};document.addEventListener("pointerdown",Ee,!0),e.addEventListener("invalid",m=>{m.preventDefault(),l.focus({preventScroll:!0}),ve(!0)}),e.addEventListener("change",ae),Object.defineProperty(e,"value",{configurable:!0,get(){return ht.get.call(this)},set(m){ht.set.call(this,m),ae()}});let Se=new MutationObserver(()=>{Q(),ae(),S==="open"&&ge(G?.value||"")});return Se.observe(e,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["disabled","label"]}),Q(),ae(),{refresh(){Q(),ae()},destroy(){Se.disconnect(),document.removeEventListener("pointerdown",Ee,!0),delete e.value,e.classList.remove("glide-select__native"),e.removeAttribute("aria-hidden"),c.remove()}}}var N=e=>document.getElementById(e),Y=N("catalog-search"),z=N("catalog-domain"),X=N("catalog-procedure");mt(z);mt(X);var H=1,jt=[["land","\u0110\u1EA5t \u0111ai"],["business","Kinh doanh"]],en=()=>import("/motion-kit.js"),Kt=!1;function tn(){if(Kt)return;Kt=!0;let e=()=>en().then(({enhanceCatalog:n})=>n({searchBox:document.querySelector(".search-box"),input:Y,ribbon:N("catalog-ribbon"),results:N("catalog-results"),names:[...new Set([...X.options].slice(1).map(o=>o.textContent.split(" \xB7 ").pop().trim()))].filter(o=>o&&o.length<=48).slice(0,10)})).catch(()=>{});"requestIdleCallback"in window?requestIdleCallback(e,{timeout:2500}):setTimeout(e,600)}var vt=12,xt=!1,to=null,Yt=null,je=0,bt=0,Me=new Map,Jt=12e4,on=30,yt="catalog_page_v3:",gt='data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 280" fill="none"><rect width="200" height="280" rx="4" fill="%23faf6f2" stroke="%23dfd1cc"/><path d="M40 35 h120 M40 50 h90 M40 75 h120 M40 90 h120 M40 105 h100 M40 130 h120 M40 145 h120 M40 160 h80 M40 185 h120 M40 200 h110 M40 225 h60" stroke="%23e2d9d5" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="40" r="14" fill="%23b91c1c" fill-opacity="0.15"/><path d="M95 38 l3 3 7-7" stroke="%23b91c1c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';function oo(){let e=new URLSearchParams(window.location.search),n=null;try{n=JSON.parse(sessionStorage.getItem("catalog_last_state")||"null")}catch{}let o=parseInt(e.get("page"),10);return{page:!isNaN(o)&&o>0?o:n&&typeof n.page=="number"&&n.page>0?n.page:1,domain:e.get("domain")??n?.domain??"",procedure:e.get("procedure")??n?.procedure??"",query:e.get("q")??n?.query??"",scrollY:n?.scrollY??0}}function Qt(e=!0){let n={page:H,domain:z.value,procedure:X.value,query:Y.value,scrollY:window.scrollY};try{sessionStorage.setItem("catalog_last_state",JSON.stringify(n))}catch{}if(e){let o=new URLSearchParams;H>1&&o.set("page",H),z.value&&o.set("domain",z.value),X.value&&o.set("procedure",X.value),Y.value.trim()&&o.set("q",Y.value.trim());let r=`${window.location.pathname}${o.toString()?"?"+o.toString():""}`;window.history.replaceState({...n},"",r)}}function nn({page:e,domain:n,procedure:o,query:r}){return`${e}|${n}|${o}|${r.trim().toLowerCase()}`}function rn(e,n){let o=Date.now(),r=Me.get(e);if(r&&o-r.ts<Jt&&(!n||r.data.domains&&r.data.procedure_choices))return r.data;try{let s=sessionStorage.getItem(yt+e);if(s){let c=JSON.parse(s);if(c?.ts&&o-c.ts<Jt&&c.data&&(!n||c.data.domains&&c.data.procedure_choices))return Me.set(e,c),c.data}}catch{}return null}function an(e,n){let o={ts:Date.now(),data:n};if(Me.size>=on){let r=Me.keys().next().value;r!==void 0&&Me.delete(r)}if(Me.set(e,o),e==="1|||")try{sessionStorage.setItem(yt+e,JSON.stringify(o))}catch{}}function Zt(e,n,o){if(Array.isArray(e.domains)&&!xt){z.replaceChildren(new Option("T\u1EA5t c\u1EA3 l\u0129nh v\u1EF1c",""));for(let[r,s]of jt)z.add(new Option(s,r));xt=!0,n&&jt.some(([r])=>r===n)?z.value=n:n===""&&(z.value="")}if(Array.isArray(e.procedure_choices)){let r=o!==void 0?o:X.value;X.replaceChildren(new Option("T\u1EA5t c\u1EA3 th\u1EE7 t\u1EE5c",""));let s=new Set;for(let[c,l]of e.procedure_choices)s.add(c),X.add(new Option(l,c));X.value=s.has(r)?r:"",to=z.value}}function eo(e,n=!1){let o=e.items||[],r=e.pagination?.total??o.length,s=Math.max(1,e.pagination?.total_pages||Math.ceil(r/vt)||1);H=Math.min(Math.max(1,e.pagination?.page||H),s);let c=(H-1)*vt,l=N("catalog-results"),u=document.createDocumentFragment();N("catalog-count").textContent=r?`Hi\u1EC3n th\u1ECB ${c+1}-${c+o.length} trong ${r} bi\u1EC3u m\u1EABu${z.value?` \xB7 ${z.selectedOptions[0]?.textContent||ft[z.value]}`:" \xB7 T\u1EA5t c\u1EA3 l\u0129nh v\u1EF1c"}`:"Kh\xF4ng c\xF3 bi\u1EC3u m\u1EABu ph\xF9 h\u1EE3p v\u1EDBi b\u1ED9 l\u1ECDc",N("catalog-empty").hidden=r>0,N("catalog-reset").hidden=!Y.value&&!z.value&&!X.value,N("catalog-pagination").hidden=s<2,N("catalog-prev").disabled=H<=1,N("catalog-next").disabled=H>=s,N("catalog-page").textContent=`Trang ${H} / ${s}`,Qt(!0),n&&N("results-title").scrollIntoView({block:"start"}),o.forEach((v,L)=>{let D=document.createElement("article");D.className="template-card";let _=document.createElement("div");_.className="document-thumbnail";let g=document.createElement("img"),y=v.thumb||v.preview||gt;g.src=y,g.alt=v.name,g.decoding="async",L<3?(g.loading="eager",g.fetchPriority="high"):g.loading="lazy",v.thumb&&v.preview&&v.thumb!==v.preview?g.addEventListener("error",()=>{g.dataset.fallbackDone||(g.dataset.fallbackDone="1",g.src=v.preview)}):y!==gt&&g.addEventListener("error",()=>{g.dataset.fallbackDone||(g.dataset.fallbackDone="1",g.src=gt)});let R=document.createElement("span");R.className="file-format",R.textContent=v.is_custom_form?v.format||"M\u1EABu tham kh\u1EA3o":`PDF \xB7 ${v.page_count} trang`,_.append(g,R);let S=document.createElement("div");S.className="card-content";let f=document.createElement("h3");f.textContent=v.name,f.title=v.name;let q=document.createElement("p");q.className="card-meta",q.textContent=[ft[v.domain]||"Bi\u1EC3u m\u1EABu",Wt(zt(v)[0],v.name)].filter(Boolean).join(" \xB7 ");let A=document.createElement("p");A.className="card-description",A.textContent=v.description,A.hidden=pt(v.description,v.name);let T=document.createElement("a");T.className="card-title-link";let P=new URLSearchParams;P.set("template",v.id),H>1&&P.set("from_page",H),z.value&&P.set("domain",z.value),X.value&&P.set("procedure",X.value),Y.value.trim()&&P.set("q",Y.value.trim()),T.href=`/document-viewer?${P.toString()}`,T.textContent=v.name,T.addEventListener("click",()=>{Qt(!0)}),f.replaceChildren(T),S.append(f,q,A),D.append(_,S),u.append(D)}),l.replaceChildren(u),tn()}async function ye({forceRefresh:e=!1,shouldScroll:n=!1,initialDomain:o,initialProcedure:r,initialScrollY:s=0}={}){let c=o!==void 0?o:z.value,l=r!==void 0?r:X.value,u=Y.value,v=!xt||to!==c||e,L=nn({page:H,domain:c,procedure:l,query:u});if(e){Me.clear();try{sessionStorage.removeItem(yt+"1|||")}catch{}}if(!e){let y=rn(L,v);if(y){Zt(y,c,l),N("catalog-loading").hidden=!0,N("catalog-status").hidden=!0,N("catalog-retry").hidden=!0,Y.disabled=!1,z.disabled=!1,X.disabled=!1,eo(y,n),s>0&&requestAnimationFrame(()=>window.scrollTo({top:s,behavior:"instant"}));return}}Yt?.abort();let D=new AbortController;Yt=D;let _=++je;N("catalog-retry").hidden=!0,N("catalog-status").hidden=!0,N("catalog-results").children.length||(N("catalog-loading").hidden=!1,N("catalog-count").textContent="\u0110ang t\u1EA3i danh s\xE1ch\u2026",N("catalog-pagination").hidden=!0);let g=new URLSearchParams({page:String(H),page_size:String(vt),include_meta:v?"1":"0"});c&&g.set("domain",c),l&&g.set("procedure",l),u.trim()&&g.set("q",u.trim()),e&&g.set("refresh","1");try{let y=await fetch(`/api/reference-catalog/page?${g.toString()}`,{signal:D.signal,headers:{Accept:"application/json"}});if(!y.ok)throw new Error("REFERENCE_CATALOG_UNAVAILABLE");let S=(await y.json())?.data;if(!S||!Array.isArray(S.items))throw new Error("REFERENCE_CATALOG_INVALID");if(_!==je)return;an(L,S),Zt(S,c,l),eo(S,n),s>0&&requestAnimationFrame(()=>window.scrollTo({top:s,behavior:"instant"})),Y.disabled=!1,z.disabled=!1,X.disabled=!1}catch(y){if(y?.name==="AbortError"||_!==je)return;console.error("Catalog load error:",y),N("catalog-status").textContent="Ch\u01B0a t\u1EA3i \u0111\u01B0\u1EE3c th\u01B0 vi\u1EC7n m\u1EABu. Ki\u1EC3m tra k\u1EBFt n\u1ED1i v\xE0 th\u1EED l\u1EA1i.",N("catalog-status").hidden=!1,N("catalog-retry").hidden=!1,N("catalog-count").textContent="Danh s\xE1ch t\u1EA1m th\u1EDDi ch\u01B0a s\u1EB5n s\xE0ng"}finally{_===je&&(N("catalog-loading").hidden=!0)}}async function no(e=!1){let n=oo();H=n.page,Y.value=n.query,await ye({forceRefresh:e,shouldScroll:!1,initialDomain:n.domain,initialProcedure:n.procedure,initialScrollY:n.scrollY})}Y.addEventListener("input",()=>{window.clearTimeout(bt),bt=window.setTimeout(()=>{H=1,ye({shouldScroll:!1})},220)});z.addEventListener("change",()=>{H=1,X.value="",ye({shouldScroll:!1,initialProcedure:""})});X.addEventListener("change",()=>{H=1,ye({shouldScroll:!1})});N("catalog-reset").addEventListener("click",()=>{window.clearTimeout(bt),Y.value="",z.value="",X.value="",H=1,ye({shouldScroll:!1,initialDomain:"",initialProcedure:""})});N("catalog-prev").addEventListener("click",()=>{H<=1||(H-=1,ye({shouldScroll:!0}))});N("catalog-next").addEventListener("click",()=>{H+=1,ye({shouldScroll:!0})});N("catalog-retry").addEventListener("click",()=>{no(!0)});window.addEventListener("popstate",()=>{let e=oo();H=e.page,Y.value=e.query,z.value=e.domain,ye({shouldScroll:!1,initialDomain:e.domain,initialProcedure:e.procedure})});await no();
