# round 56: closing quote mark on Thought of the day
q=p.replace('app.js','index.html');t=open(q).read()
a='.todq::before{content:"“";color:#e8b450;font:700 40px/0 Georgia,serif;vertical-align:-14px;margin-inline-end:4px}'
assert t.count(a)==1
t=t.replace(a,a+'\n.todq::after{content:"”";color:#e8b450;font:700 40px/0 Georgia,serif;vertical-align:-14px;margin-inline-start:4px}')
open(q,'w').write(t);print('r56 ok')
