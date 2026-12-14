# round 50: share-quote image: short quotes grow to fill the card
s=open(p).read()
a="  for(;;){ctx.font=`600 ${size}px ${QF}`;lines=wrapLines(ctx,text,W-2*P);LH=Math.round(size*1.65);if(lines.length*LH<4200||size<=28)break;size-=4}"
assert s.count(a)==1
b="  if(text.length<=220){for(size=96;size>54;size-=4){ctx.font=`600 ${size}px ${QF}`;lines=wrapLines(ctx,text,W-2*P);LH=Math.round(size*1.5);if(lines.length*LH<=1080-290-360+40)break}}\n"+a.replace("LH=Math.round(size*1.65)","LH=Math.round(size*(size>54?1.5:1.65))")
s=s.replace(a,b)
s=s.replace("try{await document.fonts.load(`600 ${size}px \"Noto Sans Gujarati\"`,text);","try{await document.fonts.load(`600 96px \"Noto Sans Gujarati\"`,text);await document.fonts.load(`600 ${size}px \"Noto Sans Gujarati\"`,text);",1)
open(p,'w').write(s);print('r50 ok')
s=open(p).read()
for a,b in [("ctx.font='700 38px \"Noto Serif Gujarati\", \"Noto Sans Gujarati\", serif';ctx.fillText(meta.by,W/2,fy+95,W-2*P)","ctx.font='700 48px \"Noto Serif Gujarati\", \"Noto Sans Gujarati\", serif';ctx.fillText(meta.by,W/2,fy+100,W-2*P)"),
 ("ctx.fillStyle='#f3dcd2';ctx.font='26px \"Noto Sans Gujarati\", sans-serif';\n  wrapLines(ctx,sub,W-240).filter(Boolean).slice(0,2).forEach((ln,i)=>ctx.fillText(ln.w.join(' '),W/2,fy+(meta.by?150:90)+i*40,W-240));",
  "ctx.fillStyle='#f3dcd2';ctx.font='34px \"Noto Sans Gujarati\", sans-serif';\n  wrapLines(ctx,sub,W-200).filter(Boolean).slice(0,2).forEach((ln,i)=>ctx.fillText(ln.w.join(' '),W/2,fy+(meta.by?165:95)+i*48,W-200));"),
 ("const top=290,foot=360,","const top=290,foot=390,")]:
  assert s.count(a)==1,a[:50];s=s.replace(a,b)
s=s.replace("if(lines.length*LH<=1080-290-360+40)","if(lines.length*LH<=1080-290-390+40)")
open(p,'w').write(s);print('r50b ok')
s=open(p).read()
a="if(text.length<=220){for(size=96;size>54;size-=4){ctx.font=`600 ${size}px ${QF}`;lines=wrapLines(ctx,text,W-2*P);LH=Math.round(size*1.5);if(lines.length*LH<=1080-290-390+40)break}}"
b="if(text.length<=260){let ok=0;for(size=96;size>=66;size-=4){ctx.font=`600 ${size}px ${QF}`;lines=wrapLines(ctx,text,W-2*P);LH=Math.round(size*1.5);if(lines.length*LH<=1080-290-390+40){ok=1;break}}if(!ok)for(size=66;size>54;size-=4){ctx.font=`600 ${size}px ${QF}`;lines=wrapLines(ctx,text,W-2*P);LH=Math.round(size*1.5);if(lines.length*LH<=1350-290-390)break}}"
assert s.count(a)==1;s=s.replace(a,b);open(p,'w').write(s);print('r50c ok')
s=open(p).read()
a="if(lines.length*LH<4200||size<=28)break;size-=4}"
assert s.count(a)==1
s=s.replace(a,a+"\n  {ctx.font=`600 ${size}px ${QF}`;const n=lines.filter(Boolean).length;let lo=200,hi=W-2*P;while(hi-lo>6){const mid=(lo+hi)>>1;if(wrapLines(ctx,text,mid).filter(Boolean).length<=n)hi=mid;else lo=mid}lines=wrapLines(ctx,text,hi)}")
open(p,'w').write(s);print('r50d ok')
