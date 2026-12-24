import{c as e,i as t,l as n,r,s as i}from"./post-DIFztkqj.js";import{c as a,f as o,l as s,o as c,p as l,s as u,u as d}from"./index-DhntV4kG.js";var f=s/52,p=1/190,m={LINE:0,WINDOW:1,DUST:2,CLOUD:3,SCREEN:4,PETAL:5,RISE:6,SIGN:7,RIBBON:8,SHOP:9,BLOOM:10,PAGE:16},h={line:18,fill:64,cloud:30,dust:190},g=Math.PI*2,_=25.6,v=3.2,y=4.6,b=[3.2,1.6,2.56,6.4],x=[[.56,.55],[.93,.8],[.42,.66],[.94,.45]],S=[.24,.14,.18,.3],C=[.74,.6,.7,.68],w=[.62,.7,.92],T=[1,.66,.3],E=[1,.84,.58],D=[.22,.72,.95],O=[1,.34,.55],k=[.52,.38,.95],A=[.24,.92,.74],ee=[1,.5,.3],j=[[.12,.22,.6],[.3,.17,.62],[.07,.34,.56],[.42,.15,.42],[.2,.24,.5]],M={"#ff2d78":O,"#19e3ff":D,"#ffb020":T,"#8a5cff":k,"#28ffa0":A,"#ff5a1f":ee,"#f4f0ff":w};async function N(e){let t=Array.from({length:f},(e,t)=>{let n={s:t*52+26};for(let e in h)n[e]={g:new Int16Array(6144),c:new Uint8Array(2048),n:0};return n}),n=l(20500),r=e=>Math.max(-32767,Math.min(32767,Math.round(e/p)));function i(e,i,a,c,l,u,d,p,m,h,g,_,v=1){let y=(a[2]%s+s)%s,b=t[Math.min(f-1,Math.floor(y/52))],x=b[e];if(x.n*12>=x.g.length){let e=new Int16Array(x.g.length*2),t=new Uint8Array(x.c.length*2);e.set(x.g),t.set(x.c),x.g=e,x.c=t}let S=x.n*12,C=x.g;C[S]=r(o(y)+a[0]),C[S+1]=r(a[1]),C[S+2]=r(b.s-y),C[S+3]=i,C[S+4]=r(c),C[S+5]=r(l),C[S+6]=r(u),C[S+7]=_,C[S+8]=r(d),C[S+9]=r(p),C[S+10]=r(m),C[S+11]=n()*65e3-32500|0;let w=x.n*4,T=x.c;for(let e=0;e<3;e++)T[w+e]=Math.min(255,Math.sqrt(h[e]*v/4)*255+.5);T[w+3]=Math.min(255,g*1e3+.5),x.n++}let N=(e,t)=>[o(t[2])+t[0]-o(e[2])-e[0],t[1]-e[1],e[2]-t[2]];function P(e,t,n,r=.05,a=1,o=0,s=m.LINE,c=1.5){let l=Math.hypot(t[0]-e[0],t[1]-e[1],t[2]-e[2]),u=Math.max(1,Math.ceil(l/c-.2)),d=e;for(let f=1;f<=u;f++){let p=f/u,m=[e[0]+(t[0]-e[0])*p,e[1]+(t[1]-e[1])*p,e[2]+(t[2]-e[2])*p],h=N(d,m);i(`line`,s,d,h[0],h[1],h[2],Math.min(1,l/u/c),0,0,n,r,o,a),d=m}}let F=(e,t,n,r,i,a,o)=>{for(let s=1;s<e.length;s++)P(e[s-1],e[s],t,n,r,i,a,o)};function I(e,t,n,r,a,o,s,c=1,l=0){let u=N(n,r),d=N(n,a);i(e,t,n,u[0],u[1],u[2],d[0],d[1],d[2],o,s,l,c)}let L=(e,t,n,r,a,o,s=1,c=0,l=m.CLOUD,u=1)=>i(`cloud`,l,e,t,n,r,u,0,0,a,o,c,s),R=(e,t,n,r,i=0,a=g,o=18)=>Array.from({length:o+1},(s,c)=>{let l=i+(a-i)*c/o;return[e+Math.cos(l)*n,t+Math.sin(l)*r]}),z=(e,t,n,r=.12,i=.88)=>Array.from({length:13},(a,o)=>[r+(i-r)*o/12,e+Math.sin(o/12*g*n)*t]),B=[[[...R(.42,.5,.3,.19,.45,g-.45),[.86,.3],[.86,.7],R(.42,.5,.3,.19,.45,.45,1)[0]],R(.25,.46,.025,.025,0,g,6)],[[[.14,.52],[.86,.52]],R(.5,.52,.36,.32,0,Math.PI),z(.3,.05,1,.3,.5),z(.3,.05,1,.55,.75)],[R(.5,.45,.36,.3,Math.PI,g),[[.14,.45],[.86,.45]],[[.5,.45],[.5,.78],...R(.43,.78,.07,.08,0,Math.PI,8)]],[z(.3,.08,1.5),z(.52,.08,1.5),z(.74,.08,1.5)],[[[.2,.35],[.5,.6],[.8,.35]],[[.2,.58],[.5,.83],[.8,.58]],[[.5,.1],[.5,.36]]],[R(.5,.5,.36,.36),R(.5,.5,.17,.17)],[Array.from({length:11},(e,t)=>{let n=-Math.PI/2+t*Math.PI/5,r=t%2?.17:.4;return[.5+Math.cos(n)*r,.52+Math.sin(n)*r]})],[[[.5,.84],[.17,.46],...R(.335,.36,.165,.17,Math.PI*.9,g,10),...R(.665,.36,.165,.17,Math.PI,g*1.05,10),[.5,.84]]],[R(.5,.5,.34,.34,.7,g-.7),R(.66,.5,.24,.27,1.3,g-1.3)],[[[.6,.1],[.28,.55],[.5,.55],[.38,.9],[.74,.42],[.52,.42],[.6,.1]]],[[[.2,.38],[.66,.38],[.62,.8],[.26,.8],[.2,.38]],R(.68,.54,.14,.12,-1.4,1.4,10),z(.22,.05,1,.28,.6)],[R(.5,.5,.4,.24),R(.5,.5,.11,.11)],[Array.from({length:36},(e,t)=>{let n=t*.45,r=.04+t*.0097;return[.5+Math.cos(n)*r,.5+Math.sin(n)*r]})],[[[.5,.12],[.86,.5],[.5,.88],[.14,.5],[.5,.12]],[[.34,.5],[.66,.5]]],[R(.5,.78,.07,.07,0,g,8),R(.5,.78,.25,.27,Math.PI*1.2,Math.PI*1.8,8),R(.5,.78,.44,.48,Math.PI*1.22,Math.PI*1.78,10)],[[[.5,.12],...R(.5,.6,.27,.27,-.45,Math.PI+.45,16),[.5,.12]],R(.5,.6,.13,.13,.3,1.9,6)]],V=new Set,H=[-99,-99];for(let e of c){if(e.row)continue;let t=+(e.side>0);e.block-H[t]>=5+t&&e.s1-e.s0>9&&e.h>19&&(V.add(e.id),H[t]=e.block)}let te=e=>y+Math.max(1,Math.round((e-y)/v))*v;function ne(e){let t=l(e.seed+5),n=e.side,r=e.front,a=e.type,o=Math.max(e.h,9),s=e=>n*(r+e);t();let c=Math.floor(t()*8)/8;t();let u=te(o),d=o>24&&t()<.65,f=d?te(o*(.5+t()*.2)):u,p=0,h=e.s0,A=e.s1;d&&(p=2+t()*2,h+=t()*2,A-=t()*2);let M=l(e.seed+2050),N=j[Math.floor(M()*j.length)],z=M()<(a===1?.6:.18),B=C[a]*(.62+M()*.62),V=z?[.46,.8,1]:M()<.2?[1,.55,.46]:T,H=[w,w,E,D,O][Math.floor(M()*5)],ne=_/Math.round(_/b[a]),U=ne*x[a][0],W=v*x[a][1],re=v*S[a];for(let t=-20;t<40;t++){let r=(t+.5)*ne/_,i=n>0?e.s0+(r-c)*_:e.s0+(1-c-r)*_;if(!(i-U/2<e.s0+.25||i+U/2>e.s1-.25))for(let e=0;y+(e+1)*v<=u+.01;e++){let t=y+e*v+re,n=t>f;if(n&&(i-U/2<h||i+U/2>A))continue;let r=s(n?p-.06:-.06),a=t>9?m.PAGE:0,o=M();if(o<B){let e=.22+M()**3*1.9,n=W*(M()<.25?.55+M()*.3:1);I(`fill`,m.WINDOW+a,[r,t+.04,i-U/2+.06],[r,t+.04,i+U/2-.06],[r,t+n-.04,i-U/2+.06],V,U>3?.085:.07,e*.9),P([r,t-.03,i-U/2-.05],[r,t-.03,i+U/2+.05],w,.042,.34,0,m.LINE+a),M()<.3&&P([r,t,i],[r,t+W,i],w,.032,.22,0,m.LINE+a)}else o<B+.24&&(P([r,t-.03,i-U/2],[r,t-.03,i+U/2],H,.038,.15,0,m.LINE+a),o<B+.09&&P([r,t+W,i-U/2],[r,t+W,i+U/2],H,.034,.1,1,m.LINE+a))}}let ie=s(-.3);P([ie,y,e.s0],[ie,y,e.s1],H,.056,.55),P([s(-.24),f+.85,e.s0],[s(-.24),f+.85,e.s1],H,.066,.95),P([s(-.24),f+.12,e.s0],[s(-.24),f+.12,e.s1],w,.04,.24);for(let t of[e.s0+.1,e.s1-.1])P([ie,y,t],[ie,f+.85,t],w,.05,.46);if(P([s(-.24),f+.85,e.s0+.1],[s(Math.min(e.depth,9)),f+.85,e.s0+.1],H,.05,.4),d){P([s(p-.22),u+.85,h],[s(p-.22),u+.85,A],H,.066,.9);for(let e of[h+.1,A-.1])P([s(p-.05),f+.85,e],[s(p-.05),u+.85,e],w,.046,.36);P([s(p),u+.85,h+.1],[s(p+6),u+.85,h+.1],H,.046,.3)}let G=a===3?1:a===1?4:3;for(let t=y+v*G;t<f-1;t+=v*G)P([s(a===3?-.52:-.3),t,e.s0],[s(a===3?-.52:-.3),t,e.s1],w,.036,.16,0,m.LINE,1.8);for(let t=e.s0;t<e.s1-.5;t+=4)for(let n=y;n<f-.5;n+=6.4){let r=t,i=Math.min(e.s1,t+4),a=Math.min(f,n+6.4);I(`dust`,m.DUST+(n>8?m.PAGE:0),[s(-.03),n,r],[s(-.03),n,i],[s(-.03),a,r],N,.072,1.6*Math.max(.4,1-n/70))}if(d)for(let e=h;e<A-.5;e+=4)for(let t=f;t<u-.5;t+=6.4)I(`dust`,m.DUST+m.PAGE,[s(p-.03),t,e],[s(p-.03),t,Math.min(A,e+4)],[s(p-.03),Math.min(u,t+6.4),e],N,.06,1.1);for(let t=y;t<f-.5;t+=6.4)I(`dust`,m.DUST,[s(0),t,e.s0-.04],[s(5),t,e.s0-.04],[s(0),Math.min(f,t+6.4),e.s0-.04],N,.06,1.1);let K=l(e.seed+17),ae=e.s1-e.s0,oe=Math.max(1,Math.round(ae/(4+K()*2.5))),se=ae/oe;for(let t=0;t<oe;t++){let n=e.s0+t*se+.25,r=e.s0+(t+1)*se-.25,i=M();P([s(-.2),3.4,n],[s(-.2),3.4,r],w,.04,.3);for(let e of[n-.12,r+.12])P([s(-.2),.2,e],[s(-.2),3.4,e],w,.04,.26);if(i<.16){for(let e=.5;e<3;e+=.42)P([s(0),e,n],[s(0),e,r],N,.04,.5);continue}let a=[T,E,O,T,D,E,ee,[.55,.72,1]][Math.floor(M()*8)],o=.45+M()*.55;if(I(`fill`,m.SHOP,[s(-.05),.34,n],[s(-.05),.34,r],[s(-.05),3.2,n],a,.072,o),I(`fill`,m.SHOP,[s(-.3),.2,n],[s(-.3),.2,r],[s(-1.7),.17,n],a,.04,o*.35),M()<.4){let e=n+(r-n)*(.2+M()*.6);L([s(-.1),1.66,e],.14,.16,.14,E,.036,.9,0,m.CLOUD,.5),L([s(-.1),1,e],.22,.52,.2,E,.034,.5,0,m.CLOUD,.8)}}if(u>20){let e=(h+A)/2,t=p+3,n=3+M()*8,r=u+.8,i=[E,D,O,k][Math.floor(M()*4)];P([s(t),r,e],[s(t),r+n,e],i,.07,.75,11);for(let a of[.35,.62,.86])F(R(0,0,(1-a)*2.6+.25,(1-a)*2.6+.25,0,g,14).map(([i,o])=>[s(t)+i,r+n*a,e+o]),i,.05,.5,11);L([s(t),r+n+.3,e],.4,.4,.4,E,.07,1.3,11)}M()<.45&&i(`cloud`,m.PETAL,[s(-.6),f+1.2,e.s0+M()*ae],n*-2.6,f*.7,3,1,0,0,O,.055,6,.9)}function U(e){let t=l(e.seed+41),n=e.side,r=e.front,i=y+Math.max(2,Math.round((e.h-y)/v))*v,a=e.s0,o=Math.min(e.s1,s-.1),c=e=>n*(r+e),u=[w,D,k,E][Math.floor(t()*4)];P([c(0),i+.7,a],[c(0),i+.7,o],u,.12,.42,0,m.LINE,3),P([c(0),i+.7,a],[c(e.depth*.7),i+.7,a],u,.12,.3,0,m.LINE,3);for(let e of[a,o])P([c(0),2,e],[c(0),i+.7,e],u,.1,.2,0,m.LINE,4);for(let e=2;y+(e+1)*v<=i;e++)for(let n=a+2;n<o-2;n+=3.2)if(t()<.09){let r=y+e*v+.8;I(`cloud`,m.DUST,[c(-.1),r,n-.7],[c(-.1),r,n+.7],[c(-.1),r+1.5,n-.7],t()<.65?T:D,.1,.3+t()*.4)}I(`dust`,m.DUST,[c(0),i+.1,a],[c(e.depth),i+.1,a],[c(0),i+.1,o],j[e.seed%j.length],.1,.7)}let W=0;for(let t of c)if(await e(),t.row)U(t);else if(ne(t),V.has(t.id)){let e=t.side,n=t.s1-t.s0,r=Math.min(n-1.5,9),i=r*1.4,a=7.2,o=(t.s0+t.s1)/2,s=e*(t.front-.66),c=W++%4,l=[O,D,ee,k][c];for(let e=0;e<4;e++)for(let t=0;t<6;t++){let n=o-r/2+r*e/4,c=n+r/4,u=a+i*t/6,d=u+i/6;I(`fill`,m.SCREEN,[s,u,n],[s,u,c],[s,d,n],l,.06,.34)}F([[s,a,o-r/2],[s,a,o+r/2],[s,a+i,o+r/2],[s,a+i,o-r/2],[s,a,o-r/2]],w,.056,.7)}for(let t of d){if(await e(),t.kind===`fascia`&&V.has(t.building)&&t.y+t.h>6.8)continue;let n=l(t.seed),r=M[t.color]||O,i=t.side,a=c[t.building],o=(e,t,n,i)=>{for(let a of B[e])F(a.map(i),r,n,t,0,m.SIGN,.9)};if(t.kind===`blade`){let e=t.y,s=t.y+t.h,c=i*t.lat,l=t.w,u=t.s-.2,d=n()>.8&&t.h<5.5;if(P([i*(c+l/2),e+.3,t.s],[i*(a.front+.1),e+.3,t.s],w,.03,.25),P([i*(c+l/2),s-.3,t.s],[i*(a.front+.1),s-.3,t.s],w,.03,.25),d){let a=l*.62,s=e+t.h*.6;for(let[e,t]of[[1,a],[.55,a*.82]])F(R(0,0,t,t,0,g,26).map(([e,t])=>[c*i+e,s+t,u]),r,.055,e,0,m.SIGN,.9);o(Math.floor(n()*16),.9,.045,([e,t])=>[c*i-(e-.5)*a*1.05,s-(t-.5)*a*1.05,u-.03])}else{let a=i*(c-l/2),d=i*(c+l/2);F([[a,e,u],[d,e,u],[d,s,u],[a,s,u],[a,e,u]],r,.046,.5,0,m.SIGN);let f=Math.min(l*.94,t.h-.3),p=Math.max(1,Math.floor((t.h-.2)/f)),h=(t.h-.2)/p,g=Math.floor(n()*16);for(let e=0;e<p;e++){let t=s-.1-h*(e+.5);o((g+e*5)%16,1.05,.048,([e,n])=>[c*i-(e-.5)*f*.76,t-(n-.5)*f*.76,u-.03])}I(`fill`,m.SHOP,[a,e,u+.06],[d,e,u+.06],[a,s,u+.06],r,.04,.07)}}else{let e=i*(Math.abs(t.lat)-.42),a=t.w,s=t.y,c=t.y+t.h,l=t.y+t.h/2,u=t.s-a/2,d=t.s+a/2;F([[e,s,u],[e,s,d],[e,c,d],[e,c,u],[e,s,u]],r,.048,.46,0,m.SIGN);let f=t.h*.96,p=a>f*5?2:1,h=Math.floor(n()*16);for(let n=0;n<p;n++){let r=t.s+(n-(p-1)/2)*a*.72;o((h+n*3)%16,.9,.046,([t,n])=>[e-i*.05,l-(n-.5)*f*.8,r+(t-.5)*f*.8*i])}let _=p>1?a*.36-f*.7:a/2-.25,v=p>1?0:f*.75;for(let[n,a]of p>1?[[-_,_]]:[[-_,-v],[v,_]])a-n>.4&&F(Array.from({length:17},(r,o)=>[e-i*.05,l+Math.sin(o/16*g+t.seed)*t.h*.14,t.s+n+(a-n)*o/16]),r,.036,.4,0,m.SIGN)}}await e();for(let e of a){let t=e.side,n=Math.abs(e.lat),r=n-e.arm,i=e=>t*e;F([[i(n),.15,e.s],[i(n),e.h-.7,e.s],[i(n-.6),e.h+.1,e.s],[i(r),e.h+.15,e.s]],w,.046,.34),L([i(r-.2),e.h,e.s],.3,.14,.3,E,.09,2.2),L([i(r-.2),e.h-.1,e.s],1.3,.9,1.3,T,.045,.5)}for(let e of u){for(let t of[-.35,.35]){for(let n of[7.55,8.55])P([-8.1,n,e+t],[8.1,n,e+t],w,.045,.34);for(let n of[-1,1])P([n*8.1,.15,e+t],[n*8.1,8.6,e+t],w,.045,.3)}for(let t=-8.1;t<8;t+=2.025)P([t,7.55,e-.36],[t+1.0125,8.55,e-.36],w,.032,.2);for(let t of[-5.25,-1.75,1.75,5.25])I(`dust`,m.DUST,[t-.75,7.62,e-.58],[t+.75,7.62,e-.58],[t-.75,8.95,e-.58],t>0?[.1,.42,.55]:[.5,.3,.34],.03,1.6);for(let t of[-5.25,-1.75,1.75,5.25])for(let n of[8.55,8.15])F([[t-.38,n,e-.62],[t,n-.3,e-.62],[t+.38,n,e-.62]],t>0?A:T,.055,1.1,0,m.LINE,.6)}await e();{let t=l(99),n=E,r=w;function o(e,i,a,s){let c=[e[0]+i[0]*a,e[1]+i[1]*a,e[2]+i[2]*a];P(e,c,r,.02+s*.012,.2+s*.06);for(let n=0;n<2;n++)if(s<3){let n=t(),r=t(),i=t(),a=t();L([e[0]+(c[0]-e[0])*n+(r-.5)*.12,e[1]+(c[1]-e[1])*n+(i-.5)*.12,e[2]+(c[2]-e[2])*n+(a-.5)*.12],.05,.05,.05,E,.05,1.5,0,m.CLOUD,.07)}if(s===0&&L(c,.62,.46,.62,n,.047,.5,3,m.BLOOM,1),s>0)for(let e=0;e<3;e++){let e=[i[0]+(t()-.5)*1.4,i[1]+(t()-.3)*.7,i[2]+(t()-.5)*1.4],n=Math.hypot(...e);o(c,e.map(e=>e/n),a*.72,s-1)}}for(let c=20;c<s-10;c+=17.7)for(let s of[-1,1]){if(Math.floor(c/88)%2!=(s>0?0:1)||t()<.2||a.some(e=>Math.abs(e.s-c)<2))continue;let l=(Math.floor(c/88)+ +(s>0))%3;n=[O,[1,.55,.75],[.62,.5,1]][l],r=[w,E,w][l],o([s*10.6,.15,c],[0,1,0],2.1,3),i(`cloud`,m.PETAL,[s*10.2,5,c],s*-1.4,4.6,2,.8,0,0,n,.05,6,.8),await e()}}{let e=l(321);for(let t=3;t<s-3;t+=4.3)for(let n of[-1,1]){if(e()<.62)continue;let r=t+(e()-.5)*2,i=n*(10+e()),a=e(),o=.93+e()*.14,s=(e()-.5)*.45,c=e()<.78,l=1,u=1;c&&(l=e(),u=e());let d=a<.34?w:a<.56?D:a<.78?E:O;for(let e of[-.1,.1])P([i+e,.15+.86*o,r],[i+e,.15,r+(e>0?s:-s)],d,.03,.48);if(L([i,.15+1.2*o,r],.23,.42*o,.18,d,.03,.62),L([i,.15+1.68*o,r],.12,.13,.12,E,.03,.9,0,m.CLOUD,.55),c){let e=.15+1.98*o,t=[w,w,O,D,k][Math.floor(l*5)];for(let n of[0,Math.PI/2])F(Array.from({length:7},(t,a)=>{let o=a/6*2-1;return[i+.05+Math.cos(n)*o*.6,e+.24*(1-o*o),r+Math.sin(n)*o*.6]}),t,.028,.5,0,m.LINE,.8);F(R(0,0,.6,.6,0,g,8).map(([t,n])=>[i+.05+t,e,r+n]),t,.03,u<.14?1.3:.55,0,m.LINE,.8)}}}await e();{let e=l(777),t=[[-2.2,.5],[-2,.78],[-1,.92],[-.35,1.36],[.15,1.45],[.75,1.4],[1.55,.98],[2.1,.9],[2.18,.45]];for(let n=6;n<s-6;n+=7.2)for(let r of[-1,1]){if(e()<.63)continue;let i=n+(e()-.5)*1.5,o=r*8.55,s=Math.floor(e()*8),c=e()<.35;if(a.some(e=>e.side===r&&Math.abs(e.s-i)<2.6)||u.some(e=>Math.abs(e-i)<3.5))continue;let l=[w,D,k,E,w,D,k,w][s],d=.34,f=r>0?1:-1,p=c?1.17:1;for(let e of[-.92,.92])F(t.map(([t,n])=>[o+e,.15+(n>.93?n*p:n),i+t*f]),l,.032,e*r<0?d:d*.5);for(let e of[-1.38,1.38])F(R(0,0,.34,.34,0,g,8).map(([t,n])=>[o-r*.93,.49+n,i+e+t]),l,.028,d*.8,0,m.LINE,.8);L([o-r*.9,.95,i-2.2],.12,.05,.05,O,.045,1.1,0,m.CLOUD,.25),I(`dust`,m.DUST,[o-r*.94,.46,i-2],[o-r*.94,.46,i+2],[o-r*.94,.98,i-2],l,.024,.42),I(`dust`,m.DUST,[o-.7,.17+1.43*p,i-.3*f],[o+.7,.17+1.43*p,i-.3*f],[o-.7,.17+1.43*p,i+.7*f],l,.022,.35)}}{let e=l(2024);for(let t=70;t<1030;t+=13+e()*16){if(u.some(e=>Math.abs(e-t)<14))continue;let n=8.6+e()*3.5,r=.7+e()*.8,i=(e()-.5)*7,a=e(),o=e=>[-12.2+24.4*e,n-r*4*e*(1-e),t+i*(e-.5)];if(e(),a<.46&&F(Array.from({length:13},(e,t)=>o(t/12)),w,.022,.2,0,m.LINE,2.1),a<.27){let t=e()<.6?O:E;for(let e=3;e<23;e+=3){let n=o(e/24);L([n[0],n[1]-.36,n[2]],.26,.32,.26,t,.046,.85,0,m.CLOUD,1)}}else if(a<.46)for(let e=1;e<24;e+=1){let t=o(e/24);L([t[0],t[1]-.1,t[2]],.04,.04,.04,E,.06,1.4,0,m.CLOUD,.08)}}}await e();for(let e=75,t=0;e<s-20;e+=149,t++){let n=t%2?1:-1,r=e=>n*e;for(let t of[-2.2,2.2])P([r(10.9),.15,e+t],[r(10.9),2.8,e+t],w,.036,.4);F([[r(9.2),2.8,e-2.5],[r(9.2),2.8,e+2.5],[r(11.1),2.8,e+2.5],[r(11.1),2.8,e-2.5],[r(9.2),2.8,e-2.5]],D,.04,.6),I(`fill`,m.SCREEN,[r(9.6),.45,e-2.34],[r(10.9),.45,e-2.34],[r(9.6),2.35,e-2.34],[D,O,k][t%3],.034,.5)}for(let e=118,t=0;e<s;e+=208,t++)for(let n of[-1,1]){let r=n*7.75;P([r,.15,e],[r,4.6,e],w,.038,.4);for(let n of[4.2,2.6])[[O,t%2],[T,0],[A,1-t%2]].forEach(([t,i],a)=>L([r,n+.78-a*.3,e-.16],.09,.09,.03,t,.042,i?2.4:.12,0,m.CLOUD,.5))}for(let t=0;t<s-.1;t+=26){await e();for(let e of[-1,1]){P([e*7.16,.19,t],[e*7.16,.19,t+26],w,.034,.34,0,m.LINE,2);for(let n=0;n<4;n++)I(`dust`,m.DUST,[e*7.5,.17,t+n*6.5],[e*11.4,.17,t+n*6.5],[e*7.5,.17,t+n*6.5+6.5],[.12,.16,.36],.03,.6)}}{let e=l(2060);for(let t=4;t<s-4;t+=9)for(let n of[-1,1])e()<.4||i(`cloud`,m.RISE,[n*(8.4+e()*2.6),.5,t+e()*6],n*.8,14+e()*12,.8,.7,0,0,e()<.5?T:e()<.5?O:D,.075,10,1.1)}for(let t=60,n=0;t<s-20;t+=104,n++){if(u.some(e=>Math.abs(e-t)<8))continue;let r=[E,D,O,k][n%4];for(let[e,n,i]of[[14.5,.8,0],[13.2,.42,.9]])F(R(0,27,e,e,0,g,56).map(([e,n])=>[e,n,t+i]),r,.085,n,14,m.LINE,2);for(let e=0;e<12;e++){let n=e/12*g;L([Math.cos(n)*14.5,27+Math.sin(n)*14.5,t],.32,.32,.32,w,.09,1.3,14)}await e()}for(let t=112,n=0;t<s-30;t+=156,n++){let r=17+n%3*3.5,i=[D,E,O][n%3],a=(e,n)=>Array.from({length:25},(i,a)=>{let o=a/24;return[-13.4+26.8*o,r+n+6.5*Math.sin(Math.PI*o),t+e+(o-.5)*7]});for(let e of[-1.1,1.1])F(a(e,0),i,.07,.75,17,m.LINE,1.6),F(a(e,1.1),w,.05,.4,17,m.LINE,1.6);let o=a(-1.1,0);for(let e=1;e<24;e+=2)P(o[e],[o[e][0],o[e][1]+1.1,o[e][2]],w,.045,.34,17);await e()}for(let t=0;t<3;t++){let n=[O,D,E][t],r=[-7,6,1][t],i=[17,21,31][t];for(let e=0;e<s;e+=3){let a=e=>[r+Math.sin(e*g*5/s+t*2)*4,i+Math.sin(e*g*11/s+t)*2.5,e];P(a(e),a(e+3),n,.07,.62,21,m.RIBBON,3),P([a(e)[0],a(e)[1]-.45,e],[a(e+3)[0],a(e+3)[1]-.45,e+3],n,.04,.3,21,m.RIBBON,3)}await e()}return t}function P({THREE:e,core:t,raw:n,ADD:r,HEAD:i,FS:a,cars:o,kit:s,scene:c,U:l}){let u=[],d=new e.BufferAttribute(new Float32Array(2e4),1);function f(t,o,s=a,l=new e.BufferGeometry){l.attributes.position||l.setAttribute(`position`,d),l.setDrawRange(0,t),l.boundingSphere=new e.Sphere(new e.Vector3,1e5);let f=new e.Points(l,n(i+o,s,r));return f.frustumCulled=!1,f.renderOrder=6,f.matrixAutoUpdate=!1,c.add(f),u.push(f),f}let p=f(2970,`
void main(){
  int i=gl_VertexID,b=i/90,k=b/11,j=b%11,g=i%90;
  float on=smoothstep(0.,.6,uYear-(k==0?7.:k==1?13.:24.));if(on<=0.){gone();return;}
  vec4 h=hash(uint(b)+91u,uint(g)),hb=hash(uint(b)+5u,7u),hf=hash(uint(k)+3u,11u);
  float rel=mod(hf.x*330.+float(k)*130.-uTime*(7.+4.*hf.y),360.)+4.;
  float row=ceil(float(j)*.5),sd=j%2==0?1.:-1.;
  vec3 c=vec3(sin(uTime*.13+hf.z*6.)*9.+sd*row*2.1+(hb.x-.5),15.+hf.w*9.+row*.35+sin(uTime*.6+hb.y*6.)*.5,0.);
  float s=uS+rel+row*2.6+hb.z*1.4;
  float fl=sin(uTime*(4.6+hb.w)+hb.x*6.3-h.y*1.2);
  vec3 q;float bright=1.;
  if(g<70){float w=h.x*2.-1.,a=abs(w),ch=h.z*(1.-a)*.55;q=vec3(w*1.55,fl*a*.62+a*a*.22*cos(uTime*4.6+hb.x*6.3),ch-a*a*.5);bright=.6+.6*step(.72,h.z);}
  else {float t=h.x;q=vec3((h.y-.5)*.1,(h.z-.5)*.1-t*.05,(t-.45)*1.5);bright=1.3;}
  vec3 p=vec3(pathX(s)+c.x,c.y,-s)+q*1.05;
  vec3 col=mix(vec3(.75,.84,1.),k==1?vec3(1.,.55,.7):vec3(1.,.72,.4),hb.y*.8)*bright*.75*on;
  emit(p,col,.075,1.);
}`),m=[[9e3,46,15,-17,47,150],[3600,21,19,-5,38,118]].map(([e,t,n,r,i,a],o)=>f(e,`
void main(){
  float on=smoothstep(0.,1.2,uYear-${n}.);if(on<=0.){gone();return;}
  int i=gl_VertexID;vec4 h=hash(uint(i),${o+3}u);
  float kind=h.w,t=uTime;
  float u=h.x,L=${t}.;
  float R=L*.135*pow(sin(3.14159*min(u*.86+.06,1.)),.75)*(1.-.72*smoothstep(.5,1.,u));
  vec3 q;vec3 col;float size=.13,br=1.;
  float back;
  if(kind<.66){
    float a=h.y*6.28318;if(kind<.16){a=(floor(h.y*14.)+.5)/14.*6.28318;} // long grooves give the body its form
    q=vec3(cos(a)*R,sin(a)*R*.78,(u-.45)*L);back=sin(a)*.5+.5;
    col=mix(vec3(1.,.80,.56),vec3(.20,.50,1.),smoothstep(.2,.75,back));br=(kind<.16?1.25:.42)*(.7+.5*h.z);
  } else if(kind<.82){ // the long fins
    float sd=h.y<.5?1.:-1.,v=h.x,c=h.z*(1.-v*.8);
    q=vec3(sd*(L*.11+v*L*.27),-L*.06-v*v*L*.07+sin(t*.7)*v*L*.05,(-.16+v*.2+c*.11)*L);col=vec3(.55,.80,1.);br=step(.8,h.z)*1.1+.45;
  } else if(kind<.96){ // the flukes
    float v=h.x*2.-1.,c=h.z,av=abs(v);
    q=vec3(v*L*.19,0.,(.53+av*.11+c*(1.-av)*.09-.02)*L);col=vec3(.75,.55,1.);br=.55+step(.85,c)*.8;u=1.;
  } else { // grains it leaves behind
    float ag=fract(h.x+t*.035);q=vec3((h.y-.5)*9.*ag,(h.z-.5)*7.*ag+ag*2.,(.5+ag*1.1)*L);col=vec3(.9,.8,1.);br=(1.-ag)*.7;u=1.;size=.1;
  }
  if(abs(q.x)<L*.07&&kind<.66&&u<.17&&u>.1&&h.z<.12){col=vec3(1.,.95,.8);br=3.;}
  float swim=sin(t*.7-u*3.6)*L*.055*u*u;q.y+=swim;
  float s=uS+${a}.+sin(t*.045+${o}.)*38.;
  float yaw=.42*sin(t*.05+${o*2}.)+${o?-.25:.34};
  q.xz=vec2(q.x*cos(yaw)+q.z*sin(yaw),-q.x*sin(yaw)+q.z*cos(yaw));
  vec3 p=vec3(pathX(s)+${r}.+sin(t*.06)*7.,${i}.+sin(t*.17+${o}.)*2.5,-s)+q;
  p.y+=lift(-p.z-uS);
  float tw=1.+step(.985,h.z)*2.5*pow(.5+.5*sin(t*1.7+h.y*40.),8.);
  emit(p,col*br*tw*.62*on,size,1.);
}`)),h=f(3780,`
void main(){
  float on=smoothstep(0.,.8,uYear-12.);if(on<=0.){gone();return;}
  int i=gl_VertexID,k=i/420,g=i%420;vec4 h=hash(uint(i),23u),hk=hash(uint(k)+2u,29u);
  float s0=float(k)*${(t.LOOP/9).toFixed(2)}+hk.x*60.,d=mod(s0-uS+${(t.LOOP/2).toFixed(1)},${t.LOOP.toFixed(1)})-${(t.LOOP/2).toFixed(1)};
  if(d<-30.||d>420.){gone();return;}
  float s=uS+d,sd=k%2==0?1.:-1.;
  vec3 c=vec3(pathX(s)+sd*(8.+hk.y*11.)+sin(uTime*.4+hk.z*6.)*2.5,22.+hk.w*13.+sin(uTime*.7+hk.x*9.)*1.2,-s);
  float tilt=sin(uTime*.9+hk.y*6.)*.25;
  vec3 q;float br=1.;
  if(g<200){float t=float(g)/200.*4.,e=floor(t),f=fract(t);vec2 A[5]=vec2[5](vec2(0.,1.7),vec2(1.15,0.),vec2(0.,-2.4),vec2(-1.15,0.),vec2(0.,1.7));vec2 a=mix(A[int(e)],A[int(e)+1],f);q=vec3(a,0.);br=1.2;}
  else if(g<300){float t=float(g-200)/100.;q=g<250?vec3(0.,mix(-2.4,1.7,float(g-200)/50.),0.):vec3(mix(-1.15,1.15,float(g-250)/50.),0.,0.);br=.6;}
  else {float t=float(g-300)/120.;q=vec3(sin(t*9.-uTime*3.+hk.x*6.)*t*1.6+(h.x-.5)*.1,-2.4-t*9.,t*3.);br=(1.-t)*1.1*(.5+.5*step(.5,fract(t*11.)));}
  q.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*q.xy;
  vec3 p=c+q*1.25;p.y+=lift(d);
  vec3 col=(k%3==0?vec3(1.,.42,.62):k%3==1?vec3(.3,.8,1.):vec3(1.,.72,.35))*br*.85*on*smoothstep(420.,250.,d);
  emit(p,col,.085,1.);
}`),g=(()=>{let o=t.rng(2070),s=[],l=[];for(let e=0;e<7;e++){let t=(e-3)*.46+(o()-.5)*.2,n=.26+o()*.34+e%2*.08,r=t,i=n,a=null;for(let t=0;t<6;t++){let t=[Math.sin(r)*Math.cos(i),Math.sin(i),-Math.cos(r)*Math.cos(i)];s.push(...t,o()),a&&l.push(...a,e,...t,e),a=t,r+=(o()-.35)*.13,i+=(o()-.5)*.13}}let p=new e.BufferGeometry;p.setAttribute(`a`,new e.Float32BufferAttribute(s,4)),p.setAttribute(`position`,d);let m=f(s.length/4,`
in vec4 a;
void main(){float on=smoothstep(0.,1.,uYear-20.);if(on<=0.){gone();return;}
  vec3 p=uCam+a.xyz*900.;float tw=.75+.25*sin(uTime*(.6+a.w)+a.w*30.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=mix(2.5,6.,a.w*a.w)*uPx/900.+1.;vC=mix(vec3(.8,.9,1.),vec3(1.,.8,.6),a.w)*1.5*tw*on;}`,a,p),h=new e.BufferGeometry;h.setAttribute(`a`,new e.Float32BufferAttribute(l,4)),h.setAttribute(`position`,new e.BufferAttribute(new Float32Array(l.length/4),1)),h.boundingSphere=new e.Sphere(new e.Vector3,1e5);let g=new e.LineSegments(h,n(i+`
in vec4 a;void main(){float on=smoothstep(0.,1.,uYear-20.-a.w*.06);vC=vec3(.30,.45,.9)*.22*on;gl_Position=on>0.?projectionMatrix*viewMatrix*vec4(uCam+a.xyz*900.,1.):vec4(2.,2.,2.,1.);}`,`precision highp float;in vec3 vC;out vec4 o;void main(){o=vec4(vC,0.);}`,r));return g.frustumCulled=!1,g.renderOrder=6,g.matrixAutoUpdate=!1,c.add(g),u.push(g),[m,g]})(),_=1500,v=o.kinds.map((n,r)=>{let i=s.traffic[r],o=i.attributes.position.array,c=i.index.array,l=t.rng(600+r),u=new Float32Array(c.length/3),d=0;for(let e=0;e<u.length;e++){let t=c[e*3]*3,n=c[e*3+1]*3,r=c[e*3+2]*3,i=o[n]-o[t],a=o[n+1]-o[t+1],s=o[n+2]-o[t+2],l=o[r]-o[t],f=o[r+1]-o[t+1],p=o[r+2]-o[t+2];d+=Math.hypot(a*p-s*f,s*l-i*p,i*f-a*l),u[e]=d}let p=new Float32Array(_*3);for(let e=0,t=0;e<_;e++){let n=(e+l())/_*d;for(;u[t]<n;)t++;let r=l(),i=l();r+i>1&&(r=1-r,i=1-i);for(let n=0;n<3;n++){let a=o[c[t*3]*3+n];p[e*3+n]=a+(o[c[t*3+1]*3+n]-a)*r+(o[c[t*3+2]*3+n]-a)*i}}let m=new e.InstancedBufferGeometry;return m.setAttribute(`position`,new e.BufferAttribute(p,3)),m.setAttribute(`im`,n.instanceMatrix),m.instanceCount=0,f(_,`
in vec3 position;in mat4 im;
void main(){
  vec4 h=hash(uint(gl_VertexID),uint(gl_InstanceID)+41u);
  vec3 p=(im*vec4(position*1.012,1.)).xyz;float d=-p.z-uS;
  float k=clamp((d-135.-h.x*40.)/55.,0.,1.);
  float onc=(mat3(im)*vec3(0.,0.,-1.)).z>0.?1.:0.;
  if(k>0.){float a=h.y*6.283+uTime*(1.5+h.z);p+=vec3(cos(a)*(1.+h.w*3.5),sin(a*1.3)*1.6+h.z*2.5,(h.x-.3)*14.)*k*k;}
  p.y+=lift(d);
  vec3 col=onc>0.?vec3(.45,.85,1.15):vec3(1.15,.66,.36);
  float tw=step(.95,h.w)*pow(.5+.5*sin(uTime*2.+h.y*50.),10.)*2.5;
  float a=mix(.48+tw,.60,k)*(1.-smoothstep(225.,300.,d));
  a*=mix(1.,.45,smoothstep(40.,110.,d)*(1.-k));
  emit(p,col*a,.030+.03*k,1.);
}`,a,m)}),y=f(4200,`
void main(){
  vec4 h=hash(uint(gl_VertexID),3u),h2=hash(uint(gl_VertexID),4u);
  vec3 B=vec3(56.,26.,130.);
  vec3 p=h.xyz*B+vec3(sin(uTime*.09+h2.x*6.)*2.,sin(uTime*.13+h2.y*6.)*.9,sin(uTime*.07+h2.z*6.)*2.);
  p.x=mod(p.x-uCam.x+B.x*.5,B.x)-B.x*.5+uCam.x;p.z=uCam.z-mod(uCam.z-p.z,B.z)+6.;p.y+=.4;
  float s=-p.z,lat=p.x-pathX(s);
  if(abs(lat)<9.&&p.y<5.5)p.y+=5.5;   // the road stays clear
  p.y+=lift(s-uS);
  float d=distance(p,uCam);
  float tw=pow(.5+.5*sin(uTime*(.7+h2.w)+h.w*40.),6.);
  vec3 col=h2.x<.4?vec3(.62,.74,1.):h2.x<.65?vec3(1.,.72,.42):h2.x<.83?vec3(1.,.45,.66):vec3(.35,.85,1.);
  if(uIri>0.)col=mix(col,iri(h2.y+uTime*.03)*1.3,uIri*.7);
  float big=step(.985,h.w);
  float a=(.14+.55*tw+big*.2)*smoothstep(2.,7.,d)*(1.-smoothstep(80.,125.,d))*mix(1.,.3,smoothstep(3.,1.,abs(lat)-7.)*step(p.y,9.));
  float size=.035+.04*h2.z+big*.10+.20*smoothstep(16.,4.,d)*h2.w;
  emit(p,col*a*mix(1.,.35,smoothstep(20.,5.,d)),size,1.);
}`);l.uTrail={value:Array.from({length:20},()=>new e.Vector4)};let b=f(2200,`
uniform vec4 uTrail[20];
void main(){
  int i=gl_VertexID;vec4 h=hash(uint(i),57u);
  float age=fract(float(i)/2200.+uTime*2.2),loose=step(.82,h.w);
  float f=age*19.;int j=int(f);vec4 a=uTrail[j],b=uTrail[min(j+1,19)],m=mix(a,b,fract(f));
  vec3 rt=vec3(cos(m.w),0.,-sin(m.w)),fw=vec3(-sin(m.w),0.,-cos(m.w));
  float sd=i%2==0?1.:-1.;
  vec3 p=m.xyz+rt*sd*.72-fw*2.36+vec3(0.,.78,0.);
  p+=loose*age*vec3((h.x-.5)*1.5,h.y*1.1-.2,(h.z-.5)*2.)+(vec3(h.x,h.y,h.z)-.5)*.035;
  float fade=pow(1.-age,1.6)*(.26+uBoost*1.5)*(1.-uHigh);
  vec3 col=mix(vec3(1.,.10,.14),vec3(1.,.55,.62),loose)*fade;
  emit(p,col,.03+.02*loose,uShow);
}`);return l.uBurst={value:new e.Vector4},l.uBurstC={value:new e.Color},{all:u,birds:p,whales:m,kites:h,stars:g,skins:v,wake:b,burst:f(1100,`
uniform vec4 uBurst;uniform vec3 uBurstC;
void main(){
  float age=uBurst.w;if(age>.9){gone();return;}
  vec4 h=hash(uint(gl_VertexID),77u),h2=hash(uint(gl_VertexID),78u);
  float side=uBurst.y;
  float go=(1.-exp(-age*4.5))/4.5;
  vec3 p=uCarP+vec3(side*(1.9+h2.x*.5),.35+h2.y*1.1,(h2.z-.5)*4.4-1.);
  vec3 v=vec3(side*(h.x-.3)*14.,(h.y-.2)*11.,(h.z-.25)*34.);
  p+=v*go+vec3(0.,0.,age*7.);p.y=abs(p.y-age*age*3.);
  float a=pow(1.-age/.9,1.7);
  emit(p,mix(uBurstC,vec3(1.,.95,.9),step(.8,h.w))*a*(.6+h.w),.035,1.);
}`),motes:y,TN:20}}async function F({THREE:a,renderer:o,core:s,breathe:c}){let l=await e(o,s,c),u=s.live,d=a.Vector3,m=s.LOOP,g=performance.now(),_=e=>{let t=String(+e);return/[.e]/.test(t)?t:t+`.`},v=e=>({value:e}),y={uVE:l.U.uVE,uVD:l.U.uVD,uNoise:l.U.uNoise,uCam:v(new d),uTime:v(0),uS:v(0),uYear:v(0),uPx:v(900),uHigh:v(0),uBoost:v(0),uN:v(18),uDens:v(1),uMinPx:v(1.7),uCurl:v(0),uIri:v(0),uMir:v(0),uFar:v(232),uLoose:v(-1),uShow:v(1),uCarP:v(new d),uCarF:v(new d),uM:v(null),uRes:v(new a.Vector2(1,1)),uNear:v(Array.from({length:8},()=>new a.Vector4)),uIV:v(new a.Matrix4)},b=`precision highp float;precision highp int;precision highp sampler3D;
uniform vec3 uCam,uCarP,uCarF;uniform float uTime,uS,uYear,uPx,uHigh,uBoost,uCurl,uIri,uMir,uFar,uLoose,uShow;
${s.PATH_GLSL}
// 2072 on: far ahead the street lifts and rolls up into the sky
float lift(float d){float a=max(d-105.,0.);return uCurl*a*a/(330.+a*.35);}
vec3 iri(float x){return .62+.38*cos(6.28318*(x+vec3(0.,.33,.64)));}
// the last years: mother of pearl that stays warm (gold, rose, violet), never green
vec3 iriW(float x){float p=fract(x)*3.;vec3 g=vec3(1.45,.74,.16),r=vec3(1.55,.30,.52),w=vec3(.62,.40,1.55);
  return p<1.?mix(g,r,smoothstep(0.,1.,p)):p<2.?mix(r,w,smoothstep(0.,1.,p-1.)):mix(w,g,smoothstep(0.,1.,p-2.));}
// the air of this world, shared by the sky, the haze on bodies and the road
vec3 airC(vec3 d){float e=max(d.y,0.),fw=max(-d.z,0.);
  vec3 c=mix(vec3(.022,.034,.080),vec3(.0045,.0080,.026),smoothstep(0.,.6,e));
  c+=vec3(.040,.026,.056)*exp(-e*11.)*(.3+.7*fw*fw*fw*fw)+vec3(.085,.052,.048)*exp(-e*24.-pow(d.x*3.2,2.))*fw;
  c+=uIri*(vec3(.075,.030,.036)*exp(-e*3.2)+vec3(.13,.068,.030)*exp(-e*9.)*fw+vec3(.012,.004,.022));
  return c;}
`,x=b+`uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec4 hash(uint a,uint b){uvec3 q=pcg(uvec3(a,b,a^0x5bd1u));return vec4(vec3(q>>8u)/16777216.,float((q.x^q.z)&0xffffffu)/16777216.);}
uniform mat4 viewMatrix,projectionMatrix;uniform float uMinPx;out vec3 vC;
void gone(){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vC=vec3(0.);}
void emit(vec3 p,vec3 col,float size,float a){
  if(uMir>.5){if(p.y<.02){gone();return;}}
  vec4 mv=viewMatrix*vec4(p,1.);float z=-mv.z;if(z<.6||a<=0.){gone();return;}
  float px=uPx*size/z;if(px<uMinPx){a*=pow(px/uMinPx,1.1);px=uMinPx;}
  gl_Position=projectionMatrix*mv;gl_PointSize=min(px,48.);vC=col*a*exp(-max(z-40.,0.)*.0016);
}
`,S=`precision highp float;in vec3 vC;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=exp(-r*2.6)-.074;o=vec4(vC*a*1.3,0.);}`,C={transparent:!0,depthWrite:!1,depthTest:!0,blending:a.CustomBlending,blendSrc:a.OneFactor,blendDst:a.OneFactor,blendSrcAlpha:a.ZeroFactor,blendDstAlpha:a.OneFactor},w=(e,t,n={})=>new a.RawShaderMaterial({glslVersion:a.GLSL3,uniforms:y,vertexShader:e,fragmentShader:t,...n}),T=b+`uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec4 hash(uint a,uint b){uvec3 q=pcg(uvec3(a,b,a^0x5bd1u));return vec4(vec3(q>>8u)/16777216.,float((q.x^q.z)&0xffffffu)/16777216.);}
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform float uN,uDens,uMinPx;
in vec4 aO,aU,aV,aC;
float vdc(int i){i=((i&0x55)<<1)|((i&0xAA)>>1);i=((i&0x33)<<2)|((i&0xCC)>>2);i=((i&0x0F)<<4)|((i&0xF0)>>4);return float(i)/256.;}
const float K=${p.toFixed(10)};
struct G{vec3 p;vec3 c;float size;float a;};
// 2068: whole bays of the upper floors turn like pages of a book
void turn(inout vec3 p,vec3 o,inout float br){
  if(uYear<=18.)return;
  float s=-o.z,hinge=floor(s/7.)*7.,lat=o.x-pathX(s),sd=lat<0.?-1.:1.;
  float ph=fract(hinge*.0071-uTime*.11+sd*.27),a=smoothstep(0.,.16,ph)*smoothstep(.46,.24,ph)*1.25*smoothstep(18.,18.8,uYear);
  if(a>0.){float ds=-p.z-hinge;p.z=-hinge-ds*cos(a);p.x-=sd*ds*sin(a);br*=1.+a*1.1;}
}
bool grain(int i,out G g){
  float tier=aU.w;if(uYear<tier)return false;
  int kk=int(aO.w+.5),kind=kk&15;bool page=kk>=16;
  vec3 o=aO.xyz*K+vec3(0.,0.,modelMatrix[3].z),u=aU.xyz*K,w=aV.xyz*K;
  float share=(kind==0||kind==7||kind==8||kind==3||kind==10||kind==5||kind==6)?w.x:1.;
  float dist=distance(o,uCam),dl=clamp(27./dist,.085,1.);
  if(dist<300.&&kind!=5&&kind!=6){vec4 cl=projectionMatrix*viewMatrix*vec4(o+vec3(0.,lift(-o.z-uS),0.),1.);float m=18.+(dist>(uFar-150.)?14.:0.);if(cl.w<-m||abs(cl.x)>cl.w*1.15+m*1.6||cl.y>cl.w*1.15+m*1.8)return false;}
  float want=uN*dl*share*uDens*(.84+.16*smoothstep(1.,1.5,uYear));
  float lod=clamp(want-float(i),0.,1.);if(lod<=0.)return false;
  uint seed=uint(int(aV.w)+32768);
  vec4 h=hash(seed,uint(i)),hs=hash(seed,977u);
  vec3 p;vec3 col=aC.rgb*aC.rgb*${_(4)};float size=aC.a*.255,br=1.;
  if(kind==0||kind==7||kind==8){
    float t=fract(vdc(i)+hs.x*.02+.5/max(want,1.)+(h.w-.5)*.035);p=o+u*t+(h.xyz-.5)*(h.z>.9?.16:.034);br=.55+1.1*h.y*h.y;
    if(kind==8){float s=-p.z;p.y+=sin(s*.21-uTime*1.7+o.x)*.55;p.x+=sin(s*.093-uTime*.9+o.y)*.8;br*=.7+.6*pow(.5+.5*sin(s*.6-uTime*5.),3.);}
  } else if(kind==1||kind==9||kind==4){
    vec2 q=fract(hs.xy+float(i)*vec2(.7548776662,.5698402910));q+=(h.xy-.5)*.035;p=o+u*q.x+w*q.y;
    if(kind==1){br=mix(1.55,.45,q.y)*(.45+1.1*h.z);}
    else if(kind==9){br=(.45+1.1*smoothstep(.55,0.,q.y)+.5*smoothstep(.75,.95,q.y))*(.6+.8*h.z);}
    else {float s=-p.z;vec3 t=iri(sin(p.y*.42+uTime*.33+sin(s*.7-uTime*.5))*.22+sin(s*.31+uTime*.21)*.18+hs.z);col=mix(col,t*.45,.55);br=.55+.9*pow(.5+.5*sin(p.y*1.1-uTime*1.4+sin(s*.9+uTime*.6)*1.8),2.);}
  } else if(kind==2){
    vec2 q=fract(hs.xy+float(i)*vec2(.7548776662,.5698402910));vec3 n=normalize(cross(u,w));
    p=o+u*q.x+w*q.y+(h.xyz-.5)*vec3(.55,.75,.55)+n*(h.w-.5)*.10;br=.45+1.9*h.z*h.z*h.z;
  } else if(kind==3||kind==10){
    vec3 d=h.xyz*2.-1.;d/=max(length(d),.2);p=o+d*pow(h.w,.4)*u;br=.55+.9*h.z;
    if(kind==10){p.x+=sin(uTime*.8+o.z+h.y*3.)*.06;p.y+=sin(uTime*1.1+o.x+h.x*3.)*.04;col=mix(col,vec3(1.,.93,.96),step(.86,h.x)*.7);}
  } else if(kind==5){
    float ph=fract(h.x+uTime*(.045+.035*h.y));vec3 sp=(h.yzw-.5)*vec3(3.,1.6,4.);
    p=o+sp+vec3(u.x*ph+sin(uTime*1.3+h.z*20.)*.55,-u.y*ph,u.z*ph+cos(uTime+h.w*20.)*.5);if(p.y<.25)return false;br=sin(3.14159*ph)*1.5;
  } else {
    float ph=fract(hs.x+uTime*(.022+.016*hs.y));
    p=o+vec3(sin(ph*7.+hs.z*9.)*u.x,ph*u.y,sin(ph*5.+hs.w*9.)*u.z);
    vec3 d=h.xyz*2.-1.;d/=max(length(d),.2);p+=d*pow(h.w,.4)*vec3(.20,.27,.20);br=smoothstep(0.,.08,ph)*(1.-ph)*(1.+.8*step(.7,h.y));
  }
  if(page)turn(p,o,br);
  float d=-p.z-uS;
  // taking shape: the grains stream in along a turning arc and settle with a little overshoot
  float f=clamp((uFar-d-h.x*58.-p.y*.9)/88.,0.,1.);
  float loose=clamp((uLoose-d-h.y*13.)/22.,0.,1.);
  float k=max(1.-f,loose);
  float settle=sin(3.14159*clamp((f-.66)/.34,0.,1.));
  if(k>0.||settle>0.){
    float s=-p.z,side=p.x>pathX(s)?1.:-1.;
    vec3 off=vec3(side*(1.+h.z*8.),1.5+h.w*9.-p.y*.18,-(2.+h.y*12.));
    float an=(k*3.2+h.x*1.3)*side;off.xy=mat2(cos(an),sin(an),-sin(an),cos(an))*off.xy;
    vec3 n=vec3(sin(s*.071+p.y*.19+uTime*.23+h.y*2.),sin(s*.053+p.x*.17-uTime*.19+h.z*2.),sin(p.y*.23+p.x*.11+uTime*.17+h.x*2.));
    n+=.5*sin(n.yzx*2.3+uTime*.31);
    float e=k*k*(3.-2.*k);
    p+=(off+n*4.5)*e-off*settle*.022;
    p.y=max(p.y,.3+h.w*3.*k);
    // dust keeps only a memory of its colour
    float lum=dot(col,vec3(.3,.6,.1));
    col=mix(col,vec3(.62,.66,1.35)*(lum*.6+.07),e*.72);br*=mix(1.,.5,e)*(1.+1.3*settle*step(.8,h.w));
    size*=1.+e*.35;
  }
  // the years
  if(kind==1){float wm=smoothstep(2.,2.6,uYear);col=mix(vec3(1.02,1.14,1.55)*dot(col,vec3(.3,.6,.1)),col,wm);}
  if(kind==7){float cm=smoothstep(4.,4.6,uYear);col=mix(vec3(1.0,1.08,1.35)*dot(col,vec3(.35,.55,.2))*1.25,col,cm);}
  br*=smoothstep(tier,tier+.7,uYear+step(tier,0.));
  if(h.w>.972){float gl=smoothstep(5.,5.6,uYear);float tw=pow(.5+.5*sin(uTime*(1.2+h.y*2.2)+h.x*60.),10.);br*=1.+gl*tw*5.;size*=1.+gl*tw*.5;col=mix(col,vec3(dot(col,vec3(.34,.56,.1))+.12),gl*tw*.5);}
  float l=dot(col,vec3(.3,.6,.1));col=max(mix(vec3(l),col,1.06+.22*smoothstep(16.,16.8,uYear)),0.);
  if(uIri>0.){vec3 t=iriW(p.y*.021+d*.0042+uTime*.035+hs.y*.12);col=mix(col,t*l*1.55,uIri*(kind==1||kind==9?.25:.68));br*=1.+uIri*(.18+.3*smoothstep(60.,220.,d));}
  p.y+=lift(d);
  br*=1.-smoothstep(430.,560.,d);
  g.p=p;g.c=col*br*2.1;g.size=size*pow(dl,-.34)*(.95+.55*h.y*h.y*h.y);g.a=lod*pow(dl,-.22);
  return true;
}
`,E=T+`out vec3 vC;
void main(){
  G g;gl_PointSize=0.;vC=vec3(0.);
  if(!grain(gl_VertexID,g)||(uMir>.5&&g.p.y<.05)){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec4 mv=viewMatrix*vec4(g.p,1.);float z=-mv.z;if(z<.7){gl_Position=vec4(2.,2.,2.,1.);return;}
  float coc=clamp(1.-(z-1.5)/9.,0.,1.);coc*=coc; // the near grains go soft and large
  float size=g.size*(1.+coc*2.6),a=g.a/(1.+coc*5.5);
  float px=uPx*size/z;if(px<uMinPx){a*=pow(px/uMinPx,.9);px=uMinPx;}
  gl_Position=projectionMatrix*mv;gl_PointSize=min(px,44.);
  float T=exp(-max(z-28.,0.)*.0046);
  vC=mix(vec3(.16,.18,.46)*(dot(g.c,vec3(.3,.6,.1))+.08)*2.,g.c,T)*a*mix(.6,1.,T);
}`,D=T+`uniform sampler2D uNoise;out vec2 vQ;out vec3 vC,vW;flat out float vKind;
void main(){
  vQ=vec2(0.);vC=vW=vec3(0.);vKind=0.;gl_Position=vec4(2.,2.,2.,1.);
  int kk=int(aO.w+.5),kind=kk&15;bool page=kk>=16;
  if(!(kind==1||kind==2||kind==4||kind==9)||uYear<aU.w)return;
  vec3 o=aO.xyz*K+vec3(0.,0.,modelMatrix[3].z),u=aU.xyz*K,w=aV.xyz*K;
  int c=gl_VertexID%6;vec2 q=vec2((c==1||c==2||c==4)?1.:0.,(c==2||c==4||c==5)?1.:0.);
  if(kind==1)q=q*1.5-.25;
  vec3 p=o+u*q.x+w*q.y;float br=1.;if(page)turn(p,o,br);
  br=br>1.?max(0.,1.-(br-1.)*2.6):1.;
  float d=-p.z-uS;
  float a=smoothstep(.66,1.,(uFar-d-29.-p.y*.9)/88.)*(1.-clamp((uLoose-d-6.)/20.,0.,1.));
  a*=(1.-smoothstep(200.,330.,d))*(1.-.6*uBoost);if(a<=0.)return;
  vec4 hs=hash(uint(int(aV.w)+32768),977u);
  vec3 col=aC.rgb*aC.rgb*${_(4)};float l=dot(col,vec3(.3,.6,.1));
  if(kind==1){col=mix(vec3(1.02,1.14,1.55)*l,col,smoothstep(2.,2.6,uYear));col*=.082*(.55+.9*hs.z);}
  else if(kind==9){col*=.045*(.7+.6*hs.z);}
  else if(kind==4){vec3 t=iri(sin(p.y*.42+uTime*.33-p.z*.31)*.22+hs.z*.3+uTime*.02);col=mix(col,t*.45,.55)*.16;}
  else col*=.024;
  col=max(mix(vec3(dot(col,vec3(.3,.6,.1))),col,1.06+.22*smoothstep(16.,16.8,uYear)),0.);
  if(uIri>0.){vec3 t=iriW(p.y*.021+d*.0042+uTime*.035);col=mix(col,t*dot(col,vec3(.3,.6,.1))*1.7,uIri*(kind==1||kind==9?.25:.68));}
  p.y+=lift(d);
  vQ=q;vC=col*a*br;vW=vec3(p.x,p.y,mod(-p.z,${_(s.LOOP)}));vKind=float(kind);
  if(uMir>.5&&p.y<.05)return;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,O=T+`uniform vec2 uRes;out vec3 vC;
void main(){
  G g;vC=vec3(0.);int i=gl_VertexID/6,c=gl_VertexID%6;
  if(!grain(i*3+1,g)){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec4 h=hash(uint(int(aV.w)+32768),uint(i)+313u);
  float len=uBoost*(1.5+9.*h.x*h.x);
  mat4 VP=projectionMatrix*viewMatrix;vec4 a=VP*vec4(g.p,1.),b=VP*vec4(g.p+vec3(0.,0.,-len),1.);
  if(a.w<1.||b.w<1.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 pa=a.xy/a.w*uRes,pb=b.xy/b.w*uRes,dir=pb-pa;float ln=length(dir);dir=ln>1e-3?dir/ln:vec2(0.,1.);
  vec2 nr=vec2(-dir.y,dir.x);
  int end=(c==2||c==4||c==5)?1:0;float sd=(c==1||c==3||c==4)?1.:-1.;
  vec4 q=end==1?b:a;q.xy+=nr*sd*1.1/uRes*q.w;
  float z=(end==1?b:a).w;
  vC=g.c*uBoost*(end==1?0.:.85)*min(1.,ln/12.)*exp(-max(a.w-30.,0.)*.008)*smoothstep(1.,6.,a.w);
  gl_Position=q;
}`,k=await N(c),A=new a.Scene;A.matrixWorldAutoUpdate=!1;let ee={},j={};for(let e in h)ee[e]=w(E,S,C),ee[e].uniforms={...y,uN:v(h[e])};for(let e of[`line`,`cloud`])j[e]=w(O,`precision highp float;in vec3 vC;out vec4 o;void main(){o=vec4(vC,0.);}`,{...C,side:a.DoubleSide}),j[e].uniforms={...y,uN:v(h[e])};let M=w(D,`precision highp float;uniform sampler2D uNoise;in vec2 vQ;in vec3 vC,vW;flat in float vKind;out vec4 o;
void main(){
  int k=int(vKind+.5);float m=1.;
  float n=texture(uNoise,vec2(vW.z*.043+vW.x*.011,vW.y*.061)).r;
  if(k==1){
    vec2 e=abs(vQ-.5);float core=(1.-smoothstep(.40,.52,e.x))*(1.-smoothstep(.40,.52,e.y)),halo=exp(-dot(max(e-.42,0.),max(e-.42,0.))*60.);
    m=core*mix(1.5,.55,vQ.y)*(1.-.55*(1.-smoothstep(.012,.05,e.x)))+(halo-core)*.16;
  }else if(k==2){
    float fl=fract((vW.y-4.6)/3.2);
    m=(.25+1.5*n*n)*(.75+.6*exp(-fl*4.));
  }else if(k==9){ // a lit room: frames, shelves and soft shapes inside
    float nf=texture(uNoise,vec2(vW.z*.11,vW.y*.34)).r,mull=smoothstep(.012,.035,abs(fract(vQ.x*3.)-.5)*-1.+.5),shelf=.8+.2*smoothstep(.45,.55,fract(vQ.y*3.6+.2));
    m=(.30+1.35*(1.-smoothstep(0.,.8,vQ.y))+.7*smoothstep(.8,.97,vQ.y))*(.65+.75*smoothstep(.2,.8,nf))*mix(.45,1.,mull)*shelf*smoothstep(0.,.05,vQ.x)*smoothstep(1.,.95,vQ.x);}
  else m=.6+.9*n;
  o=vec4(vC*m,0.);
}`,{...C,side:a.DoubleSide});M.uniforms={...y,uN:v(1)};let F=new a.BufferAttribute(new Float32Array(256),1),I=new a.Sphere(new d,1e5),L=[],R=[],z=[],B=0,V=0;for(let e of k){let t=[];for(let n in h){let r=e[n];if(!r.n)continue;B+=r.n,V+=r.n*28;let i=new a.InstancedInterleavedBuffer(r.g.slice(0,r.n*12),12),o=new a.InstancedBufferAttribute(r.c.slice(0,r.n*4),4,!0);i.onUpload(function(){this.array=null}),o.onUpload(function(){this.array=null});let s={aO:new a.InterleavedBufferAttribute(i,4,0),aU:new a.InterleavedBufferAttribute(i,4,4),aV:new a.InterleavedBufferAttribute(i,4,8),aC:o},c=(e,t,n)=>{let i=new a.InstancedBufferGeometry;i.setAttribute(`position`,F);for(let e in s)i.setAttribute(e,s[e]);i.instanceCount=r.n,i.boundingSphere=I;let o=new t(i,e);return o.frustumCulled=!1,o.matrixAutoUpdate=!1,o.renderOrder=n,A.add(o),o};if(t.push({k:n,m:c(ee[n],a.Points,5)}),n===`fill`||n===`dust`){let t=c(M,a.Mesh,4);t.geometry.setDrawRange(0,6),z.push({s:e.s,m:t})}j[n]&&R.push({k:n,s:e.s,m:c(j[n],a.Mesh,7)})}L.push({s:e.s,list:t}),e.line=e.fill=e.cloud=e.dust=null,await c()}let H=[b+`uniform mat4 modelMatrix,viewMatrix,projectionMatrix;in vec4 position,normal;out vec3 vW,vN,vR;flat out int vM;
void main(){vM=int(position.w+.5);vec4 w=modelMatrix*vec4(position.xyz,1.);float s=-w.z;vR=vec3(w.x-pathX(s),w.y,s);vW=w.xyz;vN=normal.xyz;w.y+=lift(s-uS);gl_Position=projectionMatrix*viewMatrix*w;}`,b+i(s).replace(s.PATH_GLSL,``)+`uniform sampler2D uM;uniform vec2 uRes;
vec3 mirror(vec3 w,float ct,float spread){vec2 uv=gl_FragCoord.xy/uRes;uv.y=1.-uv.y;vec3 a=vec3(0.);float W=0.,lod=clamp(log2(1.+spread*90.),.3,3.);
  for(int i=0;i<5;i++){float t=(float(i)-1.8)/3.,k=exp(-t*t*2.);a+=textureLod(uM,uv+vec2(0.,t*spread),lod).rgb*k;W+=k;}
  return a/W;}
in vec3 vW,vN,vR;flat in int vM;out vec4 o;
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
void main(){
  float d=vR.z-uS;
  // the body condenses cube by cube behind the grains, and comes apart again far behind
#ifdef DISSOLVE
  float f=(uFar-52.-d-vR.y*.9)/64.;f=min(f,1.-(uLoose-6.-d)/22.);
  if(f<1.&&h3(floor(vec3(vR.x,vR.y,mod(vR.z,${_(s.LOOP)}))/.85))>f)discard;
#endif
  vec3 V=uCam-vW;float dist=length(V);V/=dist;vec3 N=normalize(vN);float nv=abs(dot(N,V));
  vec3 D;vec3 E=light(vR+vec3(N.x,0.,-N.z)*.6,D);float el=dot(E,vec3(.3,.6,.1));
  vec3 c=vec3(.0008,.0014,.0050)*(1.+.7*max(N.y,0.)+.5*abs(N.z))+mix(vec3(el),E,.6)*vec3(.55,.66,1.1)*.0028*(.35+max(dot(N,D),0.));
  c+=vec3(.004,.008,.024)*pow(1.-nv,3.);
  if(vM==9&&N.y>.9&&uMir<.5){c*=.6;c+=mirror(vW,V.y,.03)*(.05+.6*pow(1.-max(V.y,0.),4.));}
  if(uIri>0.)c+=uIri*vec3(.012,.004,.012)*(.5+.5*N.y);
  vec3 r=-V;c=mix(airC(r),c,exp(-max(dist-20.,0.)*.0075));
  o=vec4(c,0.);}`],te={side:a.DoubleSide,polygonOffset:!0,polygonOffsetFactor:1.5,polygonOffsetUnits:8},ne=w(H[0],H[1],te),U=w(H[0],`#define DISSOLVE
`+H[1],te),W=l.cityMeshes({lit:ne});for(let e of W.list)for(let t of e.m)t.frustumCulled=!1;A.add(W.group);function re(e,t,n){W.view(e,t,n,-100,-100);let r=y.uFar.value-190,i=y.uLoose.value-6;for(let t of W.list){let n=s.mod(t.s-e+m/2,m)-m/2,a=n+26<r&&n-26>i;for(let e of t.m)e.material=a?ne:U}}let ie=(()=>{let e=[],t=[];for(let t=0;t<=440;t++){let n=t/440*2-1,r=Math.sign(n)*Math.abs(n)**1.6*720;for(let t of[-7.1,0,7.1])e.push(t,0,r)}for(let e=0;e<440;e++)for(let n=0;n<2;n++){let r=e*3+n;t.push(r,r+1,r+3,r+1,r+4,r+3)}let n=new a.BufferGeometry;n.setAttribute(`position`,new a.Float32BufferAttribute(e,3)),n.setIndex(t);let r=w(b+`uniform mat4 viewMatrix,projectionMatrix;in vec3 position;out vec3 vW;out vec2 vR;
void main(){float s=floor(uS)+position.z;vR=vec2(position.x,s);vW=vec3(pathX(s)+position.x,0.,-s);gl_Position=projectionMatrix*viewMatrix*vec4(vW+vec3(0.,lift(s-uS),0.),1.);}`,b+`uniform sampler2D uM;uniform vec2 uRes;
vec3 mirror(vec3 w,float ct,float spread){vec2 uv=gl_FragCoord.xy/uRes;uv.y=1.-uv.y;vec3 a=vec3(0.);float W=0.,lod=clamp(log2(1.+spread*90.),.3,3.);
  for(int i=0;i<5;i++){float t=(float(i)-1.8)/3.,k=exp(-t*t*2.);a+=textureLod(uM,uv+vec2(0.,t*spread),lod).rgb*k;W+=k;}
  return a/W;}
uniform vec4 uNear[8];uniform sampler2D uNoise;in vec3 vW;in vec2 vR;out vec4 o;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec2 r=vR;vec3 V=uCam-vW;float dist=length(V);V/=dist;float ct=max(V.y,.002),x=abs(r.x),d=r.y-uS;
  float sm=mod(r.y,${_(s.LOOP)});
  vec3 c=vec3(.0016,.0029,.0095);
  float F=.035+.965*pow(1.-ct,4.2),deep=smoothstep(9.,9.6,uYear);
  if(uMir<.5){vec3 m=mirror(vW,ct,.010+.035*ct+.012*uBoost);
    float n=texture(uNoise,vec2(r.x*.11,sm*${(12/s.LOOP).toFixed(9)})).r;
    c+=m*(F*.85+.075)*(.85+.45*deep)*(.6+.8*smoothstep(.25,.75,n));}
  c+=airC(reflect(-V,vec3(0.,1.,0.)))*F*.55;
  // grains asleep inside the glass
  vec2 g=vec2(r.x*5.,sm*2.4),cell=floor(g),ff=fract(g)-.5;float hh=h2(cell);vec2 fw=fwidth(g);
  if(hh>.93){vec2 q=ff-(vec2(h2(cell+7.),h2(cell+13.))-.5)*.6;float rr=length(q/max(vec2(.13,.07),fw*.8));c+=vec3(.30,.40,.85)*exp(-rr*rr)*(.12+.5*step(.985,hh)*(.5+.5*sin(uTime*1.5+hh*300.)))*clamp(1.-max(fw.x,fw.y)*1.4,0.,1.);}
  // lines: they read first
  float aw=max(fwidth(r.x),1e-4),al=fwidth(r.y);
  #define LINE(off,w) smoothstep(w+aw,w-aw*.4,abs(x-off))
  float edge=LINE(6.66,.075),mid=LINE(.17,.055),lane=LINE(3.5,.07);
  float dash=smoothstep(0.,al+.01,fract(sm/13.)*13.)*smoothstep(al+.01,0.,fract(sm/13.)*13.-5.4);
  dash=mix(dash,.42,clamp(al/6.,0.,1.));
  float flowOn=smoothstep(8.,8.6,uYear),bead=pow(.5+.5*cos(6.28318*(sm*${(Math.round(s.LOOP*1.3)/s.LOOP).toFixed(9)}-uTime*5.2)),5.);
  float flow=mix(1.,mix(.58+1.45*bead,1.,clamp(al*1.7,0.,1.)),flowOn);
  float spk=mix(1.,.7+.6*h2(floor(vec2(r.x*38.,sm*9.))),clamp(1.-al*7.,0.,1.));
  vec3 ec=mix(vec3(.30,.78,1.05),vec3(.95,.55,1.),uIri),mc=vec3(1.10,.74,.34),lc=vec3(.80,.86,1.02);
  vec3 lines=ec*edge*.95+mc*mid*.80+lc*lane*dash*.82;
  c+=lines*flow*spk*(.7+.3*exp(-dist*.004));
  // a soft breath of light along the edges
  c+=ec*.045*exp(-abs(x-6.66)*3.4)+mc*.012*exp(-x*3.);
  // every car near lays a little of its colour on the glass
  for(int i=0;i<8;i++){vec4 n=uNear[i];if(n.w<.5)continue;float z=(r.y-n.y)*n.z,q=r.x-n.x;
    vec3 tc=n.z>0.?vec3(1.,.40,.16):vec3(.20,.62,1.);
    c+=tc*.060*exp(-q*q*.55-z*z*.05)+vec3(1.,.04,.08)*.07*exp(-q*q*1.1-pow(z+3.0,2.)*.3)*step(0.,n.z)+vec3(.7,.85,1.)*.20*exp(-q*q*.8-pow(z-4.,2.)*.09)*step(n.z,0.);
    vec2 k=max(abs(vec2(q,z))-vec2(.8,2.),0.);c*=1.-.72*exp(-dot(k,k)*5.);}
  vec3 cr=vec3(-uCarF.z,0.,uCarF.x),cv=vW-uCarP;vec2 hq=vec2(dot(cv,cr),dot(cv,uCarF));vec2 cl=max(abs(hq)-vec2(.7,1.9),0.);
  c*=1.-.82*exp(-dot(cl,cl)*4.)*uShow;
  c+=vec3(1.,.03,.07)*uShow*(.085*exp(-hq.x*hq.x*.8-hq.y*hq.y*.09)+(.05+uBoost*.10)*exp(-hq.x*hq.x*1.5-pow(hq.y+3.1,2.)*.3));
  c=mix(airC(-V),c,exp(-max(dist-60.,0.)*.0028));
  o=vec4(c,0.);}`,{side:a.DoubleSide}),i=new a.Mesh(n,r);return i.frustumCulled=!1,i.renderOrder=2,A.add(i),i})(),G=new a.Mesh(new a.BufferGeometry().setAttribute(`position`,new a.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),w(`precision highp float;in vec3 position;uniform mat4 uIV;out vec3 d;void main(){vec4 w=uIV*vec4(position.xy,1.,1.);d=w.xyz/w.w;gl_Position=vec4(position.xy,1.,1.);}`,b+`uniform sampler2D uNoise;in vec3 d;out vec4 o;
void main(){
  vec3 r=normalize(d-uCam);float e=max(r.y,0.);
  vec3 c=airC(r);
  // slow veils of luminous dust, very far
  vec2 q=r.xz/(e+.32);
  float a=texture(uNoise,q*.085+vec2(uTime*.0016,0.)).r,b=texture(uNoise,q*.21-vec2(0.,uTime*.0022)).r;
  float veil=smoothstep(.42,.86,a*.66+b*.34);
  c+=vec3(.012,.017,.050)*veil*smoothstep(.02,.16,e)*(1.-smoothstep(.45,.9,e))+vec3(.040,.026,.046)*veil*exp(-e*8.)*max(-r.z,0.);
  float au=smoothstep(16.,17.,uYear);
  if(au>0.&&r.y>0.){
    float az=atan(r.x,-r.z);
    for(int i=0;i<2;i++){float fi=float(i);
      float line=.20+fi*.17+.055*sin(az*(2.3+fi)+uTime*.07+fi*2.)+.03*sin(az*5.7-uTime*.11);
      float t=r.y-line,band=exp(-pow(t/(t>0.?.11:.022),2.));
      float ray=.45+.55*smoothstep(.3,.8,texture(uNoise,vec2(az*.55+fi*.3+uTime*.004,fi*.37+t*.12)).r);
      vec3 col=mix(i==0?vec3(.10,.55,.62):vec3(.42,.22,.75),i==0?vec3(.45,.20,.60):vec3(.85,.28,.45),smoothstep(0.,.12,t));
      col=mix(col,iri(az*.21+t*1.6+uTime*.02)*.7,uIri*.8);
      c+=col*band*ray*.075*au*(1.+uIri*.9);}
  }
  o=vec4(c,0.);}`,{depthWrite:!1}));G.frustumCulled=!1,G.renderOrder=3,A.add(G);let K=e=>n.indexOf(e),ae=b+`uniform mat4 viewMatrix,projectionMatrix;in vec3 position;in vec4 normal,mat;in mat4 instanceMatrix;in vec3 instanceColor;in vec4 fx;
out vec3 vW,vN,vP,vCol;flat out int vM;flat out vec4 vF;flat out float vOn;
void main(){vM=int(mat.x+.5);vF=fx;vCol=instanceColor;vP=position;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(instanceMatrix)*normal.xyz;
  vOn=(mat3(instanceMatrix)*vec3(0.,0.,-1.)).z>0.?1.:0.;w.y+=lift(-w.z-uS);gl_Position=projectionMatrix*viewMatrix*w;}`,oe=b+`in vec3 vW,vN,vP,vCol;flat in int vM;flat in vec4 vF;flat in float vOn;out vec4 o;
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
// what the paint sees: a dark studio of light, two soft lamps and the glowing street at eye level
vec3 env(vec3 R){vec3 rr=vec3(-uCarF.z,0.,uCarF.x);vec3 q=vec3(dot(R,rr),R.y,dot(R,uCarF));
  vec3 c=airC(R)*2.5+vec3(.16,.19,.34)*exp(-abs(R.y)*7.)*(.6+.4*sin(q.z*9.+q.x*5.));
  c+=vec3(1.5,.95,1.05)*exp(-pow(length((q-normalize(vec3(-.62,.50,-.45)))*vec3(1.7,2.7,1.2)),2.)*3.)
    +vec3(.40,.86,1.35)*exp(-pow(length((q-normalize(vec3(.70,.36,-.35)))*vec3(1.7,2.9,1.2)),2.)*3.)
    +vec3(.85,.9,1.15)*exp(-pow((q.y-.80)*4.2,2.))*.75;
  return c;}
void main(){
  bool hero=vF.w>.5;vec3 N=normalize(vN),V=uCam-vW;float dist=length(V);V/=dist;if(dot(N,V)<0.)N=-N;
  float nv=max(dot(N,V),0.),fr=pow(1.-nv,4.);vec3 R=reflect(-V,N);vec3 c;
  if(hero){
    vec3 rr=vec3(-uCarF.z,0.,uCarF.x);
    vec3 L1=normalize(-uCarF*.55-rr*.62+vec3(0.,.75,0.)),L2=normalize(-uCarF*.5+rr*.75+vec3(0.,.45,0.));
    if(vM==${K(`paint`)}){
      vec3 red=vec3(.50,.0005,.006);
      c=red*(.05+.85*pow(max(dot(N,L1),0.),2.5)+.22*pow(max(dot(N,L2),0.),3.)+.06*max(N.y,0.));
      c+=env(R)*(.03+.62*fr)*mix(vec3(1.),vec3(1.,.22,.28),.45);
      c+=vec3(1.9,.80,.72)*pow(max(dot(R,L1),0.),70.)+vec3(.5,.95,1.4)*pow(max(dot(R,L2),0.),55.)*.6;
      c+=vec3(1.,.012,.03)*pow(1.-nv,2.6)*.16;
      // flecks: the paint too is made of light
      float h=h3(floor(vP*34.));c+=vec3(1.,.55,.55)*step(.955,h)*(.10+.9*pow(max(dot(R,normalize(vec3(h3(vec3(h))-.5,h-.2,.5))),0.),6.))*smoothstep(22.,9.,dist)*.8;
    } else if(vM==${K(`glass`)}){c=vec3(.002,.003,.010)+env(R)*(.035+.6*fr);}
    else if(vM==${K(`tail`)})c=vec3(1.,.010,.040)*4.2*vF.y;
    else if(vM==${K(`tailDim`)})c=vec3(1.,.02,.05)*1.7*vF.y;
    else if(vM==${K(`head`)})c=vec3(.85,.92,1.)*5.;
    else if(vM==${K(`drl`)})c=vec3(.62,.80,1.)*4.;
    else if(vM==${K(`rim`)}||vM==${K(`chrome`)}||vM==${K(`disc`)})c=env(R)*.55+vec3(.03,.035,.06);
    else if(vM==${K(`caliper`)})c=vec3(.9,.45,.02)*.4;
    else if(vM==${K(`rubber`)}||vM==${K(`liner`)})c=vec3(.004,.005,.012)+vec3(.05,.08,.18)*fr;
    else if(vM==${K(`carbon`)})c=vec3(.010,.012,.024)+env(R)*(.04+.5*fr);
    else if(vM==${K(`trim`)})c=vec3(.004)+env(R)*(.03+.6*fr);
    else if(vM==${K(`signal`)})c=vec3(.3,.11,.01);
    else c=vec3(.05,.05,.08);
    if(uHigh>0.)c*=1.+.4*uHigh;
  } else {
    // warm: going your way, seen from behind. cool: coming toward you
    vec3 tint=vOn>.5?vec3(.14,.56,1.15):vec3(1.15,.36,.11);
    float rim=pow(1.-nv,1.6),up=max(N.y,0.),far=smoothstep(30.,140.,dist);
    float strata=.5+.5*sin(vP.y*42.-uTime*3.+vP.z*1.3); // faint moving layers: it is light, not tin
    c=tint*(.022+.70*rim*rim*rim+mix(.05,.20,far)*up+mix(.02,.11,far)*smoothstep(.3,1.5,vP.y))*(1.+2.0*far);
    c+=tint*far*.20;
    c*=1.+(strata-.5)*.45*(1.-far);
    c+=vec3(1.,.93,.90)*pow(rim,5.)*.22;
    { // up close the body is a swarm of grains around a dim core
      float near=smoothstep(34.,9.,dist);
      if(near>0.){vec3 q=vP*19.,cell=floor(q);float n=h3(cell);vec3 f=fract(q)-.5;
        c=mix(c,c*.55+tint*(h3(cell+7.)>.60?.80*(.5+n):.0)*exp(-dot(f,f)*13.)*(.8+.4*sin(uTime*2.+n*40.)),near);}
    }
    if(vM==${K(`glass`)})c=c*.30+vec3(.003,.005,.014);
    else if(vM==${K(`rubber`)}||vM==${K(`liner`)}||vM==${K(`trim`)})c*=.14;
    else if(vM==${K(`rim`)})c*=.8;
    else if(vM==${K(`tail`)})c=vec3(1.,.035,.10)*4.6;
    else if(vM==${K(`head`)})c=vec3(.80,.92,1.)*5.5;
    else if(vM==${K(`drl`)})c=vec3(.62,.82,1.)*3.4;
    else if(vM==${K(`plain`)})c*=1.4;
    else if(vM==${K(`signal`)}){float on=vF.x*vP.x>0.?step(.45,fract(uTime*2.6)):0.;c=mix(c,vec3(1.,.62,.02)*7.,on);}
  }
  c=mix(airC(-V),c,exp(-max(dist-90.,0.)*.0030));
  o=vec4(c,1.);}`,se=w(ae,oe,{side:a.DoubleSide}),ce=w(ae,oe.replace(`o=vec4(c,1.);}`,`o=vec4(c,.86);}`),{transparent:!0,depthWrite:!1,blending:a.CustomBlending,blendSrc:a.SrcAlphaFactor,blendDst:a.OneMinusSrcAlphaFactor,blendSrcAlpha:a.ZeroFactor,blendDstAlpha:a.OneFactor}),q=l.carMeshes({body:se,glass:ce});q.body.renderOrder=q.wheels.renderOrder=1;for(let e of q.kinds)e.renderOrder=1;A.add(q.group),await c();let J=P({THREE:a,core:s,raw:w,ADD:C,HEAD:x,FS:S,cars:q,kit:l,scene:A,U:y}),le=(()=>{let e=new a.BufferGeometry,t=new a.BufferAttribute(new Float32Array(136),4).setUsage(a.DynamicDrawUsage),n=new a.BufferAttribute(new Float32Array(136),4).setUsage(a.DynamicDrawUsage);e.setAttribute(`position`,new a.BufferAttribute(new Float32Array(34),1)),e.setAttribute(`p`,t),e.setAttribute(`c`,n),e.boundingSphere=I;let r=new a.Points(e,w(x+`in vec4 p,c;void main(){vec3 q=p.xyz;q.y+=lift(-q.z-uS);vec4 mv=viewMatrix*vec4(q,1.);mv.z+=.5;float z=max(-mv.z,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(uPx*p.w/z,7.,64.);vC=c.rgb*exp(-z*.0022);}`,`precision highp float;in vec3 vC;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;o=vec4(vC*(exp(-r*14.)*.9+exp(-r*4.)*.13+exp(-abs(q.y)*14.-abs(q.x)*3.2)*.18)*(1.-r),0.);}`,C));return r.frustumCulled=!1,r.renderOrder=8,A.add(r),{m:r,a:t,c:n}})();function ue(e){let t=0,n=le.a,r=le.c,i=(e,i,a,o,s,c,l)=>{t<34&&(n.setXYZW(t,e,i,a,o),r.setXYZW(t++,s,c,l,0))},a=(e,t,n,r,a,o,s,c)=>{let l=-Math.sin(t),u=-Math.cos(t),d=Math.cos(t),f=-Math.sin(t);for(let t=-1;t<=1;t+=2)o&&i(e.x-l*n+d*c*t,r,e.z-u*n+f*c*t,1,o,.05*o,.12*o),s&&i(e.x+l*n+d*c*t,a,e.z+u*n+f*c*t,1.1,.7*s,.86*s,s)};u.blink||a(e.pos,e.yaw,2.36,.78,.6,.3+.5*u.boost,0,.66);for(let e of q.list){let t=-Math.cos(e.yaw)*(y.uCam.value.z-e.pos.z)>0;a(e.pos,e.yaw,2.4,.9,.72,t?0:.75,t?.7:0,.66)}le.m.geometry.setDrawRange(0,t),n.needsUpdate=r.needsUpdate=!0}let Y=r(o),de=()=>v(null),et=()=>v(new a.Vector2),tt=Y.pass(`uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);float W=0.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;vec3 s=texture(a,v+d*p).rgb;float l=max(s.r,max(s.g,s.b)),w=1./(1.+l*.3);s*=smoothstep(.10,.9,l);c+=s*w;W+=w;}o=vec4(c/W,1.);}`,{a:de(),p:et()}),nt=Y.pass(`uniform sampler2D a;uniform vec2 p;void main(){vec3 c=texture(a,v).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(a,v+d*p).rgb;}o=vec4(c/8.,1.);}`,{a:de(),p:et()}),rt=Y.pass(`uniform sampler2D a,b;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(a,v+d*p).rgb*2.+texture(a,v+vec2(d.x*(1.-float(i>>1))*2.,d.y*float(i>>1)*2.)*p).rgb;}o=vec4(c/12.*.75+texture(b,v).rgb*.6,1.);}`,{a:de(),b:de(),p:et()}),it=Y.pass(`uniform sampler2D a,b;uniform vec2 vp;uniform float t,boost,pulse,iriK,taps;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){
      vec4 m=texture(a,v);vec3 c=m.rgb;
      if(boost>.02&&m.a<.5){vec2 dv=(v-vp)*boost*.085;float r=smoothstep(.10,.55,length(v-vp)),j=h(gl_FragCoord.xy);vec3 s=c;float W=1.;
        for(float i=0.;i<taps;i++){float u=(i+j)/taps;vec4 k=texture(a,v-dv*u*r);float w=(1.-u*.7)*(1.-k.a);s+=k.rgb*w*(1.+dot(k.rgb,vec3(.6)));W+=w*(1.+dot(k.rgb,vec3(.6)));}c=s/W;}
      vec3 bl=texture(b,v).rgb;c+=bl*(.56+.1*iriK);
      vec2 q=v-.5;c*=1.-.34*smoothstep(.10,.55,dot(q,q));
      c*=1.18*(1.+pulse*.45);
      vec3 x=1.-exp(-c*1.12);
      float lm=max(x.r,max(x.g,x.b));x=mix(x,vec3(dot(x,vec3(.3,.55,.15))),smoothstep(.82,1.,lm)*.35);
      x=pow(x,vec3(1./2.2));
      x=mix(x,x*x*(3.-2.*x),.22);
      x+=(h(gl_FragCoord.xy+fract(t*3.7)*173.)-.5)/150.;
      o=vec4(clamp(x,0.,1.),1.);}`,{a:de(),b:de(),vp:v(new a.Vector2(.5,.5)),t:y.uTime,boost:y.uBoost,pulse:v(0),iriK:y.uIri,taps:v(12)}),at=0,ot=0,X=-1,Z,st,ct,Q=[],lt=[],ut=1,dt=1;function en(e,n,r){if(e===at&&n===ot&&r===X&&Z)return;at=e,ot=n,X=r;for(let e of[Z,st,ct,...Q,...lt])e?.dispose();Z=t(e,n,{depthBuffer:!0,samples:[0,2,2][r],depthTexture:new a.DepthTexture(e,n,a.UnsignedIntType)});let i=r>1?.34:.28;ut=Math.max(2,e*i|0),dt=Math.max(2,n*i|0),st=t(ut,dt,{depthBuffer:!0,generateMipmaps:!0,minFilter:a.LinearMipmapLinearFilter}),ct=new a.WebGLRenderTarget(e,n,{depthBuffer:!1});let o=r?4:3;Q=[],lt=[];for(let r=0;r<o;r++){let i=4*2**r;Q.push(t(Math.max(2,e/i|0),Math.max(2,n/i|0))),lt.push(t(Math.max(2,e/i|0),Math.max(2,n/i|0)))}it.uniforms.taps.value=r>1?12:r?8:5}function tn(){tt.uniforms.a.value=Z.texture,tt.uniforms.p.value.set(1/at,1/ot),Y.run(tt,Q[0]);for(let e=1;e<Q.length;e++)nt.uniforms.a.value=Q[e-1].texture,nt.uniforms.p.value.set(1/Q[e-1].width,1/Q[e-1].height),Y.run(nt,Q[e]);let e=Q[Q.length-1];for(let t=Q.length-2;t>=0;t--)rt.uniforms.a.value=e.texture,rt.uniforms.b.value=Q[t].texture,rt.uniforms.p.value.set(1/e.width,1/e.height),Y.run(rt,lt[t]),e=lt[t];return e.texture}let nn=0;function rn(e,t,n,r,i){for(let a of L){let o=s.mod(a.s-e+m/2,m)-m/2,c=o>-t-26&&o<n+26,l=-(e+o),u=Math.max(6,Math.abs(l-r)-27),d=Math.min(1,Math.max(.085,27/u));for(let e of a.list){if(e.m.visible=c,!c)continue;e.m.position.z=l,e.m.updateMatrix(),e.m.matrixWorld.copy(e.m.matrix);let t=Math.max(1,Math.ceil(h[e.k]*d*i));e.m.geometry.setDrawRange(0,t),nn+=t*e.m.geometry.instanceCount}}}function an(e,t,n){for(let r of z){let i=s.mod(r.s-e+m/2,m)-m/2,a=i>-t-26&&i<n+26;r.m.visible=a,a&&(r.m.position.z=-(e+i),r.m.updateMatrix(),r.m.matrixWorld.copy(r.m.matrix))}}function on(e,t,n){for(let r of R){let i=s.mod(r.s-e+m/2,m)-m/2,a=t&&i>-40&&i<110;r.m.visible=a,a&&(r.m.position.z=-(e+i),r.m.updateMatrix(),r.m.matrixWorld.copy(r.m.matrix),r.m.geometry.setDrawRange(0,6*Math.ceil((r.k===`line`?3:4)*n)))}}let $=new a.PerspectiveCamera,sn=new a.Matrix4().makeScale(1,-1,1),cn=new a.Color,ln=new d,un=[];$.matrixAutoUpdate=$.matrixWorldAutoUpdate=!1;let dn=9,er=1,tr={strokes:B,mb:+(V/1048576).toFixed(2),createMs:Math.round(performance.now()-g)};return{render:function(e,t){Z||en(u.W,u.H,u.level);let n=q.pose(e),r=n.s,i=u.high>.2,a=u.year-2050,c=s.clamp(u.k*26,a,a+.999),l=s.smooth(21.4,26,c),d=s.smooth(21.6,25.6,c),f=[.6,1.1,2.1][X];y.uCam.value.copy(t.position),y.uTime.value=e%900,y.uS.value=r,y.uYear.value=c,y.uHigh.value=u.high,y.uBoost.value=u.boost,y.uCurl.value=l,y.uIri.value=d,y.uCarP.value.copy(n.pos),y.uCarF.value.set(-Math.sin(n.yaw),0,-Math.cos(n.yaw)),y.uNear.value=q.near,y.uFar.value=196+200*l,y.uLoose.value=-2-62*s.clamp((u.high-.15)*2.5),y.uShow.value=+!u.blink,y.uMinPx.value=[1.9,1.8,1.65][X],y.uIV.value.copy(t.matrixWorld).multiply(t.projectionMatrixInverse);let p=Math.tan(t.fov*Math.PI/360),m=ot/(2*p);if(!un.length)for(let e=0;e<J.TN;e++)un.push(y.uTrail.value[e]);for(let t=0;t<J.TN;t++){let n=s.carState(e-t*(.006+.004*u.boost));un[t].set(n.pos.x,0,n.pos.z,n.yaw)}if(u.close<dn-.02&&u.close<.5){er=u.closeSide||1;let e=1e9,t=1;for(let i of q.list){let a=Math.abs(i.s-r)+Math.abs(i.pos.x-n.pos.x-er*2.4)*3;a<e&&(e=a,t=i.dir)}y.uBurstC.value.setRGB(t<0?.3:1.3,t<0?.75:.55,t<0?1.3:.25)}dn=u.close,y.uBurst.value.set(0,er,0,u.close<.9?u.close:9),J.burst.visible=u.close<.9,J.wake.visible=!u.blink&&!i;for(let e=0;e<J.skins.length;e++){let t=J.skins[e];t.geometry.instanceCount=q.kinds[e].count,t.visible=q.kinds[e].count>0}J.birds.visible=c>=7,J.whales[0].visible=c>=15,J.whales[1].visible=c>=19,J.kites.visible=c>=12;for(let e of J.stars)e.visible=c>=20&&!i;ue(n),nn=0,o.getClearColor(cn);let h=o.getClearAlpha(),g=o.autoClear;o.autoClear=!1,o.setClearColor(0,0);let _=[ie,G,J.birds,J.wake,J.burst,...J.stars,...J.skins,le.m];if(X>0){let e=_.map(e=>e.visible);for(let e of _)e.visible=!1;re(r,i?120:6,i?20:90),rn(r,i?200:4,i?20:250,t.position.z,f*.32),on(r,!1,0),an(r,i?200:4,i?20:180),$.matrixWorld.copy(sn).multiply(t.matrixWorld).multiply(sn),$.matrixWorldInverse.copy($.matrixWorld).invert(),$.projectionMatrix.copy(t.projectionMatrix),$.projectionMatrixInverse.copy(t.projectionMatrixInverse),y.uMir.value=1,y.uM.value=null,y.uPx.value=st.height/(2*p),y.uMinPx.value=1.4,o.setRenderTarget(st),o.clear(),o.render(A,$),_.forEach((t,n)=>{t.visible=e[n]}),y.uMir.value=0,y.uMinPx.value=[1.9,1.8,1.65][X]}y.uPx.value=m,y.uRes.value.set(at,ot),y.uM.value=X>0?st.texture:null,i?(re(r,130,60),rn(r,480,40,t.position.z,f*.8)):(re(r,14,200+190*l),rn(r,18,[360,450,540][X],t.position.z,f)),on(r,u.boost>.02&&!i,f),i?an(r,200,40):an(r,18,330),o.setRenderTarget(Z),o.clear(),o.render(A,t),tr.drawn=nn;let v=tn();ln.set(s.pathX(r+90),1.5+(n.pos.y||0),-(r+90)).project(t);let b=it.uniforms;return b.a.value=Z.texture,b.b.value=v,b.vp.value.set(ln.x*.5+.5,ln.y*.5+.5),b.pulse.value=u.pulse,Y.run(it,ct),o.setRenderTarget(null),o.setClearColor(cn,h),o.autoClear=g,{color:ct.texture,depth:Z.depthTexture}},resize:en,warm:async function(e){Z||en(u.W,u.H,u.level);let n=s.makeCamera();n.position.set(0,3,8),n.updateMatrixWorld(),await o.compileAsync(A,n),await e();let r=t(4,4,{depthBuffer:!0}),i=[...A.children.filter(e=>e!==W.group),...W.group.children];for(let e of i)e.visible=!1;let a=[];for(let e=0;e<f;e++)a.push([...L[e]?.list.map(e=>e.m)||[],...R.filter(t=>t.s===L[e]?.s).map(e=>e.m),...z.filter(t=>t.s===L[e]?.s).map(e=>e.m),...W.list[e].m]);for(let t=0;t<a.length;t++){for(let e of a[t])e.visible=!0,e.geometry.isInstancedBufferGeometry&&e.geometry.setDrawRange(0,e.material===M?6:1);o.setRenderTarget(r),o.render(A,n);for(let e of a[t])e.visible=!1;await e()}r.dispose(),o.setRenderTarget(null);for(let e of i)e!==W.group&&(e.visible=!0)},stats:tr}}export{F as create};