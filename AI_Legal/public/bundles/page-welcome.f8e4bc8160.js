(()=>{(()=>{let K=window.matchMedia("(prefers-reduced-motion: reduce)"),V=["#F2B544","#F2B544","#F7C766","#E4572E","#FF8A5B","#E5484D","#F6DCCF","#C9221F"],q=new Image;q.src="/images/login/dong-son-drum-face.png";let U=q.decode().then(()=>q).catch(()=>null),le=c=>{let v=document.createElement("canvas");v.width=360,v.height=360;let A=v.getContext("2d",{willReadFrequently:!0});A.drawImage(c,0,0,360,360);let D=A.getImageData(0,0,360,360).data,t=[];for(let o=0;o<360;o++)for(let a=0;a<360;a++){if(D[(o*360+a)*4+3]<140)continue;let e=a/360*2-1,n=o/360*2-1;Math.hypot(e,n)>.9&&Math.random()>.12||t.push([e,n])}return t},$=1600,P=[[0,[255,222,150]],[.3,[246,190,84]],[.6,[236,136,58]],[.9,[200,78,46]]],J=c=>{let M=Math.max(0,P.findIndex(([e])=>e>=c)-1),[v,A]=P[M],[D,t]=P[Math.min(M+1,P.length-1)],o=D>v?Math.min(1,Math.max(0,(c-v)/(D-v))):0,a=o*o*(3-2*o);return A.map((e,n)=>Math.round(e+(t[n]-e)*a))},R=()=>globalThis.scheduler?.yield?globalThis.scheduler.yield():new Promise(c=>setTimeout(c,0)),T=1024,Y=new Uint8Array((T+1)*3);for(let c=0;c<=T;c++)Y.set(J(c/T*.9),c*3);let ee=async c=>{let M=document.createElement("canvas");M.width=M.height=$;let v=M.getContext("2d",{willReadFrequently:!0});v.imageSmoothingQuality="high",v.drawImage(c,0,0,$,$),await R();let A=v.getImageData(0,0,$,$),D=A.data,t=performance.now();for(let o=0;o<$;o++){let a=o/$*2-1,e=a*a;for(let n=0;n<$;n++){let l=(o*$+n)*4,w=n/$*2-1,d=Math.sqrt(w*w+e),r=d>.9?0:Math.min(255,Math.max(0,(D[l+3]-110)*2.6));if(D[l+3]=r,!r)continue;let F=Math.round(d/.9*T)*3;D[l]=Y[F],D[l+1]=Y[F+1],D[l+2]=Y[F+2]}o%16===15&&performance.now()-t>12&&(await R(),t=performance.now())}return v.putImageData(A,0,0),M},te=()=>{let c=[];[.22,.42,.6,.74,.86,.95].forEach(M=>{for(let v=0;v<Math.PI*2;v+=.004)c.push([Math.cos(v)*M,Math.sin(v)*M])});for(let M=0;M<14;M++){let v=M/14*Math.PI*2;for(let A=.03;A<.2;A+=.002)c.push([Math.cos(v)*A,Math.sin(v)*A])}return c},Q=U.then(c=>c&&ee(c)),z=async(c,{sparks:M,ambient:v,scale:A,scrollSpin:D=!1,startOnView:t=!1,maxDpr:o=2,fps:a=0})=>{let e=c.getContext("2d");if(!e)return;let n=await U,l=await Q;await R();let w=n?le(n):te();if(!w.length)return;await R();let d=window.innerWidth<640?.6:1,r=h=>h[Math.floor(Math.random()*h.length)],F=Array.from({length:Math.round(M*d)},()=>{let[h,g]=r(w);return{nx:h,ny:g,sx:(Math.random()-.5)*3,sy:(Math.random()-.5)*3,size:2.6+Math.random()*2.6,rot:Math.random()*Math.PI*2,spin:(Math.random()-.5)*.6,color:r(V),alpha:.6+Math.random()*.4,phase:Math.random()*Math.PI*2,delay:Math.random()*.5}}),x=Array.from({length:v},()=>({x:Math.random(),y:Math.random(),vx:(Math.random()-.5)*.004,vy:(Math.random()-.5)*.004,size:1.5+Math.random()*3,rot:Math.random()*Math.PI*2,color:r(V),alpha:.12+Math.random()*.25})),i=(h,g,S,y,C)=>{h.moveTo(g+Math.cos(C)*y,S+Math.sin(C)*y),h.lineTo(g+Math.cos(C+2.094)*y,S+Math.sin(C+2.094)*y),h.lineTo(g+Math.cos(C-2.094)*y,S+Math.sin(C-2.094)*y),h.closePath()},s=document.createElement("canvas"),u=s.getContext("2d"),k=0,E=0,m=0,b=1,N=()=>{let h=Math.ceil((m+14)*2);s.width=Math.round(h*b),s.height=Math.round(h*b),u.setTransform(b,0,0,b,0,0),u.clearRect(0,0,h,h);let g=h/2;u.imageSmoothingQuality="high";let S=()=>{if(l)u.drawImage(l,g-m,g-m,m*2,m*2);else{u.strokeStyle="#F2B544",u.lineWidth=1.5,u.beginPath(),[.22,.42,.6,.74,.86].forEach(y=>{u.moveTo(g+y*m,g),u.arc(g,g,y*m,0,Math.PI*2)});for(let y=0;y<14;y++){let C=y/14*Math.PI*2;u.moveTo(g+Math.cos(C)*m*.03,g+Math.sin(C)*m*.03),u.lineTo(g+Math.cos(C)*m*.2,g+Math.sin(C)*m*.2)}u.stroke()}u.strokeStyle="rgb(214,98,52)",[[.93,1.5],[.99,2.2]].forEach(([y,C])=>{u.lineWidth=C,u.beginPath(),u.arc(g,g,y*m,0,Math.PI*2),u.stroke()})};u.shadowColor="rgba(246,160,70,0.55)",u.shadowBlur=Math.max(4,m*.025),S(),u.shadowColor="transparent",u.shadowBlur=0,S()},W=()=>{b=Math.min(window.devicePixelRatio||1,o),k=c.clientWidth,E=c.clientHeight,m=Math.min(k,E)*.5*A,c.width=Math.round(k*b),c.height=Math.round(E*b),e.setTransform(b,0,0,b,0,0),N()};await R(),W(),new ResizeObserver(()=>{c.clientWidth===k&&c.clientHeight===E||(W(),f||I(performance.now()))}).observe(c);let L={x:-9999,y:-9999};c.parentElement.addEventListener("pointermove",h=>{let g=c.getBoundingClientRect();L.x=h.clientX-g.left,L.y=h.clientY-g.top}),c.parentElement.addEventListener("pointerleave",()=>{L.x=-9999,L.y=-9999});let B=t?null:performance.now(),I=h=>{let g=B===null?0:(h-B)/1e3,S=K.matches;e.clearRect(0,0,k,E);let y=k/2,C=E/2,ne=S?0:g*.035+(D?window.scrollY*.0022:0),se=Math.cos(ne),de=Math.sin(ne),O=S?1:Math.min(1,g/2);e.lineWidth=1,x.forEach(p=>{S||(p.x=(p.x+p.vx/60+1)%1,p.y=(p.y+p.vy/60+1)%1),e.globalAlpha=p.alpha,e.strokeStyle=p.color,e.beginPath(),i(e,p.x*k,p.y*E,p.size,p.rot+(S?0:g*.2)),e.stroke()}),e.save(),e.globalAlpha=O*O,e.translate(y,C),e.rotate(ne);let oe=s.width/b/2;if(e.drawImage(s,-oe,-oe,oe*2,oe*2),e.restore(),!S&&O>.3){let p=e.createRadialGradient(y,C,0,y,C,m*.26);p.addColorStop(0,`rgba(255,215,140,${(.22+.14*Math.sin(g*2.2))*O})`),p.addColorStop(1,"rgba(255,215,140,0)"),e.fillStyle=p,e.beginPath(),e.arc(y,C,m*.26,0,Math.PI*2),e.fill(),e.lineWidth=1.2,[0,.5].forEach(re=>{let X=(g/3.2+re)%1;e.strokeStyle=`rgba(242,181,68,${.5*(1-X)*O})`,e.beginPath(),e.arc(y,C,m*(.1+X),0,Math.PI*2),e.stroke()})}F.forEach(p=>{let re=S?1:Math.min(1,Math.max(0,(g-p.delay)/1.8)),X=1-Math.pow(1-re,3),he=p.nx*se-p.ny*de,pe=p.nx*de+p.ny*se,ie=y+(he+p.sx*(1-X))*m,ce=C+(pe+p.sy*(1-X))*m,me=ie-L.x,ue=ce-L.y,Z=Math.hypot(me,ue);if(Z<80&&Z>.01){let ge=(80-Z)/80*18;ie+=me/Z*ge,ce+=ue/Z*ge}e.globalAlpha=p.alpha*X*(S?1:.6+.4*Math.sin(g*1.6+p.phase)),e.strokeStyle=p.color,e.beginPath(),i(e,ie,ce,p.size,p.rot+(S?0:g*p.spin)),e.stroke()}),e.globalAlpha=1},f=!1,_=!1,j=0,G=0,H=h=>{let g=a&&c.ownerDocument.querySelector(".auth-deck.is-shuffling")?a/2:a;(!g||h-G>=1e3/g-2)&&(G=h,I(h)),j=requestAnimationFrame(H)},ae=()=>{let h=_&&!document.hidden&&!K.matches;h&&!f?(f=!0,j=requestAnimationFrame(H)):!h&&f&&(f=!1,cancelAnimationFrame(j))};new IntersectionObserver(([h])=>{_=h.isIntersecting&&h.intersectionRatio>=(t?.35:0),h.isIntersecting||(B=null),_&&B===null&&(B=performance.now()),ae()},{threshold:[0,t?.35:0]}).observe(c),document.addEventListener("visibilitychange",ae),K.addEventListener?.("change",()=>{ae(),f||I(performance.now())}),I(performance.now())};window.initDrumConstellation=z})();(function(K){"use strict";let V="legal-md-styles";function q(t,o,a="0 0 24 24"){if(typeof document.createElementNS!="function")return null;let e=document.createElementNS("http://www.w3.org/2000/svg","svg");return e.setAttribute("viewBox",a),e.setAttribute("fill","none"),e.setAttribute("stroke","currentColor"),e.setAttribute("stroke-width","1.9"),e.setAttribute("stroke-linecap","round"),e.setAttribute("stroke-linejoin","round"),e.setAttribute("aria-hidden","true"),o&&e.setAttribute("class",o),t.forEach(n=>{let l=document.createElementNS("http://www.w3.org/2000/svg","path");l.setAttribute("d",n),e.appendChild(l)}),e}function U(){if(document.getElementById(V))return;let t=document.createElement("style");t.id=V,t.textContent=`
      /* ---------- Design tokens (Dark theme default \u2014 welcome.html) ---------- */
      .legal-md {
        --lmd-ink: #F5ECE8;
        --lmd-ink-strong: #FFFFFF;
        --lmd-muted: #C4B0AA;
        --lmd-heading-accent: #F2B544;
        --lmd-heading-sub: #F8D89C;
        --lmd-marker: #F2B544;
        --lmd-divider: rgba(255, 255, 255, 0.13);
        --lmd-quote-bg: rgba(242, 181, 68, 0.08);
        --lmd-quote-border: #F2B544;
        --lmd-code-bg: rgba(255, 255, 255, 0.1);
        --lmd-code-ink: #FCD997;
        --lmd-pre-bg: rgba(12, 4, 5, 0.55);
        --lmd-pre-border: rgba(255, 255, 255, 0.12);
        --lmd-table-bg: rgba(255, 255, 255, 0.025);
        --lmd-table-head: rgba(242, 181, 68, 0.12);
        --lmd-table-border: rgba(255, 255, 255, 0.13);
        --lmd-table-hover: rgba(255, 255, 255, 0.045);

        --lmd-cite-bg: rgba(242, 181, 68, 0.16);
        --lmd-cite-ink: #F6C768;
        --lmd-cite-border: rgba(242, 181, 68, 0.44);
        --lmd-cite-hover-bg: #F2B544;
        --lmd-cite-hover-ink: #1F0809;

        --lmd-sources-surface: rgba(0, 0, 0, 0.2);
        --lmd-sources-border: rgba(255, 255, 255, 0.09);
        --lmd-count-bg: rgba(242, 181, 68, 0.16);
        --lmd-count-ink: #F6C768;
        --lmd-source-bg: rgba(255, 255, 255, 0.045);
        --lmd-source-border: rgba(255, 255, 255, 0.1);
        --lmd-source-hover-bg: rgba(242, 181, 68, 0.12);
        --lmd-source-hover-border: rgba(242, 181, 68, 0.48);
        --lmd-source-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
        --lmd-source-badge-bg: rgba(242, 181, 68, 0.16);
        --lmd-source-badge-ink: #F6C768;
        --lmd-source-badge-border: rgba(242, 181, 68, 0.36);
        --lmd-source-badge-hover-bg: #F2B544;
        --lmd-source-badge-hover-ink: #1F0809;
        --lmd-source-loc: #F2B544;
        --lmd-source-title: #F5ECE8;
        --lmd-source-arrow: rgba(245, 236, 232, 0.46);

        color: var(--lmd-ink);
        line-height: 1.66;
        overflow-wrap: break-word;
        word-break: normal;
        white-space: normal;
        text-rendering: optimizeLegibility;
      }

      /* ---------- Light theme override (admin-ai-chat.css) ---------- */
      .admin-ai-bubble.legal-md {
        --lmd-ink: #2F1D19;
        --lmd-ink-strong: #1B0E0C;
        --lmd-muted: #7C5E56;
        --lmd-heading-accent: #A63628;
        --lmd-heading-sub: #7E241A;
        --lmd-marker: #B4493A;
        --lmd-divider: #ECE0D9;
        --lmd-quote-bg: #FDF7F0;
        --lmd-quote-border: #C98B2B;
        --lmd-code-bg: #F4EAE4;
        --lmd-code-ink: #84281D;
        --lmd-pre-bg: #FAF4F0;
        --lmd-pre-border: #E8D9D1;
        --lmd-table-bg: #FFFFFF;
        --lmd-table-head: #F7EEEA;
        --lmd-table-border: #E8D8D0;
        --lmd-table-hover: #FCF8F5;

        --lmd-cite-bg: #FDF2E1;
        --lmd-cite-ink: #9A520C;
        --lmd-cite-border: rgba(196, 136, 38, 0.42);
        --lmd-cite-hover-bg: #A63628;
        --lmd-cite-hover-ink: #FFFFFF;

        --lmd-sources-surface: #FAF4F0;
        --lmd-sources-border: #EDE0D9;
        --lmd-count-bg: #EFE0D8;
        --lmd-count-ink: #7E241A;
        --lmd-source-bg: #FFFFFF;
        --lmd-source-border: #EAE0DA;
        --lmd-source-hover-bg: #FFFBF5;
        --lmd-source-hover-border: #CFA05A;
        --lmd-source-shadow: 0 3px 10px rgba(120, 46, 32, 0.08);
        --lmd-source-badge-bg: #FDF3E2;
        --lmd-source-badge-ink: #9A520C;
        --lmd-source-badge-border: rgba(201, 146, 44, 0.38);
        --lmd-source-badge-hover-bg: #A63628;
        --lmd-source-badge-hover-ink: #FFFFFF;
        --lmd-source-loc: #962E22;
        --lmd-source-title: #2F1D19;
        --lmd-source-arrow: #AE8E84;
      }

      .legal-md > *:first-child { margin-top: 0 !important; }
      .legal-md > *:last-child { margin-bottom: 0 !important; }
      .legal-md strong { font-weight: 650; color: var(--lmd-ink-strong); }
      .legal-md em { font-style: italic; opacity: 0.94; }

      /* ---------- Headings ---------- */
      .legal-md-h2 {
        font-size: 1.05em;
        font-weight: 700;
        line-height: 1.4;
        margin: 15px 0 7px;
        padding: 1px 0 1px 9px;
        border-left: 3px solid var(--lmd-heading-accent);
        color: var(--lmd-ink-strong);
        letter-spacing: -0.01em;
      }
      .legal-md-h3 {
        font-size: 0.98em;
        font-weight: 700;
        line-height: 1.42;
        margin: 12px 0 5px;
        color: var(--lmd-heading-sub);
      }
      .legal-md-h4 {
        font-size: 0.94em;
        font-weight: 600;
        line-height: 1.45;
        margin: 9px 0 4px;
        color: var(--lmd-ink-strong);
        opacity: 0.92;
      }

      /* ---------- Paragraphs & Lists ---------- */
      .legal-md-p { margin: 0 0 8px; }
      .legal-md-p:last-child { margin-bottom: 0; }
      .legal-md-ul, .legal-md-ol {
        margin: 6px 0 10px;
        padding-left: 1.35em;
      }
      .legal-md-ul { list-style-type: disc; }
      .legal-md-ol { list-style-type: decimal; }
      .legal-md-li {
        margin: 5px 0;
        padding-left: 2px;
      }
      .legal-md-li::marker {
        color: var(--lmd-marker);
        font-weight: 600;
      }

      /* ---------- Divider, Callout Quote, Code & Tables ---------- */
      .legal-md-hr {
        border: 0;
        height: 1px;
        background: var(--lmd-divider);
        margin: 12px 0;
      }
      .legal-md-quote {
        border-left: 3px solid var(--lmd-quote-border);
        padding: 8px 12px;
        margin: 9px 0;
        font-style: italic;
        background: var(--lmd-quote-bg);
        border-radius: 0 9px 9px 0;
        color: var(--lmd-ink);
      }
      .legal-md-code {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 0.88em;
        padding: 1px 5px;
        border-radius: 5px;
        background: var(--lmd-code-bg);
        color: var(--lmd-code-ink);
      }
      .legal-md-pre {
        margin: 9px 0;
        padding: 10px 12px;
        border-radius: 9px;
        border: 1px solid var(--lmd-pre-border);
        background: var(--lmd-pre-bg);
        overflow-x: auto;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 0.86em;
        line-height: 1.55;
        white-space: pre;
      }
      .legal-md-table-wrap {
        overflow-x: auto;
        margin: 10px 0;
        border-radius: 10px;
        border: 1px solid var(--lmd-table-border);
        background: var(--lmd-table-bg);
      }
      .legal-md-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.9em;
        line-height: 1.48;
        text-align: left;
      }
      .legal-md-table th, .legal-md-table td {
        padding: 8px 10px;
        border-bottom: 1px solid var(--lmd-table-border);
        border-right: 1px solid var(--lmd-table-border);
        vertical-align: top;
      }
      .legal-md-table th:last-child, .legal-md-table td:last-child { border-right: 0; }
      .legal-md-table tr:last-child td { border-bottom: 0; }
      .legal-md-table th {
        font-weight: 650;
        color: var(--lmd-ink-strong);
        background: var(--lmd-table-head);
      }
      .legal-md-table tbody tr:hover td { background: var(--lmd-table-hover); }

      /* ---------- Clickable inline citation badge [S1], [1] ---------- */
      .legal-md .legal-cite-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.5em;
        height: 1.5em;
        padding: 0 0.42em;
        margin: 0 2px;
        border-radius: 5px;
        border: 1px solid var(--lmd-cite-border);
        background: var(--lmd-cite-bg);
        color: var(--lmd-cite-ink);
        font-family: inherit;
        font-size: 0.72em;
        font-weight: 700;
        line-height: 1;
        letter-spacing: 0.01em;
        white-space: nowrap;
        word-break: keep-all;
        overflow-wrap: normal;
        vertical-align: 0.12em;
        cursor: pointer;
        transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease, transform 0.14s ease;
      }
      .legal-md .legal-cite-btn:hover {
        background: var(--lmd-cite-hover-bg);
        color: var(--lmd-cite-hover-ink);
        border-color: var(--lmd-cite-hover-bg);
        transform: translateY(-1px);
      }
      .legal-md .legal-cite-btn:focus-visible {
        outline: 2px solid var(--lmd-heading-accent);
        outline-offset: 2px;
      }

      /* ---------- Structured Footer Citation Shelf ---------- */
      .legal-sources-bar {
        margin-top: 13px;
        padding: 10px;
        border-radius: 12px;
        border: 1px solid var(--lmd-sources-border);
        background: var(--lmd-sources-surface);
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .legal-sources-header {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 0 2px 2px;
      }
      .legal-sources-icon {
        width: 1em;
        height: 1em;
        flex: 0 0 auto;
        color: var(--lmd-heading-accent);
        opacity: 0.9;
      }
      .legal-sources-label {
        font-size: 0.78em;
        font-weight: 700;
        letter-spacing: 0.02em;
        text-transform: uppercase;
        color: var(--lmd-muted);
        line-height: 1.25;
      }
      .legal-sources-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.6em;
        height: 1.45em;
        padding: 0 0.45em;
        border-radius: 999px;
        background: var(--lmd-count-bg);
        color: var(--lmd-count-ink);
        font-size: 0.72em;
        font-weight: 700;
        line-height: 1;
        white-space: nowrap;
      }
      .legal-sources-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .legal-md .legal-source-chip {
        display: flex;
        align-items: flex-start;
        gap: 9px;
        width: 100%;
        padding: 8px 10px;
        border-radius: 9px;
        border: 1px solid var(--lmd-source-border);
        background: var(--lmd-source-bg);
        color: inherit;
        font-family: inherit;
        font-size: inherit;
        line-height: 1.4;
        text-align: left;
        cursor: pointer;
        transition: background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
      }
      .legal-md .legal-source-chip:hover {
        background: var(--lmd-source-hover-bg);
        border-color: var(--lmd-source-hover-border);
        box-shadow: var(--lmd-source-shadow);
        transform: translateY(-1px);
      }
      .legal-md .legal-source-chip:focus-visible {
        outline: 2px solid var(--lmd-heading-accent);
        outline-offset: 2px;
      }
      .legal-source-chip-key {
        flex: 0 0 auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.85em;
        height: 1.7em;
        padding: 0 0.42em;
        margin-top: 1px;
        border-radius: 6px;
        border: 1px solid var(--lmd-source-badge-border);
        background: var(--lmd-source-badge-bg);
        color: var(--lmd-source-badge-ink);
        font-size: 0.76em;
        font-weight: 700;
        line-height: 1;
        white-space: nowrap;
        word-break: keep-all;
        overflow-wrap: normal;
        transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
      }
      .legal-source-chip:hover .legal-source-chip-key {
        background: var(--lmd-source-badge-hover-bg);
        color: var(--lmd-source-badge-hover-ink);
        border-color: var(--lmd-source-badge-hover-bg);
      }
      .legal-source-chip-body {
        min-width: 0;
        flex: 1 1 auto;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .legal-source-chip-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 5px;
      }
      .legal-source-chip-loc {
        font-size: 0.78em;
        font-weight: 700;
        line-height: 1.3;
        color: var(--lmd-source-loc);
      }
      .legal-source-chip-status {
        display: inline-flex;
        align-items: center;
        padding: 1px 6px;
        border-radius: 4px;
        font-size: 0.68em;
        font-weight: 650;
        line-height: 1.3;
        white-space: nowrap;
      }
      .legal-source-chip-status.is-repealed {
        background: rgba(185, 28, 28, 0.14);
        color: #B91C1C;
      }
      .legal-source-chip-status.is-historical {
        background: rgba(180, 83, 9, 0.14);
        color: #B45309;
      }
      .legal-source-chip-status.is-future {
        background: rgba(29, 78, 216, 0.12);
        color: #1D4ED8;
      }
      .bubble-bot .legal-source-chip-status.is-repealed {
        background: rgba(248, 113, 113, 0.2);
        color: #FCA5A5;
      }
      .bubble-bot .legal-source-chip-status.is-historical {
        background: rgba(251, 191, 36, 0.2);
        color: #FCD34D;
      }
      .bubble-bot .legal-source-chip-status.is-future {
        background: rgba(147, 197, 253, 0.2);
        color: #93C5FD;
      }
      .legal-source-chip-title {
        font-size: 0.84em;
        font-weight: 500;
        line-height: 1.42;
        color: var(--lmd-source-title);
        overflow-wrap: break-word;
        word-break: normal;
      }
      .legal-source-chip-body.is-title-only .legal-source-chip-title {
        font-weight: 600;
        padding-top: 1px;
      }
      .legal-source-chip-arrow {
        flex: 0 0 auto;
        align-self: center;
        width: 1.05em;
        height: 1.05em;
        color: var(--lmd-source-arrow);
        transition: transform 0.15s ease, color 0.15s ease;
      }
      .legal-source-chip:hover .legal-source-chip-arrow {
        color: var(--lmd-heading-accent);
        transform: translateX(2px);
      }

      /* ---------- Modal viewer for legal source text ---------- */
      @keyframes legal-modal-in {
        from { opacity: 0; transform: translateY(10px) scale(0.975); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .legal-source-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background: rgba(16, 7, 7, 0.68);
        backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .legal-source-modal {
        width: min(680px, 100%);
        max-height: min(84vh, 740px);
        display: flex;
        flex-direction: column;
        background: #1B0C0E;
        color: #F7EFEA;
        border: 1px solid rgba(242, 181, 68, 0.34);
        border-top: 3px solid #F2B544;
        border-radius: 16px;
        box-shadow: 0 28px 70px rgba(0, 0, 0, 0.58);
        overflow: hidden;
        font-family: inherit;
        animation: legal-modal-in 0.18s ease-out both;
      }
      .legal-source-modal.is-light {
        background: #FFFDFA;
        color: #2F1D19;
        border: 1px solid #E5D4CC;
        border-top: 3px solid #A63628;
        box-shadow: 0 28px 70px rgba(68, 22, 16, 0.28);
      }
      .legal-source-modal-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 14px;
        padding: 18px 20px 15px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        background: rgba(255, 255, 255, 0.03);
      }
      .legal-source-modal.is-light .legal-source-modal-header {
        border-bottom-color: #ECE0D9;
        background: #FAF4F0;
      }
      .legal-source-modal-badge {
        display: inline-flex;
        align-items: center;
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: 0.02em;
        padding: 3px 9px;
        border-radius: 6px;
        background: rgba(242, 181, 68, 0.18);
        color: #F5C45E;
        border: 1px solid rgba(242, 181, 68, 0.4);
        margin-bottom: 8px;
      }
      .legal-source-modal.is-light .legal-source-modal-badge {
        background: #FDF2E1;
        color: #9A520C;
        border-color: rgba(201, 146, 44, 0.42);
      }
      .legal-source-modal-title {
        font-size: 16.5px;
        font-weight: 700;
        line-height: 1.38;
        margin: 0;
        color: #FFFFFF;
      }
      .legal-source-modal.is-light .legal-source-modal-title {
        color: #1E100D;
      }
      .legal-source-modal-meta {
        font-size: 13px;
        line-height: 1.45;
        color: #F2C97D;
        font-weight: 600;
        margin-top: 5px;
      }
      .legal-source-modal.is-light .legal-source-modal-meta {
        color: #962E22;
      }
      .legal-source-modal-version {
        font-size: 12px;
        font-weight: 500;
        color: #CDBAB4;
        margin-top: 3px;
      }
      .legal-source-modal.is-light .legal-source-modal-version {
        color: #7C5E56;
      }
      .legal-source-modal-close {
        background: rgba(255, 255, 255, 0.08);
        color: #FFFFFF;
        border: 1px solid rgba(255, 255, 255, 0.1);
        width: 34px;
        height: 34px;
        border-radius: 9px;
        font-size: 20px;
        line-height: 1;
        cursor: pointer;
        flex-shrink: 0;
        display: grid;
        place-items: center;
        transition: background 0.15s ease, color 0.15s ease;
      }
      .legal-source-modal-close:hover { background: rgba(255, 255, 255, 0.18); }
      .legal-source-modal-close:focus { outline: none; }
      .legal-source-modal-close:focus-visible {
        outline: 2px solid #F2B544;
        outline-offset: 2px;
      }
      .legal-source-modal.is-light .legal-source-modal-close {
        background: #FFFFFF;
        color: #7C5E56;
        border-color: #E5D4CC;
      }
      .legal-source-modal.is-light .legal-source-modal-close:hover {
        background: #F4E6DF;
        color: #8E251B;
      }
      .legal-source-modal.is-light .legal-source-modal-close:focus-visible {
        outline-color: #A63628;
      }
      .legal-source-modal-body {
        padding: 18px 20px 22px;
        overflow-y: auto;
        font-size: 14.5px;
        line-height: 1.76;
        white-space: pre-wrap;
        color: #F3E9E6;
        scrollbar-width: thin;
      }
      .legal-source-modal.is-light .legal-source-modal-body {
        color: #2F1D19;
      }
      .legal-source-modal-excerpt-note {
        font-size: 12px;
        font-weight: 600;
        color: #F2B544;
        padding: 7px 10px;
        border-radius: 8px;
        background: rgba(242, 181, 68, 0.1);
        border: 1px solid rgba(242, 181, 68, 0.24);
        margin-bottom: 12px;
        white-space: normal;
      }
      .legal-source-modal.is-light .legal-source-modal-excerpt-note {
        color: #9A520C;
        background: #FDF6E9;
        border-color: rgba(201, 146, 44, 0.34);
      }
      .legal-source-modal-full {
        margin-top: 16px;
        padding-top: 12px;
        border-top: 1px dashed rgba(255, 255, 255, 0.16);
        white-space: normal;
      }
      .legal-source-modal.is-light .legal-source-modal-full {
        border-top-color: #E3D2CA;
      }
      .legal-source-modal-full summary {
        cursor: pointer;
        font-size: 13px;
        font-weight: 650;
        color: #F2B544;
        margin-bottom: 8px;
      }
      .legal-source-modal.is-light .legal-source-modal-full summary {
        color: #962E22;
      }
      .legal-source-modal-full-text {
        white-space: pre-wrap;
        font-size: 13.5px;
        color: #E4D5D0;
      }
      .legal-source-modal.is-light .legal-source-modal-full-text {
        color: #4A312C;
      }
      .legal-source-modal-empty { font-style: italic; opacity: 0.75; }

      @media (prefers-reduced-motion: reduce) {
        .legal-cite-btn,
        .legal-source-chip,
        .legal-source-chip-key,
        .legal-source-chip-arrow,
        .legal-source-modal {
          animation: none !important;
          transition: none !important;
        }
      }
    `,document.head.appendChild(t)}let le={effective:"\u0110ang c\xF3 hi\u1EC7u l\u1EF1c",historical:"B\u1EA3n l\u1ECBch s\u1EED c\xF3 hi\u1EC7u l\u1EF1c t\u1EA1i ng\xE0y tra c\u1EE9u",scheduled_future:"D\u1EF1 ki\u1EBFn c\xF3 hi\u1EC7u l\u1EF1c trong t\u01B0\u01A1ng lai",repealed:"\u0110\xE3 b\u1ECB b\xE3i b\u1ECF",unverified:"Ch\u01B0a x\xE1c minh hi\u1EC7u l\u1EF1c",temporal_index_pending:"\u0110ang \u0111\u1ED3ng b\u1ED9 ch\u1EC9 m\u1EE5c hi\u1EC7u l\u1EF1c"},$={repealed:{text:"\u0110\xE3 b\xE3i b\u1ECF",cls:"is-repealed"},historical:{text:"B\u1EA3n l\u1ECBch s\u1EED",cls:"is-historical"},scheduled_future:{text:"S\u1EAFp c\xF3 hi\u1EC7u l\u1EF1c",cls:"is-future"}};function P(t){let o=String(t||"").trim();return o?/^phụ\s+lục\b/i.test(o)?o:`Ph\u1EE5 l\u1EE5c ${o}`:""}function J(t){let o=t?.section_info||{},a=[];o.diem&&a.push(`\u0110i\u1EC3m ${o.diem}`),o.khoan&&a.push(`Kho\u1EA3n ${o.khoan}`),o.dieu&&a.push(`\u0110i\u1EC1u ${o.dieu}`),o.muc&&a.push(`M\u1EE5c ${o.muc}`),o.chuong&&a.push(`Ch\u01B0\u01A1ng ${o.chuong}`);let e=P(o.phu_luc);return e&&a.push(e),a.join(" \u2022 ")}function R(t){let o=t?.section_info||{},a=[];o.diem&&a.push(`\u0110i\u1EC3m ${o.diem}`),o.khoan&&a.push(`Kho\u1EA3n ${o.khoan}`),o.dieu&&a.push(`\u0110i\u1EC1u ${o.dieu}`);let e=P(o.phu_luc),n=a.join(", ");return n&&e?`${n} \u2022 ${e}`:n||e||(o.muc?`M\u1EE5c ${o.muc}`:o.chuong?`Ch\u01B0\u01A1ng ${o.chuong}`:"")}function T(t){let o=t?.section_info||{},a=t?.document||{},e=[];o.khoan&&e.push(`K.${o.khoan}`),o.dieu&&e.push(`\u0110.${o.dieu}`);let n=P(o.phu_luc);n&&!e.length&&e.push(n);let l=a.title||"V\u0103n b\u1EA3n ph\xE1p lu\u1EADt";return e.length?`${e.join(" ")} \u2014 ${l}`:l}function Y(t,o){if(!t)return"";if(typeof t=="object"){let e=String(t.state||"").trim(),n=le[e]||e,l=n?[n]:[],w=t.valid_from,d=t.valid_to;e==="repealed"&&w?l.push(`t\u1EEB ${w}`):w&&d?l.push(`t\u1EEB ${w} \u0111\u1EBFn tr\u01B0\u1EDBc ${d}`):w?l.push(`t\u1EEB ${w}`):d&&l.push(`\u0111\u1EBFn tr\u01B0\u1EDBc ${d}`),o&&["historical","scheduled_future","repealed"].includes(e)&&l.push(`(tra c\u1EE9u ng\xE0y ${o})`);let r=String(t.note||"").trim();return r&&l.push(`\u2014 ${r}`),l.join(" ").trim()}let a=String(t).trim();return a&&a.toLowerCase()!=="ch\u01B0a x\xE1c \u0111\u1ECBnh"?a:""}function ee(t){let o=[];t?.document_version?o.push(`Phi\xEAn b\u1EA3n: ${t.document_version}`):t?.revision_id&&o.push(`B\u1EA3n l\u01B0u: ${String(t.revision_id).slice(0,8)}`);let a=t?.effective_date||t?.document?.effective_date;a&&o.push(`Hi\u1EC7u l\u1EF1c t\u1EEB: ${a}`),t?.resolved_as_of&&o.push(`M\u1ED1c tra c\u1EE9u: ${t.resolved_as_of}`);let e=Y(t?.provision_validity,t?.resolved_as_of);return e&&o.push(e),o.join(" \u2022 ")}function te(t){return t?.prompt_excerpt&&String(t.prompt_excerpt).trim()?String(t.prompt_excerpt).trim():t?.content&&String(t.content).trim()?String(t.content).trim():Array.isArray(t?.context_segments)&&t.context_segments.length?t.context_segments.map(o=>{let a=String(o?.text||"").trim();return a?o?.role==="locator"?`[${a}]`:a:""}).filter(Boolean).join(`
`).trim():""}function Q(t,o,a=null){U();let e=document.querySelector(".legal-source-modal-backdrop");e&&e.remove();let n=o?.document||{},l=n.title||"V\u0103n b\u1EA3n ph\xE1p lu\u1EADt",w=n.doc_number?String(n.doc_number).trim():"",d=w&&!l.toLowerCase().includes(w.toLowerCase())?` (${w})`:"",r=J(o),F=ee(o),x=document.createElement("div");x.className="legal-source-modal-backdrop",x.setAttribute("role","dialog"),x.setAttribute("aria-modal","true");let i=document.createElement("div");i.className=a?.theme==="light"?"legal-source-modal is-light":"legal-source-modal";let s=document.createElement("div");s.className="legal-source-modal-header";let u=document.createElement("div"),k=document.createElement("span");k.className="legal-source-modal-badge",k.textContent=`Ngu\u1ED3n [${t}]`;let E=document.createElement("h3");if(E.className="legal-source-modal-title",E.textContent=`${l}${d}`,u.append(k,E),r){let f=document.createElement("div");f.className="legal-source-modal-meta",f.textContent=r,u.append(f)}if(F){let f=document.createElement("div");f.className="legal-source-modal-meta legal-source-modal-version",f.textContent=F,u.append(f)}let m=document.createElement("button");m.type="button",m.className="legal-source-modal-close",m.setAttribute("aria-label","\u0110\xF3ng"),m.textContent="\xD7",s.append(u,m);let b=document.createElement("div");b.className="legal-source-modal-body";let N=te(o),W=o?.content?String(o.content).trim():"",L=!!(o?.prompt_excerpt&&String(o.prompt_excerpt).trim()&&W&&W!==N);if(N)if(L){let f=document.createElement("div");f.className="legal-source-modal-excerpt-note",f.textContent="\u0110o\u1EA1n tr\xEDch ch\xEDnh x\xE1c m\xF4 h\xECnh \u0111\xE3 \u0111\u1ECDc khi tr\u1EA3 l\u1EDDi (\u0111\xE3 r\xFAt g\u1ECDn theo ng\xE2n s\xE1ch ng\u1EEF c\u1EA3nh):";let _=document.createElement("div");_.textContent=N;let j=document.createElement("details");j.className="legal-source-modal-full";let G=document.createElement("summary");G.textContent="Xem to\xE0n v\u0103n \u0111o\u1EA1n c\u0103n c\u1EE9 \u0111\u1EA7y \u0111\u1EE7";let H=document.createElement("div");H.className="legal-source-modal-full-text",H.textContent=W,j.append(G,H),b.append(f,_,j)}else b.textContent=N;else b.classList.add("legal-source-modal-empty"),b.textContent="Kh\xF4ng c\xF3 n\u1ED9i dung chi ti\u1EBFt tr\xEDch \u0111o\u1EA1n cho ngu\u1ED3n n\xE0y.";i.append(s,b),x.append(i),document.body.appendChild(x);let B=()=>{x.remove(),document.removeEventListener("keydown",I)},I=f=>{f.key==="Escape"&&B()};m.addEventListener("click",B),x.addEventListener("click",f=>{f.target===x&&B()}),document.addEventListener("keydown",I),m.focus()}function z(t,o,a,e){let n=/(\*\*[^*\n]+?\*\*|\*[^*\n]+?\*|`[^`\n]+?`|\[(?:S?\d+)\])/g,l=0,w;for(;(w=n.exec(o))!==null;){w.index>l&&t.append(document.createTextNode(o.slice(l,w.index)));let d=w[0];if(d.startsWith("**")&&d.endsWith("**")){let r=document.createElement("strong");z(r,d.slice(2,-2),a,e),t.append(r)}else if(d.startsWith("*")&&d.endsWith("*")){let r=document.createElement("em");z(r,d.slice(1,-1),a,e),t.append(r)}else if(d.startsWith("`")&&d.endsWith("`")){let r=document.createElement("code");r.className="legal-md-code",r.textContent=d.slice(1,-1),t.append(r)}else if(d.startsWith("[")&&d.endsWith("]")){let r=d.slice(1,-1),F=a&&(a[r]||a[r.replace(/^S/,"")]);if(F){let x=document.createElement("button");x.type="button",x.className="legal-cite-btn",x.textContent=r,x.title=`Xem tr\xEDch \u0111o\u1EA1n: ${T(F)}`,x.setAttribute("aria-label",`Xem c\u0103n c\u1EE9 [${r}]: ${T(F)}`),x.addEventListener("click",i=>{i.stopPropagation(),Q(r,F,e)}),t.append(x)}else t.append(document.createTextNode(d))}l=n.lastIndex}l<o.length&&t.append(document.createTextNode(o.slice(l)))}function c(t){let o=t.trim();return o.startsWith("|")&&o.endsWith("|")&&o.includes("|")}function M(t){return/^\s*\|(?:\s*:?-{2,}:?\s*\|)+\s*$/.test(t)}function v(t){return t.trim().slice(1,-1).split("|").map(o=>o.trim())}function A(t){return t?typeof t.classList?.contains=="function"&&t.classList.contains("admin-ai-bubble")?!0:!!(typeof t.closest=="function"&&t.closest(".admin-ai-bubble")):!1}function D(t,o,a=null){U(),t.textContent="",t.classList.add("legal-md");let e=A(t)?{theme:"light"}:null,n=String(o||"").replace(/\r\n/g,`
`).split(`
`),l=0;for(;l<n.length;){let d=n[l],r=d.trim();if(!r){l++;continue}if(r.startsWith("```")){let i=[];for(l++;l<n.length&&!n[l].trim().startsWith("```");)i.push(n[l]),l++;l<n.length&&n[l].trim().startsWith("```")&&l++;let s=document.createElement("pre");s.className="legal-md-pre";let u=document.createElement("code");u.textContent=i.join(`
`),s.append(u),t.append(s);continue}if(/^[-*_]{3,}$/.test(r)){let i=document.createElement("hr");i.className="legal-md-hr",t.append(i),l++;continue}let F=r.match(/^(#{1,6})\s+(.+)$/);if(F){let i=F[1].length,s=document.createElement(i<=2?"h3":"h4");s.className=i<=2?"legal-md-h2":i===3?"legal-md-h3":"legal-md-h4",z(s,F[2].trim(),a,e),t.append(s),l++;continue}if(c(d)&&l+1<n.length&&M(n[l+1])){let i=document.createElement("div");i.className="legal-md-table-wrap";let s=document.createElement("table");s.className="legal-md-table";let u=document.createElement("thead"),k=document.createElement("tr");v(d).forEach(m=>{let b=document.createElement("th");z(b,m,a,e),k.append(b)}),u.append(k),s.append(u);let E=document.createElement("tbody");for(l+=2;l<n.length&&c(n[l]);){let m=document.createElement("tr");v(n[l]).forEach(b=>{let N=document.createElement("td");z(N,b,a,e),m.append(N)}),E.append(m),l++}s.append(E),i.append(s),t.append(i);continue}if(r.startsWith(">")){let i=document.createElement("blockquote");i.className="legal-md-quote";let s=[];for(;l<n.length&&n[l].trim().startsWith(">");)s.push(n[l].trim().replace(/^>\s?/,"")),l++;z(i,s.join(" "),a,e),t.append(i);continue}if(/^\s*[-*•]\s+/.test(d)){let i=document.createElement("ul");for(i.className="legal-md-ul";l<n.length&&/^\s*[-*•]\s+/.test(n[l]);){let s=document.createElement("li");s.className="legal-md-li",z(s,n[l].replace(/^\s*[-*•]\s+/,""),a,e),i.append(s),l++}t.append(i);continue}if(/^\s*\d+\.\s+/.test(d)){let i=document.createElement("ol");for(i.className="legal-md-ol";l<n.length&&/^\s*\d+\.\s+/.test(n[l]);){let s=document.createElement("li");s.className="legal-md-li",z(s,n[l].replace(/^\s*\d+\.\s+/,""),a,e),i.append(s),l++}t.append(i);continue}let x=document.createElement("p");x.className="legal-md-p",z(x,r,a,e),t.append(x),l++}let w=a&&typeof a=="object"?Object.entries(a):[];if(w.length>0){let d=document.createElement("div");d.className="legal-sources-bar";let r=document.createElement("div");r.className="legal-sources-header";let F=q(["M4 19.5A2.5 2.5 0 0 1 6.5 17H20","M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"],"legal-sources-icon");F&&r.append(F);let x=document.createElement("span");x.className="legal-sources-label",x.textContent="C\u0103n c\u1EE9 tr\xEDch d\u1EABn";let i=document.createElement("span");i.className="legal-sources-count",i.textContent=String(w.length),r.append(x,i),d.append(r);let s=document.createElement("div");s.className="legal-sources-list",w.forEach(([u,k])=>{let E=document.createElement("button");E.type="button",E.className="legal-source-chip",E.title=`Xem tr\xEDch \u0111o\u1EA1n nguy\xEAn v\u0103n: ${T(k)}`;let m=document.createElement("span");m.className="legal-source-chip-key",m.textContent=u;let b=document.createElement("span");b.className="legal-source-chip-body";let N=R(k),W=typeof k?.provision_validity=="object"?String(k.provision_validity?.state||"").trim():"",L=$[W]||null;if(N||L){let f=document.createElement("span");if(f.className="legal-source-chip-meta",N){let _=document.createElement("span");_.className="legal-source-chip-loc",_.textContent=N,f.append(_)}if(L){let _=document.createElement("span");_.className=`legal-source-chip-status ${L.cls}`,_.textContent=L.text,f.append(_)}b.append(f)}else b.classList.add("is-title-only");let B=document.createElement("span");B.className="legal-source-chip-title",B.textContent=k?.document?.title||"V\u0103n b\u1EA3n ph\xE1p lu\u1EADt",b.append(B),E.append(m,b);let I=q(["M9 6l6 6-6 6"],"legal-source-chip-arrow");I&&E.append(I),E.addEventListener("click",()=>Q(u,k,e)),s.append(E)}),d.append(s),t.append(d)}}K.LegalChatUI={renderLegalAnswer:D,openSourceModal:Q,formatSourceLocation:J,formatSourceShortLabel:T,formatSourceVersionMeta:ee,renderSourceSnapshotBody:te}})(typeof window<"u"?window:globalThis);})();
