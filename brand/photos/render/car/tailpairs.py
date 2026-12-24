import sys;sys.path.insert(0,'mk3')
from seam import *
G={'combi':dict(Q='sub0[12]_|sub01127',B='sub02128',L='r_glass99|glass_02|red|black_m|black_10|gum',D='sub03_'),'y14':dict(Q='body09|body10',B='body12',L='r glass|glass07|plastic33|chrome2|silver02',D='body1[13]')}
out={}
for k in G:
    bpy.ops.wm.open_mainfile(filepath=f'mk3/{k}.blend');S=Scene(r'^$')
    c=lambda h:next((a for a,r in G[k].items() if h and re.match(r,h[0])),'-')
    def last(org,d,ax,vals,cl,pick):
        r=[(v,h[1]) for v in vals for h in[S.hit([v if i==ax else org[i] for i in range(3)],d)] if c(h)==cl]
        return pick(r,key=lambda q:q[0])[1] if r else [np.nan]*3
    Zs=np.arange(.78,.98,.02)
    out[k+'_side_btop']=[last((x,-1.4,0),(0,1,0),2,np.arange(.55,.80,.001),'B',max) for x in np.arange(1.50,2.19,.03)]
    out[k+'_side_ltop']=[last((x,-1.4,0),(0,1,0),2,np.arange(.90,1.05,.001),'L',max) for x in np.arange(1.96,2.17,.02)]
    out[k+'_side_lbot']=[last((x,-1.4,0),(0,1,0),2,np.arange(.74,.90,.001),'L',min) for x in np.arange(2.0,2.19,.02)]
    out[k+'_lfront']=[last((0,-1.4,z),(0,1,0),0,np.arange(1.88,2.1,.001),'L',min) for z in Zs]
    out[k+'_linner']=[last((3.2,0,z),(-1,0,0),1,-np.arange(.45,.62,.001),'L',max) for z in Zs]
    out[k+'_dinner']=[last((3.2,0,z),(-1,0,0),1,-np.arange(.40,.62,.001),'D',min) for z in np.arange(.68,1.03,.02)]
    ys=np.linspace(0,.535,20) if k=='combi' else np.linspace(0,.473,20)
    out[k+'_back_btop']=[last((3.2,-y,0),(-1,0,0),2,np.arange(.50,.80,.001),'B',max) for y in ys]
    ys=np.linspace(.55,.73,7) if k=='combi' else np.linspace(.473+(.55-.535)*1.28,.73,7)
    out[k+'_back_lbot']=[last((3.2,-y,0),(-1,0,0),2,np.arange(.50,.80,.001),'B',max) for y in ys]
    out[k+'_dbot']=[last((3.2,-y,0),(-1,0,0),2,np.arange(.60,.80,.001),'D',min) for y in np.linspace(0,.46,8)]
np.savez('mk3/tailpairs.npz',**{k:np.array([[float(q) for q in p] for p in v]) for k,v in out.items()})
np.set_printoptions(precision=3,suppress=True,linewidth=170)
z=np.load('mk3/tailpairs.npz')
for k in z.files:
    if k.startswith('combi'):print(k[6:]);print(np.c_[z[k],1000*(z['y14'+k[5:]]-z[k])])
