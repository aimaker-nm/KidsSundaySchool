import re
s=open('sower/scene.js').read(); i=s.index('function panel'); f=re.search(r'^function farmer.*$',s,re.M).group(0); h=re.search(r'^const heart.*$',s,re.M).group(0)
open('sower_kids/scene.js','w').write(s[:i]+h+'\n'+f+'\n'+open('sower_kids/body.js').read())
s=open('storm/scene.js').read(); i=s.index('const F='); a=s.index('<g id="boat">'); b=s.index('<g id="zz"')
open('storm_teen/scene.js','w').write(re.sub(r'^const HOLD.*$','const HOLD={};',s[:i],1,re.M)+open('storm_teen/body.js').read().replace('${BOAT}',s[a:b]))
