# round 46: second manager (hash only, no email in repo)
s=open(p).read()
a="'ec029fe9885b6e50b9bf68d3a4ed0b61bac3b35c0ade54df7d085bb08ebc038e']"
assert s.count(a)==1;s=s.replace(a,"'ec029fe9885b6e50b9bf68d3a4ed0b61bac3b35c0ade54df7d085bb08ebc038e','5a496c51b3cf0d0a9704dd832b6e013288e184abc199eefe3bfaff34d19d6e9e']")
open(p,'w').write(s);print('r46 ok')
