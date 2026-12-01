import{clearSession as Jt,confirmLogout as Qt,displayName as Zt,fetchCurrentUser as eo,roleLabel as to}from"/auth-api.js";var It=()=>{let e=document.querySelector(".unav-links"),a=e?.querySelector(".is-active");!a||e.scrollWidth<=e.clientWidth||(e.scrollLeft=a.getBoundingClientRect().left-e.getBoundingClientRect().left+e.scrollLeft-(e.clientWidth-a.offsetWidth)/2)};It();window.addEventListener("load",It,{once:!0});var Ft=e=>document.querySelector(`link[href="${e}"]`)?Promise.resolve():new Promise(a=>{let o=document.createElement("link");o.rel="stylesheet",o.href=e,o.onload=a,o.onerror=a,document.head.append(o)}),oo=()=>{try{return JSON.parse(sessionStorage.getItem("ai_legal_user")||"null")}catch{return null}},kt="ai_legal_breadcrumbs",At=e=>{try{let a=JSON.parse(sessionStorage.getItem(kt)||"[]");sessionStorage.setItem(kt,JSON.stringify([...a,e.slice(0,60)].slice(-20)))}catch{}};At(`open ${location.pathname}`);var qe=null,$e=!1,Nt=()=>(qe||(qe=Promise.all([Ft("/report-ui.css"),import("/report-ui.js")]).then(([,e])=>($e=!0,e)).catch(e=>{throw qe=null,e})),qe),we=e=>{["citizen","lawyer"].includes(e?.role)?(document.documentElement.dataset.canReport="true",document.documentElement.dataset.reportRole=e.role,document.dispatchEvent(new Event("ai-legal:report-ready"))):e===null&&(delete document.documentElement.dataset.canReport,delete document.documentElement.dataset.reportRole)},Ee=oo();Ee&&we(Ee);window.addEventListener("ai-legal:user-ready",e=>{we(e.detail),lt()});window.addEventListener("ai-legal:session-ended",()=>we(null));document.addEventListener("click",e=>{if(!$e){let u=e.target.closest?.('button, a, [role="button"]'),d=(u?.getAttribute("aria-label")||u?.textContent||"").replace(/\s+/g," ").trim();d&&At(`click ${d}`)}let a=e.target.closest?.("[data-report]");if(!a||$e||document.documentElement.dataset.canReport!=="true")return;e.preventDefault();let o=a.dataset,n=u=>u?u.split(",").map(d=>d.trim()).filter(Boolean):void 0,i={target_type:o.reportTargetType,target_id:o.reportTargetId};Nt().then(u=>o.report==="ticket"?u.openTicket({...i,category:o.reportCategory,reasons:n(o.reportReasons),heading:o.reportHeading}):u.openQuickError({...i,feature_code:o.reportFeature,action:o.reportAction,reason:o.reportReason})).catch(()=>{})},!0);window.addEventListener("ai-legal:api-error",e=>{if($e||document.documentElement.dataset.canReport!=="true")return;let a=e.detail;Nt().then(()=>{window.dispatchEvent(new CustomEvent("ai-legal:api-error",{detail:a}))}).catch(()=>{})});var $=document.querySelector("[data-notification-bell]"),st=!1,ye=null,He=({openAfter:e=!1}={})=>!$||st?ye||Promise.resolve():(e&&($.dataset.openOnMount="true"),ye||(ye=Promise.all([Ft("/notification-bell.css"),import("/notification-bell.js")]).then(()=>{st=!0}).catch(()=>{ye=null})),ye),no=()=>{if(!$||$.dataset.mounted||$.dataset.placeholder)return;$.dataset.placeholder="true";let e=document.createElement("button");e.type="button",e.className="nbell-button",e.setAttribute("aria-haspopup","true"),e.setAttribute("aria-expanded","false"),e.setAttribute("aria-label","Th\xF4ng b\xE1o"),e.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.5L4.5 15v1.5h15V15L18 12.5V9a6 6 0 0 0-6-6Zm-2 15.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';let a=document.createElement("span");a.className="nbell-badge",a.setAttribute("aria-hidden","true"),a.hidden=!0,e.append(a),e.addEventListener("pointerenter",()=>{He({openAfter:!1})},{once:!0}),e.addEventListener("click",()=>{He({openAfter:!0})},{once:!0}),$.append(e),$.hidden=!1},Pt=!1,lt=()=>{if(!$||st||(no(),Pt))return;Pt=!0;let e=()=>{typeof window.requestIdleCallback=="function"?window.requestIdleCallback(()=>{He()},{timeout:2500}):window.setTimeout(()=>{He()},1200)};document.readyState==="complete"?e():window.addEventListener("load",e,{once:!0})};Ee&&$&&lt();var Z=document.querySelector("header.unav[data-public]");if(Z){let e=()=>{let i=Z.querySelector(".unav-brand");i&&(i.href="/dashboard");let u=Z.querySelector("[data-account-link]");u&&(u.href="/dashboard",u.title="V\u1EC1 trang qu\u1EA3n tr\u1ECB");let d=Z.querySelector(".unav-links");if(!d||d.dataset.roleNav==="admin")return;d.dataset.roleNav="admin";let s=new URLSearchParams(location.search).get("from"),S=s==="businessforms"||s==="business-form-templates"?"ho-so-ho-kinh-doanh":"ho-so-dat-dai";d.innerHTML=[["tong-quan","/dashboard","T\u1ED5ng quan"],["ho-so-dat-dai","/land-form-templates","H\u1ED3 s\u01A1 \u0111\u1EA5t \u0111ai"],["ho-so-ho-kinh-doanh","/business-form-templates","H\u1ED3 s\u01A1 h\u1ED9 kinh doanh"],["quan-ly-nguoi-dung","/user-management","Qu\u1EA3n l\xFD ng\u01B0\u1EDDi d\xF9ng"],["quan-ly-van-ban-luat","/admin-legal-documents","Qu\u1EA3n l\xFD v\u0103n b\u1EA3n lu\u1EADt"]].map(([b,C,T])=>`<a class="unav-link${b===S?" is-active":""}"${b===S?' aria-current="page"':""} data-path="${b}" href="${C}">${T}</a>`).join("")},a=new URLSearchParams(location.search).get("from");(a==="land-form-templates"||a==="landforms"||a==="land-forms"||a==="businessforms"||a==="business-form-templates")&&e();let o=i=>{i?.role==="admin"&&e();let u={name:Zt(i),role:to(i.role)};Z.querySelectorAll("[data-user-field]").forEach(d=>{d.textContent=u[d.dataset.userField]??""})};Ee&&o(Ee);let n=await eo().catch(()=>null);n?(o(n),we(n),lt(),Z.querySelector("[data-logout]").addEventListener("click",()=>Qt(n))):(Jt(),we(null),$&&($.hidden=!0),Z.querySelector("[data-account-link]").hidden=!0,Z.querySelector("[data-logout]").hidden=!0,Z.querySelector(".unav-login").hidden=!1)}var Te=matchMedia("(prefers-reduced-motion: reduce)"),Ot="pn-prev-active",Xe={get:e=>{try{return sessionStorage.getItem(e)}catch{return null}},set:(e,a)=>{try{sessionStorage.setItem(e,a)}catch{}}};function ao(e){let a=document.createElement("span");a.className="pill-nav__dot",a.setAttribute("aria-hidden","true");let o=[],n=0,i=0,u=0,d=0,s=0,S=()=>{o=[...e.querySelectorAll("a.unav-link")],o.forEach(f=>{if(f.querySelector(".pill-nav__face"))return;let P=f.textContent.trim();f.textContent="",f.insertAdjacentHTML("beforeend",'<span class="pill-nav__fill" aria-hidden="true"></span><span class="pill-nav__face"></span><span class="pill-nav__face-alt" aria-hidden="true"></span>'),f.querySelector(".pill-nav__face").textContent=P,f.querySelector(".pill-nav__face-alt").textContent=P,f.addEventListener("pointerenter",G=>{G.pointerType!=="touch"&&f.toggleAttribute("data-hover",!0)}),f.addEventListener("pointerleave",()=>f.removeAttribute("data-hover")),f.addEventListener("focus",()=>{f.matches(":focus-visible")&&f.toggleAttribute("data-hover",!0)}),f.addEventListener("blur",()=>f.removeAttribute("data-hover"))}),a.isConnected||e.append(a),b()},b=()=>o.forEach(f=>f.style.setProperty("--pn-fill",`${Math.ceil(2*Math.hypot(f.offsetWidth/2,f.offsetHeight))+2}px`)),C=f=>f.offsetLeft+f.offsetWidth/2,T=()=>o.find(f=>f.getAttribute("aria-current")==="page"||f.classList.contains("is-active")),L=()=>{let f=Math.min(Math.abs(i)/700,2.2);a.style.transform=`translate3d(${n.toFixed(2)}px,0,0) scaleX(${(1+f).toFixed(3)})`,a.style.opacity=u.toFixed(3)},y=f=>{d=0;let P=s?Math.min(.05,(f-s)/1e3):1/60;s=f;let G=T(),O=!1;if(G){let z=C(G),te=360,ce=1-.5*.3,oe=Math.ceil(P*240),ne=P/oe;for(let me=0;me<oe;me++)i+=(-te*(n-z)-2*ce*Math.sqrt(te)*i)*ne,n+=i*ne;u+=(1-u)*(1-Math.exp(-P/.1)),O=Math.abs(n-z)>.05||Math.abs(i)>.5||u<.999,O||(n=z,i=0,u=1)}L(),O&&(d=requestAnimationFrame(y))},v=()=>{d||(s=0,d=requestAnimationFrame(y))};S();let I=T();if(I){let f=o.find(P=>P.dataset.path===Xe.get(Ot));n=C(f&&!Te.matches?f:I),u=f||Te.matches?1:0,Xe.set(Ot,I.dataset.path||""),Te.matches?(n=C(I),u=1,L()):v()}return new ResizeObserver(()=>{b();let f=T();f&&!d&&(n=C(f),L())}).observe(e),document.fonts?.ready.then(()=>{b();let f=T();f&&!d&&(n=C(f),L())}),new MutationObserver(()=>{(o.some(f=>!f.isConnected)||e.querySelector("a.unav-link:not(:has(.pill-nav__face))"))&&(S(),v())}).observe(e,{childList:!0}),e}var ro=e=>{Te.matches||Xe.get("pn-intro")||(Xe.set("pn-intro","1"),document.querySelector(".unav-brand img")?.animate([{opacity:0,transform:"scale(.6)"},{opacity:1,transform:"scale(1)"}],{duration:700,easing:"cubic-bezier(.34,1.56,.64,1)",fill:"backwards"}),e.querySelectorAll("a.unav-link").forEach((a,o)=>a.animate([{opacity:0,transform:"translateX(-10px)"},{opacity:1,transform:"none"}],{duration:560,delay:200+o*50,easing:"cubic-bezier(.22,1,.36,1)",fill:"backwards"})))},ut=document.querySelector(".unav-brand img");ut?.closest("a")?.addEventListener("pointerenter",e=>{e.pointerType==="touch"||Te.matches||ut.getAnimations().length||ut.animate([{transform:"rotate(0)"},{transform:"rotate(360deg)"}],{duration:900,easing:"cubic-bezier(.65,0,.25,1)"})});var dt=document.querySelector(".unav-links");dt&&(ao(dt),ro(dt));var io={focus:0,part:1,none:2},co={dots:0,dashes:.45,lines:1},so={depth:0,along:1,across:2},lo=[0,.75,.35],Ut=[[0,0,0,0],[1.9,-4.6,-.08,2.4],[-1.05,2,.12,4.1]],uo=[1,.5,.55],mo=Math.PI/180,fo=1/(2*Math.tan(.56/2)),ie=`#version 300 es
precision highp float;
`,ho=`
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
`,po=`${ie}
${ho}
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
  float focalPx = uViewport.y * ${fo.toFixed(5)} / max(depth, 0.1);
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
}`,go=`${ie}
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
}`,Bt=`${ie}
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
}`,ze=`${ie}
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`,vo=`${ie}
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
}`,xo=`${ie}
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
}`,bo=`${ie}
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
}`,yo=`${ie}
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
}`,wo=["uTime","uTwist","uRoll","uWaves","uWidth","uRibbon","uOrient","uScale","uPlace","uVolume"],Eo=[...wo,"uViewProj","uEye","uViewport","uDpr","uFibers","uDots","uFlow","uSize","uFocus","uDof","uMaxCoc","uFocal","uIntro","uPulse","uHover","uPart","uDotLength","uSparkle","uDepthSpread","uGain","uTips","uTint","uGradient","uFold","uGlowColor","uLineColor","uSecondaryColor"],To=["uViewProj","uViewport","uDpr","uTime","uSize","uFocus","uDof","uMaxCoc","uFocal","uIntro","uSparkle","uScale","uGradient","uGain","uGlowColor","uLineColor","uSecondaryColor"],mt=["uSource","uTexel"],So=["uScene","uBloom","uGlow","uBrightness","uLightMode","uGrain","uVignette","uFrame","uView","uDpr"],F=(e,a,o)=>Math.min(o,Math.max(a,e)),Gt=(e,a,o)=>{let n=e.createShader(a);return n?(e.shaderSource(n,o),e.compileShader(n),e.getShaderParameter(n,e.COMPILE_STATUS)?n:(e.deleteShader(n),null)):null},ge=(e,a,o,n)=>{let i=Gt(e,e.VERTEX_SHADER,a),u=Gt(e,e.FRAGMENT_SHADER,o),d=e.createProgram();if(!i||!u||!d)return null;if(e.attachShader(d,i),e.attachShader(d,u),e.linkProgram(d),e.deleteShader(i),e.deleteShader(u),!e.getProgramParameter(d,e.LINK_STATUS))return e.deleteProgram(d),null;let s={};for(let S of n)s[S]=e.getUniformLocation(d,S);return{program:d,uniforms:s}},Co=(e,a,o,n)=>{let i=1/Math.tan(e/2),u=1/(o-n);return[i/a,0,0,0,0,i,0,0,0,0,(n+o)*u,-1,0,0,2*n*o*u,0]},Mo=(e,a)=>{let o=new Array(16);for(let n=0;n<4;n+=1)for(let i=0;i<4;i+=1)o[n*4+i]=e[i]*a[n*4]+e[4+i]*a[n*4+1]+e[8+i]*a[n*4+2]+e[12+i]*a[n*4+3];return o},Ro=(e,a,o)=>{let n=Math.cos(e),i=Math.sin(e),u=Math.cos(a),d=Math.sin(a),s=Math.cos(o),S=Math.sin(o),b=[n,0,-i,0,1,0,i,0,n],C=[1,0,0,0,u,d,0,-d,u],T=[s,S,0,-S,s,0,0,0,1],L=(y,v)=>{let I=new Array(9);for(let f=0;f<3;f+=1)for(let P=0;P<3;P+=1)I[f*3+P]=y[P]*v[f*3]+y[3+P]*v[f*3+1]+y[6+P]*v[f*3+2];return I};return L(T,L(C,b))},Do=(e,a)=>[e[0]*a[0]+e[3]*a[1]+e[6]*a[2],e[1]*a[0]+e[4]*a[1]+e[7]*a[2],e[2]*a[0]+e[5]*a[1]+e[8]*a[2]];function Lo(e,a={}){let{glowColor:o="#8b5cf6",lineColor:n,secondaryColor:i,gradient:u="depth",speed:d=.5,scale:s=1,rotation:S=18,rollSpeed:b=.15,layers:C=3,waves:T=1,twist:L=1.2,threads:y=72,volume:v=.7,spread:I=1,density:f=1,thickness:P=1,flow:G=.4,fiberStyle:O="dots",tips:z=0,foldGlow:te=1,perspective:ce=.65,depthOfField:oe=.85,focusDepth:ne=0,particles:me=.5,sparkle:De=.5,glow:Le=.8,brightness:ae=1,vignette:Qe=.3,grain:_e=.06,mouseInteraction:ke=!0,hoverEffect:Pe="focus",mouseStrength:Ie=1,pulseOnClick:Fe=!0,intro:Ae=!0,lightMode:Ne=!1,paused:Oe=!1,dpr:Ue}=a,x={current:{glowColor:String(o),lineColor:n?String(n):"",secondaryColor:i?String(i):"",gradient:so[u]??0,speed:Math.max(0,d),scale:F(s,.3,3),rotation:S*mo,rollSpeed:b,layers:F(Math.round(C),1,3),waves:Math.max(0,T),twist:Math.max(0,L),threads:F(Math.round(y),6,180),volume:F(v,0,2),spread:F(I,.2,3),density:F(f,.2,3),thickness:F(P,.2,4),flow:G,dotLength:co[O]??0,tips:F(z,0,1),foldGlow:F(te,0,3),perspective:F(ce,0,1),depthOfField:F(oe,0,2),focusDepth:F(ne,-1,1),particles:F(me,0,2),sparkle:F(De,0,2),glow:Math.max(0,Le),brightness:Math.max(0,ae),vignette:F(Qe,0,1),grain:Math.max(0,_e),mouseInteraction:ke,hover:io[Pe]??0,mouseStrength:Math.max(0,Ie),pulseOnClick:Fe,intro:Ae,lightMode:Ne,paused:Oe,dpr:Ue}},U={current:null},B={current:document.createElement("div")},H={current:document.createElement("canvas")};B.current.className="ghost-fibers-container",H.current.className="ghost-fibers-canvas",H.current.setAttribute("aria-hidden","true"),B.current.append(H.current),e.append(B.current);let R=(()=>{let j=B.current,_=H.current,t=_?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!j||!_||!t)return()=>{};let K=!!t.getExtension("EXT_color_buffer_float"),se=ge(t,po,Bt,Eo),Be=ge(t,go,Bt,To),Ze=ge(t,ze,vo,mt),et=ge(t,ze,xo,mt),tt=ge(t,ze,bo,mt),Ge=ge(t,ze,yo,So);if(!se||!Be||!Ze||!et||!tt||!Ge)return()=>{};let zt=K?t.RGBA16F:t.RGBA8,bt=()=>({texture:null,framebuffer:t.createFramebuffer(),width:0,height:0}),yt=(r,l,m)=>{if(r.texture&&r.width===l&&r.height===m)return;r.texture&&t.deleteTexture(r.texture);let h=t.createTexture();t.bindTexture(t.TEXTURE_2D,h),t.texStorage2D(t.TEXTURE_2D,1,zt,l,m),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.bindFramebuffer(t.FRAMEBUFFER,r.framebuffer),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,h,0),r.texture=h,r.width=l,r.height=m},re=bt(),V=Array.from({length:5},bt),ot=t.createVertexArray(),nt=document.createElement("canvas");nt.width=1,nt.height=1;let fe=nt.getContext("2d",{willReadFrequently:!0}),be=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,c={time:0,roll:0,flow:0,frame:0,intro:x.current.intro&&!be?0:2.6,width:1,height:1,fit:1,colorKey:"",glow:[.55,.36,.96],line:[1,.85,.98],secondary:[.44,.29,.77],pointer:{x:0,y:0,inside:!1},hover:{x:0,y:0,presence:0,placed:!1},look:{x:0,y:0,vx:0,vy:0},focus:7.5+x.current.focusDepth*3,pulse:{s:0,age:9,strength:0,ribbon:0},camera:null},he=0,pe=0,Ve=!0,at=!0,rt=(r,l)=>{if(!fe||!r)return l;let m=/^[0-9a-f]{3,8}$/i.test(r)?`#${r}`:r;fe.clearRect(0,0,1,1),fe.fillStyle="#000000",fe.fillStyle=m,fe.fillRect(0,0,1,1);let[h,M,w]=fe.getImageData(0,0,1,1).data;return[h/255,M/255,w/255]},Wt=r=>{let l=`${r.glowColor}|${r.lineColor}|${r.secondaryColor}|${r.lightMode}`;l!==c.colorKey&&(c.colorKey=l,c.glow=rt(r.glowColor,[.55,.36,.96]),c.secondary=r.secondaryColor?rt(r.secondaryColor,c.glow):c.glow.map(m=>m*.8),r.lineColor?c.line=rt(r.lineColor,c.glow):c.line=r.lightMode?c.glow:c.glow.map(m=>m+(1-m)*.72))},jt=(r,l,m,h)=>{let M=Ut[m],w=M[3],E=r*24,k=h*(.52*Math.sin(E*.43+l*.31+w)+.26*Math.sin(E*.79-l*.23+1.3+w*.7))+M[0]+E*M[2],q=h*.65*Math.sin(E*.33+l*.19+.7+w*1.3)+M[1];return[E,k,q]},Kt=r=>{let l=c.width/Math.max(c.height,1),m=[0,0,7.5],h=Co(.56,l,.1,60),M=[1,0,0,0,0,1,0,0,0,0,1,0,-m[0],-m[1],-m[2],1],w=Ro(r.perspective*.85+c.look.x*.22,.12-c.look.y*.14,r.rotation);return{eye:m,viewProj:Mo(h,M),orient:w}},Yt=(r,l)=>{let m=r.viewProj,h=m[0]*l[0]+m[4]*l[1]+m[8]*l[2]+m[12],M=m[1]*l[0]+m[5]*l[1]+m[9]*l[2]+m[13],w=m[3]*l[0]+m[7]*l[1]+m[11]*l[2]+m[15];return{x:(h/w*.5+.5)*c.width,y:(.5-M/w*.5)*c.height,depth:w}},wt=(r,l,m)=>{let h=c.camera;if(!h)return null;let M=null;for(let w=0;w<r.layers;w+=1)for(let E=0;E<=96;E+=1){let k=E/96-.5,q=jt(k,c.time,w,r.waves).map(A=>A*r.scale*c.fit),g=Do(h.orient,q),Y=Yt(h,g),J=Math.hypot(Y.x-l,Y.y-m);(!M||J<M.gap)&&(M={gap:J,s:k,ribbon:w,depth:Y.depth})}return M},Et=()=>{let r=x.current,l=Math.max(1,j.clientWidth),m=Math.max(1,j.clientHeight),h=Math.min(r.dpr||window.devicePixelRatio||1,2),M=Math.max(l,m)*h,w=M>2400?h*2400/M:h,E=Math.max(1,Math.round(l*w)),k=Math.max(1,Math.round(m*w));(_.width!==E||_.height!==k)&&(_.width=E,_.height=k),c.width=l,c.height=m,c.fit=F(l/m/1.5,.6,1),ct()},it=(r,l,m,h)=>{t.bindFramebuffer(t.FRAMEBUFFER,l.framebuffer),t.viewport(0,0,l.width,l.height),t.useProgram(r.program),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,m.texture),t.uniform1i(r.uniforms.uSource,0),t.uniform2f(r.uniforms.uTexel,h[0],h[1]),t.drawArrays(t.TRIANGLES,0,3)},ct=()=>{let r=x.current;Wt(r);let l=Kt(r);c.camera=l;let m=_.height/Math.max(c.height,1),h=r.paused||be?1:F(c.intro/2.6,0,1),M=1-(1-h)*(1-h)*(1-h);yt(re,_.width,_.height),t.bindVertexArray(ot),t.bindFramebuffer(t.FRAMEBUFFER,re.framebuffer),t.viewport(0,0,_.width,_.height),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE);let w=Math.round(260*r.density),E=22*F(Math.sqrt(56e3/(r.threads*w*r.layers)),.45,1),k=Math.max(.8*r.thickness,.45)**2/.64,q=Math.pow(r.threads/72*r.density*k,-.75);t.useProgram(se.program);let g=se.uniforms;t.uniform1f(g.uTime,c.time),t.uniform1f(g.uTwist,r.twist),t.uniform1f(g.uRoll,c.roll),t.uniform1f(g.uWaves,r.waves),t.uniform1f(g.uWidth,.62*r.spread),t.uniformMatrix3fv(g.uOrient,!1,l.orient),t.uniform1f(g.uScale,r.scale*c.fit),t.uniformMatrix4fv(g.uViewProj,!1,l.viewProj),t.uniform3f(g.uEye,l.eye[0],l.eye[1],l.eye[2]),t.uniform2f(g.uViewport,_.width,_.height),t.uniform1f(g.uDpr,m),t.uniform1f(g.uFibers,r.threads),t.uniform1f(g.uDots,w),t.uniform1f(g.uFlow,c.flow),t.uniform1f(g.uSize,1.6*r.thickness),t.uniform1f(g.uFocus,c.focus),t.uniform1f(g.uDof,r.depthOfField),t.uniform1f(g.uMaxCoc,E),t.uniform1f(g.uFocal,7.5),t.uniform1f(g.uIntro,M),t.uniform4f(g.uPulse,c.pulse.s,c.pulse.age,c.pulse.strength,c.pulse.ribbon),t.uniform4f(g.uHover,c.hover.x*m,(c.height-c.hover.y)*m,140*m,c.hover.presence*r.mouseStrength),t.uniform1f(g.uPart,r.hover===1?1:0),t.uniform1f(g.uDotLength,r.dotLength),t.uniform1f(g.uSparkle,r.sparkle),t.uniform1f(g.uDepthSpread,.12),t.uniform1f(g.uVolume,r.volume),t.uniform3f(g.uGlowColor,c.glow[0],c.glow[1],c.glow[2]),t.uniform3f(g.uLineColor,c.line[0],c.line[1],c.line[2]),t.uniform3f(g.uSecondaryColor,c.secondary[0],c.secondary[1],c.secondary[2]),t.uniform1f(g.uTips,r.tips),t.uniform1f(g.uGradient,r.gradient),t.uniform1f(g.uFold,r.foldGlow);for(let p=0;p<r.layers;p+=1){let Q=Ut[p];t.uniform1f(g.uRibbon,p),t.uniform4f(g.uPlace,Q[0],Q[1],Q[2],Q[3]),t.uniform1f(g.uGain,uo[p]*q),t.uniform1f(g.uTint,lo[p]),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,r.threads*w)}let Y=Math.round(420*r.particles);if(Y>0){t.useProgram(Be.program);let p=Be.uniforms;t.uniformMatrix4fv(p.uViewProj,!1,l.viewProj),t.uniform2f(p.uViewport,_.width,_.height),t.uniform1f(p.uDpr,m),t.uniform1f(p.uTime,c.time),t.uniform1f(p.uSize,2.2*r.thickness),t.uniform1f(p.uFocus,c.focus),t.uniform1f(p.uDof,r.depthOfField),t.uniform1f(p.uMaxCoc,22),t.uniform1f(p.uFocal,7.5),t.uniform1f(p.uIntro,M),t.uniform1f(p.uSparkle,r.sparkle),t.uniform1f(p.uScale,r.scale*c.fit),t.uniform1f(p.uGradient,r.gradient),t.uniform1f(p.uGain,1/r.thickness),t.uniform3f(p.uGlowColor,c.glow[0],c.glow[1],c.glow[2]),t.uniform3f(p.uLineColor,c.line[0],c.line[1],c.line[2]),t.uniform3f(p.uSecondaryColor,c.secondary[0],c.secondary[1],c.secondary[2]),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,Y)}t.disable(t.BLEND);let J=r.glow>.001&&!r.lightMode;if(t.bindVertexArray(ot),J){V.forEach((p,Q)=>{yt(p,Math.max(1,Math.round(_.width/2**(Q+1))),Math.max(1,Math.round(_.height/2**(Q+1))))}),it(Ze,V[0],re,[.5/re.width,.5/re.height]);for(let p=1;p<5;p+=1)it(et,V[p],V[p-1],[1/V[p-1].width,1/V[p-1].height]);t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE);for(let p=4;p>0;p-=1)it(tt,V[p-1],V[p],[.5/V[p].width,.5/V[p].height]);t.disable(t.BLEND)}t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,_.width,_.height),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.useProgram(Ge.program);let A=Ge.uniforms;t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,re.texture),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,J?V[0].texture:re.texture),t.uniform1i(A.uScene,0),t.uniform1i(A.uBloom,1),t.uniform1f(A.uGlow,J?r.glow:0),t.uniform1f(A.uBrightness,r.brightness),t.uniform1f(A.uLightMode,r.lightMode?1:0),t.uniform1f(A.uGrain,r.grain),t.uniform1f(A.uVignette,r.vignette),t.uniform1f(A.uFrame,c.frame%977),t.uniform2f(A.uView,_.width,_.height),t.uniform1f(A.uDpr,m),t.drawArrays(t.TRIANGLES,0,3),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,null),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,null),t.bindVertexArray(null)},Tt=r=>{if(he=0,!at||!Ve||document.hidden)return;let l=x.current,m=pe?(r-pe)/1e3:1/60,h=Math.min(.05,m);pe=r;let M=!l.paused&&!be;M?(c.frame+=1,c.time+=h*l.speed,c.roll+=h*l.speed*l.rollSpeed,c.flow+=h*l.flow*12,c.intro+=Math.min(m,1)):c.intro<2.6&&(c.intro=2.6),c.pulse.age+=h,c.pulse.strength=Math.max(0,1-c.pulse.age/1.8)**2;let{pointer:w,hover:E,look:k}=c,q=l.mouseInteraction&&w.inside&&!be;q&&!E.placed&&(E.x=w.x,E.y=w.y,E.placed=!0),E.x+=(w.x-E.x)*(1-Math.exp(-h/.08)),E.y+=(w.y-E.y)*(1-Math.exp(-h/.08));let g=q?1:0;E.presence+=(g-E.presence)*(1-Math.exp(-h/(g>E.presence?.3:.6))),!q&&E.presence<.001&&(E.placed=!1);let Y=q?(w.x/c.width-.5)*.5:0,J=q?(.5-w.y/c.height)*.5:0;k.vx+=(30*(Y-k.x)-11*k.vx)*h,k.vy+=(30*(J-k.y)-11*k.vy)*h,k.x+=k.vx*h,k.y+=k.vy*h;let A=7.5+l.focusDepth*3,p=A;if(q&&l.hover===0){let _t=wt(l,E.x,E.y);_t&&(p=A+(_t.depth-A)*E.presence*Math.min(1,l.mouseStrength))}c.focus+=(p-c.focus)*(1-Math.exp(-h/.35)),ct();let Q=Math.abs(g-E.presence)>.002||Math.abs(Y-k.x)>2e-4||Math.abs(J-k.y)>2e-4||Math.abs(p-c.focus)>.001||c.pulse.strength>.001;M||Q?he=requestAnimationFrame(Tt):pe=0},le=()=>{!he&&at&&Ve&&!document.hidden&&(he=requestAnimationFrame(Tt))},St=r=>{let l=j.getBoundingClientRect(),m=r.clientX-l.left,h=r.clientY-l.top;c.pointer.x=m,c.pointer.y=h,c.pointer.inside=m>=0&&h>=0&&m<=l.width&&h<=l.height,le()},Ct=r=>{let l=x.current;if(!l.mouseInteraction||!l.pulseOnClick||r.button!==0||be||r.target instanceof Element&&r.target.closest('a, button, input, textarea, select, label, [role="button"]'))return;let m=j.getBoundingClientRect(),h=r.clientX-m.left,M=r.clientY-m.top;if(h<0||M<0||h>m.width||M>m.height)return;let w=wt(l,h,M);w&&(c.pulse={s:w.s,age:0,strength:1,ribbon:w.ribbon}),le()},Mt=()=>{c.pointer.inside=!1,le()},Rt=()=>{pe=0,le()},Dt=new ResizeObserver(Et);Dt.observe(j);let Lt=new IntersectionObserver(r=>{Ve=r.some(l=>l.isIntersecting),Ve&&(pe=0,le())});return Lt.observe(j),window.addEventListener("pointermove",St,{passive:!0}),window.addEventListener("pointerdown",Ct),document.documentElement.addEventListener("pointerleave",Mt),document.addEventListener("visibilitychange",Rt),Et(),le(),U.current=()=>{he||ct(),le()},()=>{at=!1,cancelAnimationFrame(he),U.current=null,Dt.disconnect(),Lt.disconnect(),window.removeEventListener("pointermove",St),window.removeEventListener("pointerdown",Ct),document.documentElement.removeEventListener("pointerleave",Mt),document.removeEventListener("visibilitychange",Rt),t.deleteVertexArray(ot),[re,...V].forEach(r=>{r.texture&&t.deleteTexture(r.texture),t.deleteFramebuffer(r.framebuffer)}),[se,Be,Ze,et,tt,Ge].forEach(r=>t.deleteProgram(r.program))}})();return()=>{R(),B.current.remove()}}var Se=document.querySelector(".unav-top"),_o=!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData&&!(typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=2);if(Se&&_o&&!Se.querySelector(".unav-fibers")){let e=()=>{if(!Se.isConnected||Se.querySelector(".unav-fibers"))return;let o=document.createElement("div");o.className="unav-fibers",o.setAttribute("aria-hidden","true"),Se.prepend(o);let n=!0;try{n=!sessionStorage.getItem("gf-intro"),sessionStorage.setItem("gf-intro","1")}catch{}Lo(o,{glowColor:"#ff9a8f",secondaryColor:"#e0525a",lineColor:"#fff1ec",gradient:"along",layers:2,threads:44,density:.7,thickness:.9,scale:1,rotation:4,perspective:.55,waves:.8,twist:.9,speed:.28,flow:.25,rollSpeed:.1,depthOfField:.6,particles:.15,sparkle:.35,glow:.55,brightness:1,vignette:.3,grain:.03,hoverEffect:"focus",mouseStrength:.8,pulseOnClick:!1,intro:n})},a=()=>"requestIdleCallback"in window?requestIdleCallback(e,{timeout:2500}):setTimeout(e,600);document.readyState==="complete"?a():window.addEventListener("load",a,{once:!0})}var ko=`#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`,Po=`#version 300 es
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
}`,X=(e,a,o)=>Math.min(o,Math.max(a,e)),ft=e=>{let a=String(e||"").trim(),o=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(a);if(o){let n=o[1].length===3?o[1].replace(/./g,i=>i+i):o[1];return[0,2,4].map(i=>parseInt(n.slice(i,i+2),16)/255)}return[1,1,1]},Vt=(e,a,o)=>{let n=e.createShader(a);return n?(e.shaderSource(n,o),e.compileShader(n),e.getShaderParameter(n,e.COMPILE_STATUS)?n:(console.error(e.getShaderInfoLog(n)),e.deleteShader(n),null)):null},Io=e=>{let a=Vt(e,e.VERTEX_SHADER,ko),o=Vt(e,e.FRAGMENT_SHADER,Po),n=a&&o?e.createProgram():null;if(!a||!o||!n)return a&&e.deleteShader(a),o&&e.deleteShader(o),null;if(e.attachShader(n,a),e.attachShader(n,o),e.linkProgram(n),e.deleteShader(a),e.deleteShader(o),!e.getProgramParameter(n,e.LINK_STATUS))return console.error(e.getProgramInfoLog(n)),e.deleteProgram(n),null;let i={},u=e.getProgramParameter(n,e.ACTIVE_UNIFORMS);for(let d=0;d<u;d++){let s=e.getActiveUniform(n,d);s&&(i[s.name.replace(/\[0\]$/,"")]=e.getUniformLocation(n,s.name))}return{program:n,uniforms:i}},Fo={color1:"#ffffff",color2:"#ffffff",color3:"#ffffff",colorCycleSpeed:1,speed:.3,lineCount:72,lineWidth:1.3,glow:.6,brightness:1,highlight:1,highlightWidth:1,warpIntensity:1,warpScale:1,rotation:-33,edgeFade:0,enableMouseInteraction:!0,mouseInfluence:2,clickRipple:!0,intro:!0,lightMode:!1,opacity:1,maxDevicePixelRatio:2},Ao=e=>({color1:ft(e.color1),color2:ft(e.color2),color3:ft(e.color3),cycleSpeed:e.colorCycleSpeed,speed:Math.max(0,e.speed),lines:X(e.lineCount,2,400),width:X(e.lineWidth,.25,12),glow:Math.max(0,e.glow),brightness:Math.max(0,e.brightness),highlight:X(e.highlight,0,1),highlightWidth:X(e.highlightWidth,.2,5),warp:X(e.warpIntensity,0,3),scale:X(e.warpScale,.2,4),rotation:e.rotation*Math.PI/180,edge:X(e.edgeFade,0,1),mouse:e.enableMouseInteraction,influence:X(e.mouseInfluence,0,3),clickRipple:e.clickRipple,intro:e.intro,light:e.lightMode,opacity:X(e.opacity,0,1),maxRatio:X(e.maxDevicePixelRatio,.5,3)});function No(e,a={}){let o=Ao({...Fo,...a}),n=document.createElement("canvas");n.className="line-waves__canvas",n.setAttribute("aria-hidden","true"),e.classList.add("line-waves"),e.appendChild(n);let i=()=>{},u=d=>{let s=n.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"low-power"}),S=s?Io(s):null;if(!s||!S){n.remove();return}let b=window.matchMedia("(prefers-reduced-motion: reduce)").matches,C=s.createVertexArray(),T={width:1,height:1,ratio:1},L={x:0,y:0,inside:!1},y={x:0,y:0,presence:0,ready:!1},v=[],I=new Float32Array(16),f=Math.random()*60,P=0,G=o.intro&&!b&&d===0?0:1,O=0,z=0,te=!1,ce=document.visibilityState!=="hidden",oe=!1,ne=!0,me=()=>{let D=e.getBoundingClientRect(),x=Math.max(1,D.width),U=Math.max(1,D.height),B=Math.min(window.devicePixelRatio||1,o.maxRatio,Math.sqrt(24e5/(x*U))),H=Math.max(1,Math.round(x*B)),R=Math.max(1,Math.round(U*B));(n.width!==H||n.height!==R)&&(n.width=H,n.height=R),T.width=x,T.height=U,T.ratio=H/x},De=(D,x)=>[(D-T.width/2)/T.height,(T.height/2-x)/T.height],Le=D=>{if(O=0,ne&&(ne=!1,me()),oe)return;let x=X((D-z)/1e3||0,0,.05);z=Math.max(z,D),b||(f+=x*o.speed*2.5,P+=x*o.speed*o.cycleSpeed*.05),G<1&&(G=Math.min(1,G+x/1.8));let U=o.mouse&&L.inside&&!b;if(U){let[t,K]=De(L.x,L.y);y.ready||(y.x=t,y.y=K,y.ready=!0);let se=1-Math.exp(-x*10);y.x+=(t-y.x)*se,y.y+=(K-y.y)*se}let B=U?1:0;y.presence+=(B-y.presence)*(1-Math.exp(-x*5)),y.presence<.002&&!U&&(y.ready=!1);for(let t=v.length-1;t>=0;t--)v[t].age+=x,v[t].age>2.6&&v.splice(t,1);I.fill(0),v.forEach((t,K)=>{I[K*4]=t.x,I[K*4+1]=t.y,I[K*4+2]=t.age,I[K*4+3]=1});let H=1-Math.pow(1-G,3);s.viewport(0,0,n.width,n.height),s.useProgram(S.program),s.bindVertexArray(C);let R=S.uniforms;s.uniform2f(R.uResolution,n.width,n.height),s.uniform1f(R.uPixel,T.ratio),s.uniform1f(R.uTime,f),s.uniform1f(R.uLines,o.lines),s.uniform1f(R.uWidth,o.width),s.uniform1f(R.uGlow,o.glow),s.uniform1f(R.uBrightness,o.brightness),s.uniform1f(R.uHighlight,o.highlight),s.uniform1f(R.uHighlightWidth,o.highlightWidth),s.uniform1f(R.uWarp,o.warp*(.25+.75*H)),s.uniform1f(R.uScale,o.scale),s.uniform1f(R.uRotation,o.rotation),s.uniform3f(R.uColor1,o.color1[0],o.color1[1],o.color1[2]),s.uniform3f(R.uColor2,o.color2[0],o.color2[1],o.color2[2]),s.uniform3f(R.uColor3,o.color3[0],o.color3[1],o.color3[2]),s.uniform1f(R.uCycle,P),s.uniform1f(R.uEdge,o.edge),s.uniform4f(R.uMouse,y.x,y.y,y.presence*o.influence*.16,.2),s.uniform4fv(R.uRipples,I),s.uniform1f(R.uReveal,H),s.uniform1f(R.uLight,o.light?1:0),s.uniform1f(R.uOpacity,o.opacity),s.drawArrays(s.TRIANGLES,0,3);let j=Math.abs(B-y.presence)>.002;(o.speed>0&&!b||G<1||j||v.length>0||U)&&te&&ce&&(O=requestAnimationFrame(Le))},ae=()=>{O||oe||!te||!ce||(z=performance.now(),O=requestAnimationFrame(Le))},Qe=()=>{ne=!0,ae()},_e=D=>{let x=e.getBoundingClientRect();return{x:D.clientX-x.left,y:D.clientY-x.top,inside:D.clientX>=x.left&&D.clientX<=x.right&&D.clientY>=x.top&&D.clientY<=x.bottom}},ke=D=>{if(D.pointerType!=="mouse")return;let x=_e(D);L.x=x.x,L.y=x.y,L.inside=x.inside,ae()},Pe=D=>{let x=_e(D);if(!x.inside||!o.clickRipple||b)return;let[U,B]=De(x.x,x.y);v.push({x:U,y:B,age:0}),v.length>4&&v.shift(),ae()},Ie=()=>{L.inside=!1,ae()};window.addEventListener("pointermove",ke,{passive:!0}),window.addEventListener("pointerdown",Pe,{passive:!0}),document.documentElement.addEventListener("pointerleave",Ie);let Fe=D=>{D.preventDefault(),oe=!0,cancelAnimationFrame(O),O=0},Ae=()=>{i(),u(d+1)};n.addEventListener("webglcontextlost",Fe),n.addEventListener("webglcontextrestored",Ae);let Ne=new ResizeObserver(Qe);Ne.observe(e);let Oe=new IntersectionObserver(D=>{te=D.some(x=>x.isIntersecting),ae()});Oe.observe(e);let Ue=()=>{ce=document.visibilityState!=="hidden",ae()};document.addEventListener("visibilitychange",Ue),i=()=>{cancelAnimationFrame(O),Ne.disconnect(),Oe.disconnect(),window.removeEventListener("pointermove",ke),window.removeEventListener("pointerdown",Pe),document.documentElement.removeEventListener("pointerleave",Ie),document.removeEventListener("visibilitychange",Ue),n.removeEventListener("webglcontextlost",Fe),n.removeEventListener("webglcontextrestored",Ae),s.isContextLost()||(s.deleteVertexArray(C),s.deleteProgram(S.program))}};return u(0),()=>{i(),n.remove()}}var Ce=document.querySelector("footer.ufoot"),Oo=!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData&&!(typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=2);if(Ce&&Oo&&!Ce.querySelector(".ufoot-waves")){let e=()=>{if(!Ce.isConnected||Ce.querySelector(".ufoot-waves"))return;let o=document.createElement("div");o.className="ufoot-waves",o.setAttribute("aria-hidden","true"),Ce.prepend(o);let n=document.body.matches(".user-photo-theme, .app-page"),i={speed:.22,lineCount:36,lineWidth:1.1,glow:.5,brightness:1.1,highlight:1,highlightWidth:1.7,warpIntensity:1.1,warpScale:1.3,rotation:-14,edgeFade:.25,mouseInfluence:1.8,clickRipple:!1};No(o,n?{...i,color1:"#e0525a",color2:"#b91c1c",color3:"#f08a8f",opacity:.75}:{...i,color1:"#93000b",color2:"#b91c1c",color3:"#4a0a10",lightMode:!0,opacity:.55})},a=()=>"requestIdleCallback"in window?requestIdleCallback(e,{timeout:2500}):setTimeout(e,600);document.readyState==="complete"?a():window.addEventListener("load",a,{once:!0})}(()=>{if(document.querySelector(".admin-ai-chat, .ai-chat-facade"))return;let e="ai-chat-facade-style";if(!document.getElementById(e)){let b=document.createElement("style");b.id=e,b.textContent=`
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
`,document.head.append(b)}let a,o,n=null,i=!1,u=()=>document.querySelector('link[href^="/admin-ai-chat.css"]')?Promise.resolve():new Promise(b=>{let C=document.createElement("link");C.rel="stylesheet",C.href="/admin-ai-chat.css",C.onload=b,C.onerror=b,document.head.append(C)}),d=async(b=null)=>{if(!i)return n||(o?.classList.add("is-loading"),n=(async()=>{await Promise.all([u(),import("/admin-ai-chat.js")]),i=!0,a?.remove(),document.getElementById(e)?.remove(),document.removeEventListener("admin-ai:open",s),b?document.dispatchEvent(new CustomEvent("admin-ai:open",{detail:b})):document.getElementById("admin-ai-chat-toggle")?.click()})().catch(()=>{o?.classList.remove("is-loading"),n=null}),n)},s=b=>{i||d(b.detail||{})},S=()=>{if(i||document.querySelector(".admin-ai-chat, .ai-chat-facade"))return;a=document.createElement("section"),a.className="ai-chat-facade",a.setAttribute("aria-label","Chatbot h\u1ED7 tr\u1EE3 tra c\u1EE9u th\u1EE7 t\u1EE5c"),o=document.createElement("button"),o.type="button",o.className="ai-chat-facade__btn",o.id="ai-chat-facade-toggle",o.setAttribute("aria-expanded","false"),o.setAttribute("aria-label","M\u1EDF chatbot h\u1ED7 tr\u1EE3 tra c\u1EE9u th\u1EE7 t\u1EE5c"),o.title="Chatbot h\u1ED7 tr\u1EE3",o.innerHTML=`<svg viewBox="0 0 64 64" focusable="false" aria-hidden="true">
      <path d="M32 8v7M29 8h6" />
      <rect x="12" y="17" width="40" height="34" rx="12" />
      <path d="M12 31H7v9h5m40-9h5v9h-5M22 52v5m20-5v5" />
      <circle cx="24" cy="32" r="2.5" /><circle cx="40" cy="32" r="2.5" />
      <path d="M25 41c4 4 10 4 14 0" />
    </svg>`;let b=!1,C=()=>{b||i||!o||window.matchMedia("(prefers-reduced-motion: reduce)").matches||navigator.connection?.saveData||(b=!0,import("/vendor/dotlottie/dotlottie-wc.js").then(({setWasmUrl:T})=>(T("/vendor/dotlottie/dotlottie-player.wasm"),customElements.whenDefined("dotlottie-wc"))).then(()=>{if(i||!o)return;let T=document.createElement("dotlottie-wc");T.setAttribute("src","/ai-robot.lottie"),T.setAttribute("loop",""),T.setAttribute("speed","0.48"),T.setAttribute("autoplay",""),T.setAttribute("aria-hidden","true"),o.append(T);let L=(y=0)=>{let v=T.dotLottie;if(!v){y<40&&!i&&window.setTimeout(()=>L(y+1),100);return}let I=()=>o?.classList.add("is-player-ready");v.isLoaded?I():v.addEventListener("load",I,{once:!0})};L()}).catch(()=>{}))};o.addEventListener("pointerenter",C,{once:!0}),o.addEventListener("focus",C,{once:!0}),o.addEventListener("click",()=>{d(null)}),a.append(o),document.body.append(a)};document.addEventListener("admin-ai:open",s),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",S,{once:!0}):S()})();import{fetchFormTemplates as Uo,fetchProcedureNames as Bo,getApiBaseUrl as Go}from"/auth-api.js";var ve=document.getElementById("form-list"),je=document.getElementById("form-search"),de=document.getElementById("form-count"),Re=document.getElementById("form-empty"),xe=document.getElementById("select-domain"),W=document.getElementById("select-procedure"),N="all",$t=[{code:"HKD-001",name:"\u0110\u0103ng k\xFD th\xE0nh l\u1EADp h\u1ED9 kinh doanh",domain:"business"},{code:"HKD-002",name:"Thay \u0111\u1ED5i n\u1ED9i dung \u0111\u0103ng k\xFD h\u1ED9 kinh doanh",domain:"business"},{code:"HKD-003",name:"C\u1EA5p l\u1EA1i Gi\u1EA5y ch\u1EE9ng nh\u1EADn \u0111\u0103ng k\xFD h\u1ED9 kinh doanh",domain:"business"},{code:"DN-001",name:"Th\u1EE7 t\u1EE5c \u1EE7y quy\u1EC1n th\u1EF1c hi\u1EC7n th\u1EE7 t\u1EE5c \u0111\u0103ng k\xFD doanh nghi\u1EC7p",domain:"business"},{code:"DN-002",name:"Th\u1EE7 t\u1EE5c \u0111\u1EC1 ngh\u1ECB c\u1EA5p l\u1EA1i Gi\u1EA5y ch\u1EE9ng nh\u1EADn \u0111\u0103ng k\xFD doanh nghi\u1EC7p",domain:"business"},{code:"DN-003",name:"Th\u1EE7 t\u1EE5c \u0111\u0103ng k\xFD th\xE0nh l\u1EADp C\xF4ng ty C\u1ED5 ph\u1EA7n",domain:"business"},{code:"DN-004",name:"Th\u1EE7 t\u1EE5c \u0111\u0103ng k\xFD th\xE0nh l\u1EADp C\xF4ng ty Tr\xE1ch nhi\u1EC7m h\u1EEFu h\u1EA1n",domain:"business"},{code:"DN-005",name:"Th\u1EE7 t\u1EE5c \u0111\u0103ng k\xFD th\xE0nh l\u1EADp Doanh nghi\u1EC7p t\u01B0 nh\xE2n",domain:"business"},{code:"DN-006",name:"Th\u1EE7 t\u1EE5c thu\xEA nh\xE0/m\u1EB7t b\u1EB1ng l\xE0m Tr\u1EE5 s\u1EDF ch\xEDnh doanh nghi\u1EC7p",domain:"business"},{code:"DN-007",name:"Th\u1EE7 t\u1EE5c \u0111\u0103ng k\xFD thu\u1EBF, khai thu\u1EBF ban \u0111\u1EA7u",domain:"business"},{code:"DN-008",name:"Th\u1EE7 t\u1EE5c \u0111\u0103ng k\xFD th\xE0nh l\u1EADp C\xF4ng ty H\u1EE3p danh",domain:"business"},{code:"DN-009",name:"Th\u1EE7 t\u1EE5c \u0111\u0103ng k\xFD gi\u1EA3i th\u1EC3 doanh nghi\u1EC7p",domain:"business"},{code:"DN-010",name:"Th\u1EE7 t\u1EE5c th\xF4ng b\xE1o t\u1EA1m ng\u1EEBng / C\u1EA5p \u0111\u1ED5i th\xF4ng tin \u0110KDN",domain:"business"},{code:"DN-011",name:"Th\u1EE7 t\u1EE5c \u0111\u0103ng k\xFD thay \u0111\u1ED5i n\u1ED9i dung \u0110\u0103ng k\xFD doanh nghi\u1EC7p",domain:"business"},{code:"DN-012",name:"K\xEA khai thu\u1EBF gi\xE1 tr\u1ECB gia t\u0103ng theo ph\u01B0\u01A1ng ph\xE1p kh\u1EA5u tr\u1EEB (M\u1EABu 01/GTGT)",domain:"business"},{code:"HTX-001",name:"\u0110\u0103ng k\xFD chi nh\xE1nh, v\u0103n ph\xF2ng \u0111\u1EA1i di\u1EC7n ho\u1EB7c \u0111\u1ECBa \u0111i\u1EC3m kinh doanh c\u1EE7a h\u1EE3p t\xE1c x\xE3",domain:"business"},{code:"BHXH-001",name:"\u1EE6y quy\u1EC1n th\u1EF1c hi\u1EC7n th\u1EE7 t\u1EE5c b\u1EA3o hi\u1EC3m x\xE3 h\u1ED9i (M\u1EABu 13-HSB)",domain:"business"},{code:"DD-001",name:"\u0110\u0103ng k\xFD bi\u1EBFn \u0111\u1ED9ng quy\u1EC1n s\u1EED d\u1EE5ng \u0111\u1EA5t do chuy\u1EC3n nh\u01B0\u1EE3ng",domain:"land"},{code:"DD-002",name:"C\u1EA5p \u0111\u1ED5i Gi\u1EA5y ch\u1EE9ng nh\u1EADn quy\u1EC1n s\u1EED d\u1EE5ng \u0111\u1EA5t",domain:"land"},{code:"DD-003",name:"T\xE1ch th\u1EEDa ho\u1EB7c h\u1EE3p th\u1EEDa \u0111\u1EA5t",domain:"land"},{code:"DD-004",name:"Th\u1EE7 t\u1EE5c \u0111\u0103ng k\xFD \u0111\u1EA5t \u0111ai, c\u1EA5p Gi\u1EA5y ch\u1EE9ng nh\u1EADn l\u1EA7n \u0111\u1EA7u",domain:"land"},{code:"DD-005",name:"Th\u1EE7 t\u1EE5c c\u1EA5p l\u1EA1i Gi\u1EA5y ch\u1EE9ng nh\u1EADn do b\u1ECB m\u1EA5t",domain:"land"},{code:"DD-006",name:"Th\u1EE7 t\u1EE5c \u0111\u0103ng k\xFD bi\u1EBFn \u0111\u1ED9ng do t\u1EB7ng cho, th\u1EEBa k\u1EBF quy\u1EC1n s\u1EED d\u1EE5ng \u0111\u1EA5t, nh\xE0 \u1EDF",domain:"land"},{code:"DD-007",name:"Th\u1EE7 t\u1EE5c \u0111\xEDnh ch\xEDnh Gi\u1EA5y ch\u1EE9ng nh\u1EADn \u0111\xE3 c\u1EA5p do sai s\xF3t th\xF4ng tin",domain:"land"},{code:"DD-008",name:"Th\u1EE7 t\u1EE5c chuy\u1EC3n m\u1EE5c \u0111\xEDch s\u1EED d\u1EE5ng \u0111\u1EA5t",domain:"land"},{code:"DD-009",name:"Th\u1EE7 t\u1EE5c gia h\u1EA1n th\u1EDDi h\u1EA1n s\u1EED d\u1EE5ng \u0111\u1EA5t",domain:"land"},{code:"DD-010",name:"Th\u1EE7 t\u1EE5c \u0111\u0103ng k\xFD th\u1EBF ch\u1EA5p quy\u1EC1n s\u1EED d\u1EE5ng \u0111\u1EA5t, t\xE0i s\u1EA3n g\u1EAFn li\u1EC1n v\u1EDBi \u0111\u1EA5t",domain:"land"},{code:"DD-011",name:"Th\u1EE7 t\u1EE5c x\xF3a \u0111\u0103ng k\xFD th\u1EBF ch\u1EA5p quy\u1EC1n s\u1EED d\u1EE5ng \u0111\u1EA5t (Gi\u1EA3i ch\u1EA5p S\u1ED5 \u0111\u1ECF)",domain:"land"},{code:"DD-012",name:"Th\u1EE7 t\u1EE5c cung c\u1EA5p th\xF4ng tin, d\u1EEF li\u1EC7u \u0111\u1EA5t \u0111ai, tr\xEDch l\u1EE5c b\u1EA3n \u0111\u1ED3 \u0111\u1ECBa ch\xEDnh",domain:"land"},{code:"DD-013",name:"Giao \u0111\u1EA5t, thu\xEA \u0111\u1EA5t, chuy\u1EC3n m\u1EE5c \u0111\xEDch s\u1EED d\u1EE5ng \u0111\u1EA5t",domain:"land"},{code:"DD-014",name:"H\xF2a gi\u1EA3i tranh ch\u1EA5p \u0111\u1EA5t \u0111ai",domain:"land"},{code:"DD-015",name:"Y\xEAu c\u1EA7u \u0111o \u0111\u1EA1c \u0111\u1ECBa ch\xEDnh, t\xE1ch th\u1EEDa ph\u1EE5c v\u1EE5 \u0111\u0103ng k\xFD \u0111\u1EA5t \u0111ai",domain:"land"},{code:"DD-016",name:"X\xE1c nh\u1EADn l\u1EA1i th\u1EDDi h\u1EA1n s\u1EED d\u1EE5ng \u0111\u1EA5t n\xF4ng nghi\u1EC7p c\u1EE7a h\u1ED9 gia \u0111\xECnh, c\xE1 nh\xE2n",domain:"land"},{code:"DD-017",name:"Chuy\u1EC3n h\xECnh th\u1EE9c giao \u0111\u1EA5t, cho thu\xEA \u0111\u1EA5t",domain:"land"},{code:"DD-018",name:"Th\u1EE7 t\u1EE5c c\u1EA5p Gi\u1EA5y ph\xE9p x\xE2y d\u1EF1ng m\u1EDBi \u0111\u1ED1i v\u1EDBi nh\xE0 \u1EDF ri\xEAng l\u1EBB",domain:"land"},{code:"DD-019",name:"Th\u1EE7 t\u1EE5c c\u1EA5p Gi\u1EA5y ph\xE9p s\u1EEDa ch\u1EEFa, c\u1EA3i t\u1EA1o c\xF4ng tr\xECnh nh\xE0 \u1EDF ri\xEAng l\u1EBB",domain:"land"},{code:"DD-020",name:"38. M\u1EABu bi\xEAn b\u1EA3n nghi\u1EC7m thu c\xF4ng vi\u1EC7c x\xE2y d\u1EF1ng",domain:"land"},{code:"DD-021",name:"37.M\u1EABu \u0111\u01A1n Gi\u1EA5y ph\xE9p s\u1EEDa ch\u1EEFa, c\u1EA3i t\u1EA1o c\xF4ng tr\xECnh",domain:"land"},{code:"DD-022",name:"Ph\u01B0\u01A1ng \xE1n s\u1EED d\u1EE5ng t\u1EA7ng \u0111\u1EA5t m\u1EB7t",domain:"land"}],ht=[],Ht=[],vt=[...$t],Vo=N,xt=N,Ye="",pt={pdf:"shrink-0 h-10 px-space-md flex items-center gap-space-xs rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-all shadow-[0_2px_8px_rgba(185,28,28,0.25)]",word:"shrink-0 h-10 px-space-md flex items-center gap-space-xs rounded-xl bg-blue-700 text-white font-label-lg text-label-lg hover:bg-blue-800 transition-all shadow-[0_2px_8px_rgba(29,78,216,0.25)]",create:"shrink-0 h-10 px-space-md flex items-center gap-space-xs rounded-xl border border-primary text-primary bg-white font-label-lg text-label-lg hover:bg-primary/10 transition-all"};function We(e){return String(e||"").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase()}function qo(e){return!e||e<=0?"\u2014":e>=1024*1024?`${(e/1024/1024).toFixed(1)} MB`:`${Math.max(1,Math.round(e/1024))} KB`}function qt(e,a){return`${Ye}/api/procedures/templates/${encodeURIComponent(e)}/file?download=${a?"true":"false"}`}function $o(e){return`${Ye}/api/procedures/templates/by-procedure/${encodeURIComponent(e)}/word`}function Ho(e){return`${Ye}/api/procedures/templates/by-procedure/${encodeURIComponent(e)}/pdf`}function Xo(e){let a=new Map;return e.forEach(o=>{let n=(o.name||"").replace(/\s*\((?:Bản\s*)?(?:Word|PDF|DOCX|gốc)\)/gi,"").replace(/\s*\(PDF\)/gi,"").trim(),i=(o.procedure_code||"").trim().toUpperCase(),u=(o.domain||"business").toLowerCase(),d=`${u}_${i}_${n.toLowerCase()}`;a.has(d)||a.set(d,{key:d,name:n,procedure_code:i,procedure_name:o.procedure_name||n,domain:u,domain_label:o.domain_label||(u==="land"?"\u0110\u1EA5t \u0111ai & B\u1EA5t \u0111\u1ED9ng s\u1EA3n":"Doanh nghi\u1EC7p & H\u1ED9 kinh doanh"),wordItem:null,pdfItem:null});let s=a.get(d),S=(o.format||"").toUpperCase();S==="PDF"?s.pdfItem=o:(S==="DOCX"||S==="DOC")&&(!s.wordItem||S==="DOCX")&&(s.wordItem=o)}),Array.from(a.values())}function Ke(){if(!W)return;let e=xe?xe.value:N,a=vt.filter(n=>e===N||n.domain===e);a.sort((n,i)=>n.code.localeCompare(i.code)),W.innerHTML="";let o=document.createElement("option");o.value=N,o.textContent=e===N?"T\u1EA5t c\u1EA3 th\u1EE7 t\u1EE5c chi ti\u1EBFt":`T\u1EA5t c\u1EA3 th\u1EE7 t\u1EE5c ${e==="land"?"\u0110\u1EA5t \u0111ai":"Doanh nghi\u1EC7p"}`,W.appendChild(o),a.forEach(n=>{let i=document.createElement("option");i.value=n.code,i.textContent=`[${n.code}] ${n.name}`,n.code===xt&&(i.selected=!0),W.appendChild(i)})}function gt(e,a,o,n,i){let u=document.createElement("a");if(u.className=n,u.href=o,u.target="_blank",u.rel="noopener",u.title=i,u.innerHTML=`<span class="material-symbols-outlined text-title-sm" aria-hidden="true">${a}</span>`,e){let d=document.createElement("span");d.textContent=e,u.appendChild(d)}else u.setAttribute("aria-label",i);return u}function zo(e){let a=document.createElement("li");a.className="bg-surface-container-lowest rounded-xl shadow-[0_2px_12px_rgba(28,25,23,0.06)] p-space-md flex flex-col md:flex-row md:items-center justify-between gap-space-md border border-outline/10 hover:border-primary/40 transition-all";let o=document.createElement("div");o.className="flex items-start gap-space-md min-w-0 flex-1";let n=document.createElement("div");n.className="w-12 h-12 shrink-0 rounded-xl flex flex-col items-center justify-center font-bold bg-blue-50 text-blue-700 ring-1 ring-blue-200",n.innerHTML='<span class="material-symbols-outlined text-2xl" aria-hidden="true">description</span>';let i=document.createElement("span");i.className="font-label-sm text-[10px] tracking-wider uppercase font-bold leading-none mt-0.5 text-blue-900",i.textContent="DOCX",n.appendChild(i);let u=document.createElement("div");u.className="flex-1 min-w-0 flex flex-col gap-1.5";let d=document.createElement("h2");d.className="font-title-sm text-title-sm text-on-surface font-semibold leading-snug",d.textContent=e.name;let s=document.createElement("div");if(s.className="flex flex-wrap items-center gap-2",e.procedure_code){let v=document.createElement("span");v.className="px-2 py-0.5 rounded-md bg-primary-fixed text-primary font-label-md text-xs font-semibold",v.textContent=e.procedure_code,s.appendChild(v)}let S=document.createElement("span");S.className="px-2 py-0.5 rounded-md bg-secondary-fixed text-on-secondary-fixed-variant font-label-md text-xs font-medium",S.textContent=e.domain_label;let b=e.wordItem&&e.wordItem.size||e.pdfItem&&e.pdfItem.size||0;if(b>0){let v=document.createElement("span");v.className="font-label-md text-xs text-on-surface-variant font-medium",v.textContent=qo(b),s.appendChild(v)}if(s.appendChild(S),e.procedure_name&&e.procedure_name!==e.name){let v=document.createElement("p");v.className="font-body-sm text-xs text-on-surface-variant truncate",v.title=e.procedure_name,v.textContent=`Th\u1EE7 t\u1EE5c: ${e.procedure_name}`,u.append(d,v,s)}else u.append(d,s);o.append(n,u),a.appendChild(o);let C=document.createElement("div");C.className="flex items-center gap-2 shrink-0 self-end md:self-center";let T=e.pdfItem?qt(e.pdfItem.id,!1):Ho(e.procedure_code);C.append(gt("Xem PDF","visibility",T,pt.pdf,`Xem tr\u01B0\u1EDBc b\u1EA3n PDF c\u1EE7a ${e.name}`));let L=e.wordItem?qt(e.wordItem.id,!0):$o(e.procedure_code);if(C.append(gt("T\u1EA3i file Word (.docx)","download",L,pt.word,`T\u1EA3i v\u1EC1 file Word (.docx) c\u1EE7a ${e.name}`)),e.procedure_code){let v=gt("T\u1EA1o h\u1ED3 s\u01A1","edit_document",`/application-submission?procedure=${encodeURIComponent(e.procedure_code)}&templateName=${encodeURIComponent(e.name)}`,pt.create,`T\u1EA1o h\u1ED3 s\u01A1 tr\u1EF1c tuy\u1EBFn cho ${e.name}`);v.removeAttribute("target"),v.removeAttribute("rel"),C.append(v)}let y=document.createElement("button");return y.type="button",y.className="rui-link text-on-surface-variant",y.textContent="B\xE1o m\u1EABu l\u1ED7i",y.setAttribute("aria-label",`B\xE1o m\u1EABu l\u1ED7i: ${e.name}`),Object.assign(y.dataset,{report:"ticket",reportCategory:"PROCEDURE",reportReasons:"PRO_FORM_TEMPLATE_WRONG,PRO_MISSING_FIELD",reportTargetType:"form_template",reportTargetId:String(e.wordItem?.id||e.pdfItem?.id||e.procedure_code||e.name)}),C.append(y),a.appendChild(C),a}var ue=[],Me=0,Wo=12,ee=null;function jo(){return ee||!ve?.parentElement||(ee=document.createElement("button"),ee.type="button",ee.id="form-load-more",ee.className="hidden mx-auto mt-space-md h-11 px-space-lg rounded-xl border border-primary/40 bg-surface-container-lowest text-primary font-title-sm text-title-sm hover:bg-primary/5 transition-colors",ee.addEventListener("click",()=>Xt()),ve.insertAdjacentElement("afterend",ee)),ee}function Xt(){let e=ue.slice(Me,Me+Wo);if(e.length){let o=document.createDocumentFragment();e.forEach(n=>o.append(zo(n))),ve.append(o),Me+=e.length}let a=jo();if(a){let o=ue.length-Me;a.classList.toggle("hidden",o<=0),o>0&&(a.textContent=`Xem th\xEAm bi\u1EC3u m\u1EABu (c\xF2n ${o})`)}}function Je(){let e=We(je?je.value.trim():""),a=xe?xe.value:N,o=W?W.value:N;if(ue=Ht.filter(n=>{if(a!==N&&n.domain!==a||o!==N&&n.procedure_code!==o)return!1;if(e){let i=We(n.name).includes(e),u=We(n.procedure_name).includes(e),d=We(n.procedure_code).includes(e);if(!i&&!u&&!d)return!1}return!0}),Me=0,ve.replaceChildren(),Xt(),o!==N){let n=vt.find(u=>u.code===o),i=n?n.name:o;de.innerHTML=`<span class="font-semibold text-primary">Th\u1EE7 t\u1EE5c [${o}]: ${i}</span> \u2014 Hi\u1EC3n th\u1ECB ${ue.length} bi\u1EC3u m\u1EABu`}else if(a!==N){let n=a==="land"?"\u0110\u1EA5t \u0111ai & B\u1EA5t \u0111\u1ED9ng s\u1EA3n":"Doanh nghi\u1EC7p & H\u1ED9 kinh doanh";de.innerHTML=`<span class="font-semibold text-primary">L\u0129nh v\u1EF1c: ${n}</span> \u2014 Hi\u1EC3n th\u1ECB ${ue.length} bi\u1EC3u m\u1EABu`}else de.textContent=`Hi\u1EC3n th\u1ECB ${ue.length} bi\u1EC3u m\u1EABu`;Re.textContent="Kh\xF4ng t\xECm th\u1EA5y m\u1EABu \u0111\u01A1n ph\xF9 h\u1EE3p v\u1EDBi l\u1EF1a ch\u1ECDn c\u1EE7a b\u1EA1n.",Re.classList.toggle("hidden",ue.length>0)}function Ko(e){de&&(de.textContent=""),ve&&ve.replaceChildren(),Re&&(Re.textContent=e?.code==="backend/unreachable"?"Kh\xF4ng k\u1EBFt n\u1ED1i \u0111\u01B0\u1EE3c m\xE1y ch\u1EE7 Backend. Vui l\xF2ng ki\u1EC3m tra Procedure Service \u0111ang ch\u1EA1y tr\xEAn c\u1ED5ng 8080 r\u1ED3i t\u1EA3i l\u1EA1i trang.":e?.backendMessage||"Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c danh s\xE1ch m\u1EABu \u0111\u01A1n. Vui l\xF2ng th\u1EED l\u1EA1i sau.",Re.classList.remove("hidden"))}async function Yo(){de&&(de.textContent="\u0110ang t\u1EA3i danh s\xE1ch m\u1EABu \u0111\u01A1n v\xE0 th\u1EE7 t\u1EE5c chi ti\u1EBFt...");try{let[e,a,o]=await Promise.all([Go(),Uo(),Bo("all").catch(()=>[])]);Ye=e,ht=a.items||[],Ht=Xo(ht);let n=new Map;$t.forEach(i=>n.set(i.code,i)),Array.isArray(o)&&o.forEach(i=>{i&&i.code&&n.set(i.code,i)}),ht.forEach(i=>{i.procedure_code&&!n.has(i.procedure_code)&&n.set(i.procedure_code,{code:i.procedure_code,name:i.procedure_name||i.name,domain:i.domain})}),vt=Array.from(n.values()),Ke(),Je()}catch(e){Ke(),Ko(e)}}xe&&xe.addEventListener("change",e=>{Vo=e.target.value,xt=N,W&&(W.value=N),Ke(),Je()});W&&W.addEventListener("change",e=>{xt=e.target.value,Je()});je&&je.addEventListener("input",Je);Ke();Yo();
