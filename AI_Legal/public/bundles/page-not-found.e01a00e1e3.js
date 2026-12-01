(()=>{(()=>{let oe={glitch:.7,degauss:1.6},D={blocks:0,dots:1,characters:2},q={none:0,glitch:1,degauss:2},V=[[".###.","#..##","#.#.#","##..#",".###."],["..#..",".##..","..#..","..#..",".###."],["####.","....#",".###.","#....","#####"],["####.","....#",".###.","....#","####."],["#..#.","#..#.","#####","...#.","...#."],["#####","#....","####.","....#","####."],[".###.","#....","####.","#...#",".###."],["#####","....#","...#.","..#..","..#.."],[".###.","#...#",".###.","#...#",".###."],[".###.","#...#",".####","....#",".###."],[".###.","#...#","#####","#...#","#...#"],["####.","#...#","####.","#...#","####."],[".####","#....","#....","#....",".####"],["####.","#...#","#...#","#...#","####."],["#####","#....","####.","#....","#####"],["#####","#....","####.","#....","#...."],[".....","..#..",".###.","..#..","....."],[".....",".....",".###.",".....","....."],[".#...","..#..","...#.","..#..",".#..."],["....#","...#.","..#..",".#...","#...."],[".....","#.#.#",".###.","#.#.#","....."],[".....","#####",".....","#####","....."],[".....",".....",".....",".....","#####"]].map(o=>o.reduce((p,s,m)=>{let d=p;for(let R=0;R<5;R++)s[R]==="#"&&(d+=2**(m*5+R));return d},0)),de=`#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,ne=`#version 300 es
precision highp float;
precision highp int;

uniform float iTime;
uniform vec2 uGridMul;
uniform float uNoiseAmp;
uniform float uScale;
uniform vec2 uMouse;
uniform float uMouseStrength;
uniform float uUseMouse;
uniform float uPageLoadProgress;
uniform float uUsePageLoadAnimation;
uniform ivec2 uOrigin;
uniform sampler2D uPrev0;
uniform sampler2D uPrev1;
uniform float uDecay;
uniform float uFresh;
uniform float uHover;

layout(location = 0) out vec4 outRings;
layout(location = 1) out vec4 outExtra;

float time;

float noise(vec2 p) {
  return sin(p.x * 10.0) * sin(p.y * (3.0 + sin(time * 0.090909))) + 0.2;
}

mat2 rotate(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, -s, s, c);
}

float fbm(vec2 p) {
  p *= 1.1;
  float f = 0.0;
  float amp = 0.5 * uNoiseAmp;
  mat2 modify0 = rotate(time * 0.02);
  f += amp * noise(p);
  p = modify0 * p * 2.0;
  amp *= 0.454545;
  mat2 modify1 = rotate(time * 0.02);
  f += amp * noise(p);
  p = modify1 * p * 2.0;
  amp *= 0.454545;
  f += amp * noise(p);
  return f;
}

float pattern(vec2 p) {
  vec2 offset1 = vec2(1.0);
  vec2 offset0 = vec2(0.0);
  mat2 rot01 = rotate(0.1 * time);
  mat2 rot1 = rotate(0.1);
  vec2 q = vec2(fbm(p + offset1), fbm(rot01 * p + offset1));
  vec2 r = vec2(fbm(rot1 * q + offset0), fbm(q + offset0));
  return fbm(p + r);
}

void main() {
  time = iTime * 0.333333;
  ivec2 texel = ivec2(gl_FragCoord.xy);
  vec2 grid = uGridMul * 15.0;
  vec2 s = vec2(texel + uOrigin) / grid;
  float intensity = pattern(s * 0.1) * 1.3 - 0.03;
  float lift = 0.0;
  float strike = 0.0;

  if (uUseMouse > 0.5) {
    vec2 mouseWorld = uMouse * uScale;
    float distToMouse = distance(s, mouseWorld);
    float mouseInfluence = exp(-distToMouse * 8.0) * uMouseStrength * 10.0;
    intensity += mouseInfluence;
    float ripple = sin(distToMouse * 20.0 - iTime * 5.0) * 0.1 * mouseInfluence;
    intensity += ripple;
    lift = mouseInfluence;
  }

  if (uUsePageLoadAnimation > 0.5) {
    float cellRandom = fract(sin(dot(s, vec2(12.9898, 78.233))) * 43758.5453);
    float cellDelay = cellRandom * 0.8;
    float cellProgress = clamp((uPageLoadProgress - cellDelay) / 0.2, 0.0, 1.0);
    float fadeAlpha = smoothstep(0.0, 1.0, cellProgress);
    intensity *= fadeAlpha;
    strike = sin(3.14159265 * cellProgress) * step(0.1, intensity);
  }

  vec4 on0 = step(vec4(0.1), intensity - vec4(0.0, 1.0, 2.0, 4.0) * 0.0625);
  vec2 on1 = step(vec2(0.1), intensity - vec2(5.0, 8.0) * 0.0625);
  float level = clamp((intensity - 0.1) / 0.6, 0.0, 1.0);
  float heat = max(clamp(lift / 3.0, 0.0, 1.0) * uHover, strike);

  vec4 prev0 = texelFetch(uPrev0, texel, 0) * (1.0 - uFresh);
  vec4 prev1 = texelFetch(uPrev1, texel, 0) * (1.0 - uFresh);
  vec4 fade0 = max(prev0 * uDecay - 1.0 / 255.0, 0.0);
  vec4 fade1 = max(prev1 * uDecay - 1.0 / 255.0, 0.0);

  outRings = max(on0, fade0);
  outExtra = vec4(max(on1, fade1.xy), max(level, fade1.z), max(heat, fade1.w));
}`,ae=`#version 300 es
precision highp float;
precision highp int;

uniform float iTime;
uniform vec3 iResolution;
uniform float uScale;
uniform vec2 uGridMul;
uniform float uDigitSize;
uniform float uScanlineIntensity;
uniform float uGlitchAmount;
uniform float uFlickerAmount;
uniform float uChromaticAberration;
uniform float uDither;
uniform float uCurvature;
uniform vec3 uTint;
uniform float uBrightness;
uniform float uLightMode;
uniform sampler2D uRings0;
uniform sampler2D uRings1;
uniform ivec2 uOrigin;
uniform ivec2 uCellCount;
uniform int uGlyphs;
uniform float uGlow;
uniform float uScramble;
uniform float uMouseGlow;
uniform float uVignette;
uniform vec4 uClicks[4];
uniform int uClickMode;
uniform float uClickSeconds;
uniform float uClock;

out vec4 outColor;

${`const uint FONT[${V.length}] = uint[${V.length}](${V.map(o=>`${o}u`).join(", ")});`}

float time;
float clickTear;
float clickSplit;
float pixelHeat;

float hash21(vec2 p) {
  p = fract(p * 234.56);
  p += dot(p, p + 34.56);
  return fract(p.x * p.y);
}

float hashCell(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

ivec2 cellTexel(vec2 cell) {
  return clamp(ivec2(cell) - uOrigin, ivec2(0), uCellCount - 1);
}

float ringValue(float n, vec4 r0, vec4 r1) {
  if (n < 0.5) return r0.x;
  if (n < 1.5) return r0.y;
  if (n < 2.5) return r0.z;
  if (n < 4.5) return r0.w;
  if (n < 5.5) return r1.x;
  return r1.y;
}

float digit(vec2 p) {
  vec2 grid = uGridMul * 15.0;
  vec2 cell = floor(p * grid);
  ivec2 texel = cellTexel(cell);
  vec4 r0 = texelFetch(uRings0, texel, 0);
  vec4 r1 = texelFetch(uRings1, texel, 0);
  float boost = 1.0 + r1.w * uMouseGlow * 1.3;
  pixelHeat = max(pixelHeat, r1.w);
  p = fract(p * grid);
  p *= uDigitSize;

  float px5 = p.x * 5.0;
  float py5 = (1.0 - p.y) * 5.0;
  float x = fract(px5);
  float y = fract(py5);
  float i = floor(py5) - 2.0;
  float j = floor(px5) - 2.0;
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);

  if (uGlyphs == 2) {
    float rate = 1.2 + r1.w * uScramble * 18.0;
    float phase = hashCell(cell * 1.37 + 4.1);
    float epoch = floor(iTime * rate + phase * 7.0);
    float pick = hashCell(cell + vec2(epoch * 0.731, epoch * 1.913));
    uint glyph = FONT[int(min(pick * float(FONT.length()), float(FONT.length()) - 1.0))];
    int bit = int(i + 2.0) * 5 + int(j + 2.0);
    float lit = float((glyph >> uint(clamp(bit, 0, 24))) & 1u);
    float glow = max(r0.x, r1.z);
    float shade = 0.35 + 0.65 * r1.z;
    return inside * lit * glow * shade * boost * (0.2 + y * 0.8) * (0.75 + x * 0.25);
  }

  float n = i * i + j * j;
  float on = ringValue(n, r0, r1);
  if (uGlyphs == 1) {
    vec2 d = vec2(x, y) - 0.5;
    float radius = 0.36 + 0.06 * on;
    float edge = fwidth(px5) * 0.75;
    float dot = 1.0 - smoothstep(radius - edge, radius + edge, length(d));
    return inside * on * dot * boost * (0.55 + 0.45 * (1.0 - length(d) / 0.5));
  }
  float brightness = on * (0.2 + y * 0.8) * (0.75 + x * 0.25);
  return inside * brightness * boost;
}

float onOff(float a, float b, float c) {
  return step(c, sin(iTime + a * cos(iTime * b))) * uFlickerAmount;
}

float displace(vec2 look) {
  float y = look.y - mod(iTime * 0.25, 1.0);
  float window = 1.0 / (1.0 + 50.0 * y * y);
  return sin(look.y * 20.0 + iTime) * 0.0125 * onOff(4.0, 2.0, 0.8) * (1.0 + cos(iTime * 60.0)) * window;
}

vec2 getLight(vec2 p) {
  float bar = step(mod(p.y + time * 20.0, 1.0), 0.2) * 0.4 + 1.0;
  bar *= uScanlineIntensity;

  float displacement = displace(p);
  p.x += displacement;

  if (uGlitchAmount != 1.0) {
    float extra = displacement * (uGlitchAmount - 1.0);
    p.x += extra;
  }

  p.x += clickTear;

  float middle = digit(p);

  const float off = 0.002;
  float sum = digit(p + vec2(-off, -off)) + digit(p + vec2(0.0, -off)) + digit(p + vec2(off, -off)) +
              digit(p + vec2(-off, 0.0)) + digit(p + vec2(0.0, 0.0)) + digit(p + vec2(off, 0.0)) +
              digit(p + vec2(-off, off)) + digit(p + vec2(0.0, off)) + digit(p + vec2(off, off));

  return vec2(0.9 * middle, sum * 0.1 * bar);
}

float glowAt(vec2 p) {
  vec2 grid = uGridMul * 15.0;
  vec2 cell = floor(p * grid);
  vec2 cellPx = iResolution.xy / (uScale * grid);
  float sigma = 0.5 * min(cellPx.x, cellPx.y);
  float center = 0.5 * min(1.0, 1.0 / max(uDigitSize, 0.001));
  float total = 0.0;
  for (int oy = -1; oy <= 1; oy++) {
    for (int ox = -1; ox <= 1; ox++) {
      vec2 c = cell + vec2(float(ox), float(oy));
      ivec2 texel = cellTexel(c);
      vec4 r0 = texelFetch(uRings0, texel, 0);
      vec4 r1 = texelFetch(uRings1, texel, 0);
      float emission = uGlyphs == 2
        ? max(r0.x, r1.z) * (0.35 + 0.65 * r1.z) * 0.45
        : (r0.x + 4.0 * (r0.y + r0.z + r0.w + r1.y) + 8.0 * r1.x) / 25.0;
      emission *= 1.0 + r1.w * uMouseGlow * 1.6;
      vec2 d = (p - (c + center) / grid) * iResolution.xy / uScale;
      total += emission * exp(-dot(d, d) / (2.0 * sigma * sigma));
    }
  }
  return total;
}

vec2 barrel(vec2 uv) {
  vec2 c = uv * 2.0 - 1.0;
  float r2 = dot(c, c);
  c *= 1.0 + uCurvature * r2;
  return c * 0.5 + 0.5;
}

void main() {
  time = iTime * 0.333333;
  vec2 uv = gl_FragCoord.xy / iResolution.xy;

  if (uCurvature != 0.0) {
    uv = barrel(uv);
  }

  clickTear = 0.0;
  clickSplit = 0.0;
  if (uClickMode > 0) {
    for (int k = 0; k < 4; k++) {
      vec4 click = uClicks[k];
      if (click.w <= 0.0) continue;
      float age = uClock - click.z;
      if (age < 0.0 || age > uClickSeconds) continue;
      float life = age / uClickSeconds;
      float envelope = (1.0 - life) * (1.0 - life);
      if (uClickMode == 1) {
        float tick = floor(age * 30.0);
        float bands = 14.0 + 26.0 * hashCell(vec2(click.z, tick * 0.37));
        float row = floor(uv.y * bands);
        float pickRow = hashCell(vec2(row + tick * 7.0, click.z * 17.0));
        float torn = step(0.42, pickRow);
        float reach = exp(-abs(uv.y - click.y) * 2.5);
        float shift = (hashCell(vec2(row * 1.7 + tick, click.z)) - 0.5) * 0.22;
        clickTear += shift * torn * envelope * reach;
        clickSplit = max(clickSplit, envelope * reach * (0.4 + 0.6 * torn));
      } else {
        vec2 aspect = vec2(iResolution.x / iResolution.y, 1.0);
        vec2 delta = (uv - click.xy) * aspect;
        float dist = length(delta);
        float front = age * 1.6;
        float band = exp(-pow((dist - front) / 0.18, 2.0));
        float wave = sin((dist - front) * 40.0) * band;
        uv += delta / aspect * wave * 0.05 * envelope;
        clickSplit = max(clickSplit, envelope * band);
      }
    }
  }

  vec2 p = uv * uScale;
  pixelHeat = 0.0;
  vec2 lightG = getLight(p);
  float heat = pixelHeat;
  vec2 lightR = lightG;
  vec2 lightB = lightG;

  float split = uChromaticAberration + clickSplit * 6.0;
  if (split != 0.0) {
    vec2 ca = vec2(split) / iResolution.xy;
    lightR = getLight(p + ca);
    lightB = getLight(p - ca);
  }

  if (uGlow > 0.0) {
    float bloom = uGlow * 0.2 * glowAt(p);
    lightR.y += bloom;
    lightG.y += bloom;
    lightB.y += bloom;
  }

  vec3 core = vec3(lightR.x, lightG.x, lightB.x);
  vec3 halo = vec3(lightR.y, lightG.y, lightB.y);
  vec3 raw = core + halo;

  vec3 luma = vec3(0.2126, 0.7152, 0.0722);
  float peak = max(uTint.r, max(uTint.g, uTint.b));
  float phosphor = clamp(uGlow, 0.0, 1.0);
  vec3 vividTint = clamp(mix(vec3(dot(uTint, luma)), uTint, 1.0 + 0.8 * phosphor), 0.0, 1.0);
  vec3 coreTint = mix(uTint, vec3(peak), phosphor * 0.45 * smoothstep(0.45, 0.9, core));
  vec3 col = core * coreTint + halo * vividTint;
  col += (vec3(1.0) - uTint) * min(raw, vec3(1.0)) * heat * uMouseGlow * 0.6;
  col *= uBrightness;

  if (uVignette > 0.0) {
    float edge = 0.04 + 0.22 * uVignette;
    vec2 fade = smoothstep(vec2(0.0), vec2(edge), uv) * smoothstep(vec2(0.0), vec2(edge), 1.0 - uv);
    float mask = fade.x * fade.y;
    mask = mask * mask * (3.0 - 2.0 * mask);
    float keep = mix(1.0, mask, clamp(uVignette * 1.5, 0.0, 1.0));
    col *= keep;
    core *= keep;
    halo *= keep;
  }

  if (uLightMode > 0.5) {
    vec3 luma = vec3(0.2126, 0.7152, 0.0722);
    float lum = dot(uTint, luma);
    float peak = max(uTint.r, max(uTint.g, uTint.b));
    vec3 hue = uTint / max(peak, 0.0001);
    vec3 vivid = clamp(mix(vec3(dot(hue, luma)), hue, 1.6), 0.0, 1.0);
    vivid = clamp(vivid * (0.3 / max(dot(vivid, luma), 0.0001)), 0.0, 1.0);
    vec3 ink = mix(uTint, vivid, smoothstep(0.3, 0.6, lum));
    vec3 cover = (core * 1.15 + halo * 0.4) * uBrightness * (1.0 + heat * uMouseGlow * 0.4);
    if (uDither > 0.0) cover += (hash21(gl_FragCoord.xy) - 0.5) * (uDither * 0.003922);
    cover = clamp(cover, 0.0, 0.94);
    float alpha = max(cover.r, max(cover.g, cover.b));
    outColor = vec4(alpha - cover * (1.0 - ink), alpha);
    return;
  }

  if (uDither > 0.0) {
    float rnd = hash21(gl_FragCoord.xy);
    col += (rnd - 0.5) * (uDither * 0.003922);
  }

  col = clamp(col, 0.0, 1.0);
  outColor = vec4(col, max(col.r, max(col.g, col.b)));
}`,i=(o,p,s)=>Math.min(s,Math.max(p,o)),v=(o,p,s)=>{let m=o.createShader(p);return m?(o.shaderSource(m,s),o.compileShader(m),o.getShaderParameter(m,o.COMPILE_STATUS)?m:(o.deleteShader(m),null)):null},a=(o,p)=>{let s=v(o,o.VERTEX_SHADER,de),m=v(o,o.FRAGMENT_SHADER,p),d=o.createProgram();if(!s||!m||!d)return null;if(o.attachShader(d,s),o.attachShader(d,m),o.linkProgram(d),o.deleteShader(s),o.deleteShader(m),!o.getProgramParameter(d,o.LINK_STATUS))return o.deleteProgram(d),null;let R={},I=o.getProgramParameter(d,o.ACTIVE_UNIFORMS);for(let L=0;L<I;L++){let K=o.getActiveUniform(d,L);if(!K)continue;let w=K.name.replace(/\[0\]$/,"");R[w]=o.getUniformLocation(d,w)}return{program:d,uniforms:R}},h=o=>{let p=String(o||"#ffffff").replace("#","").trim();(p.length===3||p.length===4)&&(p=p.slice(0,3).split("").map(m=>m+m).join(""));let s=parseInt(p.slice(0,6),16);return Number.isNaN(s)?[1,1,1]:[(s>>16&255)/255,(s>>8&255)/255,(s&255)/255]};function O(o,{scale:p=1,gridMul:s=[2,1],digitSize:m=1.5,timeScale:d=.3,pause:R=!1,scanlineIntensity:I=.3,glitchAmount:L=1,flickerAmount:K=1,noiseAmp:w=1,chromaticAberration:B=0,dither:X=0,curvature:Y=.2,tint:x="#ffffff",mouseReact:W=!0,mouseStrength:j=.2,pageLoadAnimation:u=!0,brightness:pe=1,glyphs:re="blocks",glow:me=.5,persistence:Me=.5,scramble:y=.5,mouseGlow:k=.6,vignette:S=.25,clickEffect:A="glitch",variation:P,lightMode:le=!1,dpr:c}={}){let r=document.createElement("canvas");r.className="faulty-terminal-canvas",r.setAttribute("aria-hidden","true"),o.append(r);let T={scale:Math.max(.05,p),gridX:Math.max(.1,(s?.[0]??2)*15),gridY:Math.max(.1,(s?.[1]??1)*15),digitSize:m,timeScale:d,pause:R,scanlineIntensity:I,glitchAmount:L,flickerAmount:K,noiseAmp:w,chromaticAberration:B,dither:typeof X=="boolean"?X?1:0:X,curvature:Y,tint:x,mouseReact:W,mouseStrength:j,pageLoadAnimation:u,brightness:pe,glyphs:D[re]??0,glow:i(me,0,3),persistence:i(Me,0,1),scramble:i(y,0,1),mouseGlow:i(k,0,1),vignette:i(S,0,1),clickEffect:q[A]??0,clickSeconds:oe[A]??1,variation:P,lightMode:le,dpr:c},e=r?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!o||!r||!e)return;let $=a(e,ne),G=a(e,ae);if(!$||!G)return;let n=$.uniforms,l=G.uniforms,C=e.createVertexArray(),ge=()=>{let t=e.createTexture();return e.bindTexture(e.TEXTURE_2D,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,1,1,0,e.RGBA,e.UNSIGNED_BYTE,null),t},N=[0,1].map(()=>{let t=ge(),f=ge(),g=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,g),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT1,e.TEXTURE_2D,f,0),{rings:t,extra:f,framebuffer:g}});e.bindFramebuffer(e.FRAMEBUFFER,null);let _=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,b={width:1,height:1,ratio:1,columns:1},M={x:0,y:0,w:1,h:1,key:""},E={x:.5,y:.5,inside:!1},U={x:.5,y:.5},H=new Float32Array(16),ve=0,J=0,he=0,ce=0,Z=!0,Ee=T.variation,xe=(typeof Ee=="number"?Ee*10:Math.random()*100)*T.timeScale,se=T.pageLoadAnimation&&!_?0:1,ke=0,Ae=0,Re=!0,Se=0,Fe=t=>{let f=1+Math.max(0,t.curvature)*2,g=.5-.5*f,F=.5+.5*f,Q=.06*Math.max(1,Math.abs(t.glitchAmount))*Math.max(1,Math.abs(t.flickerAmount))+.2,ee=t.gridX*b.columns,be=Math.floor((g*t.scale-Q)*ee)-2,te=Math.floor((F*t.scale+Q)*ee)+2,z=Math.floor((g*t.scale-Q)*t.gridY)-2,Ge=Math.floor((F*t.scale+Q)*t.gridY)+2,Oe=`${be}:${te}:${z}:${Ge}`;if(Oe!==M.key){M.key=Oe,M.x=be,M.y=z,M.w=Math.max(1,Math.min(4096,te-be+1)),M.h=Math.max(1,Math.min(4096,Ge-z+1));for(let Ne of N)for(let $e of[Ne.rings,Ne.extra])e.bindTexture(e.TEXTURE_2D,$e),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,M.w,M.h,0,e.RGBA,e.UNSIGNED_BYTE,null);Z=!0}},_e=(t,f)=>{let g=N[ce],F=N[1-ce];e.bindFramebuffer(e.FRAMEBUFFER,F.framebuffer),e.drawBuffers([e.COLOR_ATTACHMENT0,e.COLOR_ATTACHMENT1]),e.viewport(0,0,M.w,M.h),e.disable(e.BLEND),e.useProgram($.program),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,g.rings),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,g.extra),e.uniform1i(n.uPrev0,0),e.uniform1i(n.uPrev1,1),e.uniform1f(n.iTime,xe),e.uniform2f(n.uGridMul,t.gridX*b.columns/15,t.gridY/15),e.uniform1f(n.uNoiseAmp,t.noiseAmp),e.uniform1f(n.uScale,t.scale),e.uniform2f(n.uMouse,U.x,U.y),e.uniform1f(n.uMouseStrength,t.mouseStrength),e.uniform1f(n.uUseMouse,t.mouseReact?1:0),e.uniform1f(n.uPageLoadProgress,se),e.uniform1f(n.uUsePageLoadAnimation,t.pageLoadAnimation?1:0),e.uniform2i(n.uOrigin,M.x,M.y),e.uniform1f(n.uDecay,f),e.uniform1f(n.uFresh,Z?1:0),e.uniform1f(n.uHover,he),e.bindVertexArray(C),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),ce=1-ce,Z=!1},Le=()=>{let t=T,f=N[ce];e.viewport(0,0,r.width,r.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.useProgram(G.program),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,f.rings),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,f.extra),e.uniform1i(l.uRings0,0),e.uniform1i(l.uRings1,1),e.uniform1f(l.iTime,xe),e.uniform3f(l.iResolution,r.width,r.height,r.width/r.height),e.uniform1f(l.uScale,t.scale),e.uniform2f(l.uGridMul,t.gridX*b.columns/15,t.gridY/15),e.uniform1f(l.uDigitSize,t.digitSize),e.uniform1f(l.uScanlineIntensity,t.scanlineIntensity),e.uniform1f(l.uGlitchAmount,_?0:t.glitchAmount),e.uniform1f(l.uFlickerAmount,_?0:t.flickerAmount),e.uniform1f(l.uChromaticAberration,t.chromaticAberration),e.uniform1f(l.uDither,t.dither),e.uniform1f(l.uCurvature,t.curvature),e.uniform3fv(l.uTint,h(t.tint)),e.uniform1f(l.uBrightness,t.brightness),e.uniform1f(l.uLightMode,t.lightMode?1:0),e.uniform2i(l.uOrigin,M.x,M.y),e.uniform2i(l.uCellCount,M.w,M.h),e.uniform1i(l.uGlyphs,t.glyphs),e.uniform1f(l.uGlow,t.glow),e.uniform1f(l.uScramble,t.scramble),e.uniform1f(l.uMouseGlow,t.mouseGlow),e.uniform1f(l.uVignette,t.vignette),e.uniform4fv(l.uClicks,H),e.uniform1i(l.uClickMode,t.clickEffect),e.uniform1f(l.uClickSeconds,t.clickSeconds),e.uniform1f(l.uClock,J),e.bindVertexArray(C),e.drawArrays(e.TRIANGLES,0,3),e.bindVertexArray(null)},Pe=()=>{let t=T;b.width=Math.max(1,o.clientWidth),b.height=Math.max(1,o.clientHeight),b.ratio=Math.min(t.dpr||window.devicePixelRatio||1,2),b.columns=Math.min(1,b.width/b.height/1.5),r.width=Math.max(1,Math.round(b.width*b.ratio)),r.height=Math.max(1,Math.round(b.height*b.ratio)),Fe(t),_e(t,0),Le(),ye()},De=t=>{if(ke=0,!Re||document.hidden)return;let f=T,g=Ae?i((t-Ae)/1e3,.001,1/20):1/60;Ae=t,J+=g,!f.pause&&!_&&(xe+=g*f.timeScale);let F=E.inside?E.x:.5,Q=E.inside?E.y:.5,ee=1-Math.exp(-g/(E.inside?.19988:.6));U.x+=(F-U.x)*ee,U.y+=(Q-U.y)*ee,he+=((E.inside?1:0)-he)*(1-Math.exp(-g/.35));for(let z=0;z<4;z++)H[z*4+3]>0&&J-H[z*4+2]>f.clickSeconds&&(H[z*4+3]=0);Fe(f);let be=f.persistence>0?Math.exp(-g/(.08+f.persistence*1.4)):0;_e(f,be),Le(),se<1&&(se=Math.min(1,se+g/2));let te=!(f.pause||_)||se<1;te=te||Math.abs(F-U.x)+Math.abs(Q-U.y)>1e-4,te=te||Math.abs((E.inside?1:0)-he)>.001;for(let z=0;z<4;z++)te=te||H[z*4+3]>0;Se=te?0:Se+g,Se<2.5&&(ke=requestAnimationFrame(De))};function ye(){Se=0,!ke&&Re&&!document.hidden&&(Ae=0,ke=requestAnimationFrame(De))}let Ie=t=>{let f=o.getBoundingClientRect(),g=(t.clientX-f.left)/Math.max(f.width,1),F=1-(t.clientY-f.top)/Math.max(f.height,1);return{x:g,y:F,inside:g>=0&&g<=1&&F>=0&&F<=1}},Ue=t=>{let{x:f,y:g,inside:F}=Ie(t),Q=E.inside;E.inside=F,F&&(E.x=f,E.y=g),(F||Q)&&ye()},ze=t=>{let f=T,{x:g,y:F,inside:Q}=Ie(t);if(!Q||_||!f.clickEffect)return;let ee=ve*4;H[ee]=g,H[ee+1]=F,H[ee+2]=J,H[ee+3]=1,ve=(ve+1)%4,ye()},Be=()=>{E.inside=!1,ye()},Xe=()=>ye();new ResizeObserver(Pe).observe(o),new IntersectionObserver(t=>{Re=t.some(f=>f.isIntersecting),Re&&ye()}).observe(o),window.addEventListener("pointermove",Ue,{passive:!0}),window.addEventListener("pointerdown",ze,{passive:!0}),document.documentElement.addEventListener("pointerleave",Be),document.addEventListener("visibilitychange",Xe),Pe()}document.querySelectorAll("[data-faulty-terminal]").forEach(o=>{o.classList.add("faulty-terminal-container"),O(o,{tint:"#b91c1c",glyphs:"dots",scale:1.5,digitSize:1.4,timeScale:.18,brightness:.5,glow:.45,persistence:.5,scanlineIntensity:.15,glitchAmount:.6,flickerAmount:.6,mouseStrength:.15,mouseGlow:.35,curvature:0,vignette:.6,clickEffect:"none"})})})();(()=>{let ue=window.matchMedia("(prefers-reduced-motion: reduce)").matches,oe=(D,{baseIntensity:q=.1,hoverIntensity:ie=.4,fuzzRange:V=14,fps:de=60,intro:Te=!0,introDuration:ne=1200,fontWeight:fe}={})=>{let ae=D.textContent.trim();if(!ae)return;let i=document.createElement("canvas");i.className="fuzzy-text",i.setAttribute("aria-hidden","true");let v=i.getContext("2d"),a=document.createElement("canvas"),h=a.getContext("2d");if(!v||!h)return;let O=V+8,o=5,p=!1,s=!0,m=0,d=0,R=!1,I=ue?0:q,L=1,K=-1,w=1,B=16,X=new Int32Array(1),Y={left:0,ascent:0,width:0,cssWidth:0,cssHeight:0},x={start:0,done:!Te||ue},W=()=>getComputedStyle(D),j=()=>`${fe||W().fontWeight} ${B}px ${W().fontFamily}`,u=()=>{w=Math.min(window.devicePixelRatio||1,2),B=parseFloat(W().fontSize)||16,h.setTransform(1,0,0,1,0,0),h.font=j();let y=h.measureText(ae),k=y.actualBoundingBoxLeft??0,S=Math.max(1,Math.ceil(k+(y.actualBoundingBoxRight??y.width))),A=y.actualBoundingBoxAscent??B,P=Math.max(1,Math.ceil(A+(y.actualBoundingBoxDescent??B*.2)));Y={left:k,ascent:A,width:S,cssWidth:S+o*2+O*2,cssHeight:P},a.width=Math.ceil((S+o*2)*w),a.height=Math.ceil(P*w),i.width=Math.ceil(Y.cssWidth*w),i.height=a.height,i.style.width=`${Y.cssWidth}px`,i.style.height=`${Y.cssHeight}px`,i.style.marginLeft=i.style.marginRight=`${-(O+o)}px`,X=new Int32Array(a.height+1),h.setTransform(w,0,0,w,0,0),h.clearRect(0,0,a.width,a.height),h.font=j(),h.textBaseline="alphabetic",h.fillStyle=W().color,h.fillText(ae,o+k,A),p=!0,pe()},pe=()=>{let y=Math.max(1,Math.round(L*w)),k=I*V*w,S=Math.round(O*w);if(v.setTransform(1,0,0,1,0,0),v.clearRect(0,0,i.width,i.height),K=I,k<.5){v.drawImage(a,S,0);return}for(let A=0,P=0;A<a.height;A+=y,P+=1){X[P]=Math.round((Math.random()-.5)*k);let le=Math.min(y,a.height-A);v.drawImage(a,0,A,a.width,le,S+X[P],A,a.width,le)}},re=y=>{if(m=0,!s)return;m=requestAnimationFrame(re);let k=1e3/de;if(y-d<k-1)return;d=Math.max(d+k,y-k);let S=ue?0:R?ie:q,A=0;if(!x.done){x.start||(x.start=y);let P=Math.min(1,(y-x.start)/ne),le=Math.pow(1-P,2.5);S+=(2-S)*le,A=le,i.style.opacity=P<.3?(1-Math.pow(1-P/.3,2)).toFixed(3):"",P>=1&&(x.done=!0)}I=S,L=1+3*A*A,!(I===0&&K===0)&&pe()};D.replaceChildren(i),x.done||(i.style.opacity="0"),new IntersectionObserver(([y])=>{s=y.isIntersecting,s&&p&&!m&&(m=requestAnimationFrame(re))}).observe(i),i.addEventListener("pointermove",y=>{let k=i.getBoundingClientRect(),S=y.clientX-k.left;R=p&&S>=O+o&&S<=O+o+Y.width}),i.addEventListener("pointerleave",()=>{R=!1});let me=0;window.addEventListener("resize",()=>{cancelAnimationFrame(me),me=requestAnimationFrame(()=>{p&&(parseFloat(W().fontSize)!==B||Math.min(window.devicePixelRatio||1,2)!==w)&&u()})}),(async()=>{B=parseFloat(W().fontSize)||16;try{await document.fonts?.load(j(),ae)}catch{}u(),s&&!m&&(m=requestAnimationFrame(re))})()};document.querySelectorAll("[data-fuzzy]").forEach(D=>{let q=(ie,V)=>D.dataset[ie]!==void 0?Number(D.dataset[ie]):V;oe(D,{baseIntensity:q("fuzzyBase",.1),hoverIntensity:q("fuzzyHover",.4),fuzzRange:q("fuzzyRange",14)})})})();(()=>{let Ce=["slices","rgb","scan","noise"],ue="#%&@$?<>/\\=+*~^!",oe=[[20,50],[10,60],[15,55],[25,35],[30,40],[40,20],[10,60],[15,55],[25,35],[30,40],[20,50],[10,60],[15,55],[25,35],[30,40],[40,20],[20,50],[10,60],[15,55],[25,35],[30,40]],D=(i,v,a)=>Math.min(a,Math.max(v,i)),q=i=>{let v=D(i,0,1)*(oe.length-1),a=Math.min(oe.length-2,Math.floor(v)),h=v-a,[O,o]=oe[a],[p,s]=oe[a+1];return[O+(p-O)*h,o+(s-o)*h]},ie=(i,v)=>{let a=i/v%2;return a<1?1-a:a-1},V=(i,v)=>{let a=D(i,0,100),h=D(v,0,100);return a+h>=100?[0,100]:[a,h]},de=(i,v)=>{let a=Math.random,h=()=>a()<.5?-1:1;return{until:i+v*(1+Math.floor(a()*3)),aTop:a()*80,aHeight:5+a()*22,bTop:a()*85,bHeight:3+a()*14,ax:h()*(1.3+a()*1.5),bx:h()*(1.1+a()*1.2),ay:(a()-.5)*.5,by:(a()-.5)*.5,skew:h()*(.4+a()*.6),fresh:!0}},Te=i=>70*Math.sqrt(Math.max(.05,i)/.5),ne="slices",fe="hover";function ae(i,v){let a=i.textContent,h=(c,r)=>{let T=document.createElement("span");return T.className=c,T.textContent=a,r&&T.setAttribute("aria-hidden","true"),T};i.replaceChildren(h("glitch__text"),h("glitch__slice glitch__slice--b",!0),h("glitch__slice glitch__slice--a",!0)),i.classList.add("glitch","glitch--slices");let O=i,o=i.closest("a, button, [data-glitch-zone]")||i,p=!!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,s=[],m={},d=new Map,R=0,I=0,L=0,K=!0,w=!1,B=0,X=0,Y=0,x=null,W=1,j=[1,1,0,0],u=(c,r)=>{m[c]!==r&&(m[c]=r,O.style.setProperty(c,r))},pe=()=>{u("--glitch-a-top","0%"),u("--glitch-a-bottom","100%"),u("--glitch-b-top","0%"),u("--glitch-b-bottom","100%"),u("--glitch-a-x","0px"),u("--glitch-a-y","0px"),u("--glitch-b-x","0px"),u("--glitch-b-y","0px"),u("--glitch-a-shadow","none"),u("--glitch-b-shadow","none"),u("--glitch-skew","0deg"),u("--glitch-alpha","1"),u("--glitch-split","0"),d.forEach((c,r)=>s[r].removeAttribute("data-glyph")),d.clear(),x=null},re=c=>!p&&K&&(fe==="always"||fe==="hover"&&w||c<X),me=(c,r,T,e)=>{let $=s[c];!$||$.textContent===" "||($.setAttribute("data-glyph",ue[Math.floor(Math.random()*ue.length)]),$.style.setProperty("--glitch-glyph",e.enableShadows?e.shadowColors[c%2]:"currentColor"),d.set(c,r+T*(1+Math.floor(Math.random()*3))))},Me=(c,r,T)=>{let e=Te(r.speed);if(x&&c>=x.until&&(x=null),!x&&Math.random()<T*T*.35&&(x=de(c,e)),j=[.6+Math.random()*.8,.6+Math.random()*.8,Math.random()*2-1,Math.random()*2-1],W=r.flicker&&Math.random()<.04+.16*T?.45+Math.random()*.35:1,s.length){d.forEach((G,n)=>{c<G||(s[n].removeAttribute("data-glyph"),d.delete(n))});let $=.01+.16*T*T;if(s.forEach((G,n)=>{Math.random()<(d.has(n)?.35:$)&&me(n,c,e,r)}),x?.fresh){let G=Math.floor(Math.random()*s.length),n=2+Math.floor(Math.random()*3);for(let l=0;l<n;l++)me((G+l)%s.length,c,e,r)}}x&&(x.fresh=!1),Y=c+e*(.7+Math.random()*.6)},y=c=>{if(R=0,!re(c)){pe(),I=0;return}let r=v,T=I?Math.min(.1,(c-I)/1e3):0;I=c,L+=T;let $=c<X?1-(c-B)/Math.max(1,X-B)*.55:0,G=Math.max(D(r.intensity,0,1),$);c>=Y&&Me(c,r,G);let n=x&&c<x.until?x:null,l=.4+1.2*G,C=Math.max(0,r.offset),ge=Math.max(.05,r.speed),N=[0,100],_=[0,100],b=0,M=0,E=0,U=0,H=0;if(ne==="slices")N=q(ie(L,3*ge)),_=q(ie(L,2*ge)),b=C*l,E=-C*l,n&&(N=[n.aTop,100-n.aTop-n.aHeight],_=[n.bTop,100-n.bTop-n.bHeight],b=C*l*n.ax,E=C*l*n.bx,M=C*n.ay,U=C*n.by);else if(ne==="rgb"){let J=C*(.22+.45*G);b=J*j[0],E=-J*j[1],M=C*.06*j[2],U=C*.06*j[3],n&&(b=C*l*Math.abs(n.ax),E=-C*l*Math.abs(n.bx),M=C*n.ay,U=C*n.by),H=r.enableShadows?.9:.4}else if(ne==="scan"){let J=2.4*ge,he=J*(1+(1-G)*1.2),ce=L%he,Z=9+9*G;if(ce<J){let Ee=Math.floor(L/he)%2?-1:1,we=-Z+ce/J*(100+2*Z),xe=we-Z*1.5,se=Z*.35;N=[we-Z/2,100-(we+Z/2)],_=[xe-se/2,100-(xe+se/2)],b=C*l*1.5*Ee*(.75+.25*Math.sin(L*23)),E=-b*.5}n&&(_=[n.bTop,100-n.bTop-n.bHeight],E=C*l*n.bx*1.4)}N=V(N[0],N[1]),_=V(_[0],_[1]);let ve=r.enableShadows&&ne!=="rgb";u("--glitch-a-top",`${N[0].toFixed(2)}%`),u("--glitch-a-bottom",`${N[1].toFixed(2)}%`),u("--glitch-b-top",`${_[0].toFixed(2)}%`),u("--glitch-b-bottom",`${_[1].toFixed(2)}%`),u("--glitch-a-x",`${b.toFixed(2)}px`),u("--glitch-a-y",`${M.toFixed(2)}px`),u("--glitch-b-x",`${E.toFixed(2)}px`),u("--glitch-b-y",`${U.toFixed(2)}px`),u("--glitch-a-shadow",ve?`${(-b/2).toFixed(2)}px 0 ${r.shadowColors[0]}`:"none"),u("--glitch-b-shadow",ve?`${(-E/2).toFixed(2)}px 0 ${r.shadowColors[1]}`:"none"),u("--glitch-skew",`${(n?r.skew*n.skew:0).toFixed(2)}deg`),u("--glitch-alpha",W.toFixed(2)),u("--glitch-split",String(H)),R=requestAnimationFrame(y)},k=()=>{R||!re(performance.now())||(I=0,R=requestAnimationFrame(y))},S=()=>{w=!0,k()},A=()=>{w=!1},P=()=>{let c=performance.now(),r=v;B=c,X=c+Math.max(.1,r.burstDuration)*1e3,x=de(c,Te(r.speed)),Y=c,k()};fe==="hover"&&(o.addEventListener("pointerenter",S),o.addEventListener("pointerleave",A),o.addEventListener("focusin",S),o.addEventListener("focusout",A)),fe==="click"&&o.addEventListener("click",P),(typeof IntersectionObserver<"u"?new IntersectionObserver(([c])=>{K=c.isIntersecting,K&&k()}):null)?.observe(O),k()}document.querySelectorAll("[data-glitch]").forEach(i=>{ae(i,{speed:.5,offset:Number(i.dataset.glitchOffset||4),intensity:.4,skew:0,flicker:!1,enableShadows:!0,shadowColors:["#b91c1c","#c9a45c"],burstDuration:.6})})})();})();
