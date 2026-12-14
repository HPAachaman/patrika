# round 45: opening the app (no #) always shows Home; Continue card resumes
s=open(p).read()
a="if(!h&&last&&!stack.slice(0,-1).length){history.replaceState(null,'','#issue-'+last);stack[stack.length-1]='issue-'+last;curHash='issue-'+last;saveNav();await issueView(last);return await restoreReading(last)}"
assert s.count(a)==1;s=s.replace(a,'')
open(p,'w').write(s);print('r45 ok')
