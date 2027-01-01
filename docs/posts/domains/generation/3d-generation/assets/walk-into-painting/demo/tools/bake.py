"""把原画反投影到墙和地板上，并补全被家具挡住、画框以外的部分。
用法: uv run --no-project --python 3.12 --with opencv-contrib-python-headless python tools/bake.py"""
import json,os,sys
import numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
cv2.setNumThreads(4)
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));A=R+'/assets/'
S=json.load(open(R+'/scene.json'));W,H=S['size'];cx,hy,f,E,C=S['cx'],S['hy'],S['f'],S['eye'],S['ceil']
D=400 # 像素/米
def mask():
    k=2;m=np.zeros((H*k,W*k),np.uint8)
    for p in [q['poly'] for q in S['pieces']+S['slabs']]+S['extraMask']:
        cv2.fillPoly(m,[np.round(np.array(p)*k).astype(np.int32)],255)
    return cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)))
def project(X,Y,Z,img,m):
    Zs=np.where(Z>.3,Z,1);px=cx+f*X/Zs;py=hy+f*(E-Y)/Zs;k=img.shape[1]/W
    out=cv2.remap(img,(px*k).astype(np.float32),(py*k).astype(np.float32),cv2.INTER_AREA)
    ok=(Z>.3)&(px>4)&(px<W-4)&(py>4)&(py<H-4)
    mm=cv2.remap(m,(px*2).astype(np.float32),(py*2).astype(np.float32),cv2.INTER_NEAREST)
    return out,ok&(mm==0),ok
def inpaint(img,ok,seed=0):
    """多尺度 PatchMatch：从看得见的区域里找相似的小块来补洞"""
    if ok.all():return img
    r=np.random.default_rng(seed);h0,w0=ok.shape;F=None;prev=None
    q=np.stack(np.meshgrid(range(-3,4,1),range(-3,4,1),indexing='ij'),-1).reshape(-1,2);q=q[(np.abs(q).sum(1)%2)==0]
    for s in (32,16,8,4,2):
        h,w=h0//s,w0//s
        o=cv2.resize(ok.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA)>.999
        I=cv2.resize(img*ok[...,None].astype(np.uint8),(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)
        src=cv2.erode(o.astype(np.uint8),np.ones((7,7)),borderValue=0)>0
        if src.sum()<60:src=o
        V=np.argwhere(src);hole=np.argwhere(~o)
        if prev is None:
            I=cv2.inpaint(I.astype(np.uint8),(~o).astype(np.uint8),3,cv2.INPAINT_TELEA).astype(np.float32)
            N=np.zeros((h,w,2),int);N[...]=np.indices((h,w)).transpose(1,2,0);N[~o]=V[r.integers(len(V),size=len(hole))]
        else:
            up=cv2.resize(prev,(w,h),interpolation=cv2.INTER_LINEAR);I[~o]=up[~o]
            yy,xx=np.indices((h,w));py=np.minimum(yy//2,F.shape[0]-1);pxx=np.minimum(xx//2,F.shape[1]-1)
            N=F[py,pxx]*2+np.stack([yy%2,xx%2],-1);N[...,0]=N[...,0].clip(0,h-1);N[...,1]=N[...,1].clip(0,w-1)
            bad=~o&~src[N[...,0],N[...,1]];N[bad]=V[r.integers(len(V),size=bad.sum())];N[o]=np.stack([yy,xx],-1)[o]
        hy_,hx_=hole.T
        def cost(c):
            t=I[(hy_[:,None]+q[:,0]).clip(0,h-1),(hx_[:,None]+q[:,1]).clip(0,w-1)]
            u=I[(c[:,:1]+q[:,0]).clip(0,h-1),(c[:,1:]+q[:,1]).clip(0,w-1)]
            return ((t-u)**2).sum((1,2))
        for em in range({32:10,16:6,8:4,4:2,2:1}[s]):
            cur=N[hy_,hx_];best=cost(cur)
            def tryc(c):
                nonlocal cur,best
                c=np.stack([c[:,0].clip(0,h-1),c[:,1].clip(0,w-1)],1);v=src[c[:,0],c[:,1]]
                e=np.where(v,cost(c),1e18);m=e<best;cur=np.where(m[:,None],c,cur);best=np.where(m,e,best);N[hy_,hx_]=cur
            for it in range(3 if s>2 else 2):
                for dy,dx in ((0,1),(1,0),(0,-1),(-1,0)):
                    n=N[(hy_+dy).clip(0,h-1),(hx_+dx).clip(0,w-1)];tryc(n-[dy,dx])
                tryc(V[r.integers(len(V),size=len(hole))])
                for rad in (max(h,w)//8+1,6,2):tryc(cur+r.integers(-rad,rad+1,size=cur.shape))
            acc=np.zeros((len(hole),3),np.float32)      # 相邻小块投票
            vs=[(0,0)] if s==2 else [(0,0),(0,1),(1,0),(0,-1),(-1,0)]
            for dy,dx in vs:
                n=N[(hy_+dy).clip(0,h-1),(hx_+dx).clip(0,w-1)]-[dy,dx]
                acc+=I[n[:,0].clip(0,h-1),n[:,1].clip(0,w-1)]
            I[hy_,hx_]=acc/len(vs)
        F=N;prev=I
    y,x=np.indices((h0,w0));yy=(y//2).clip(0,F.shape[0]-1);xx=(x//2).clip(0,F.shape[1]-1)
    sy=(F[yy,xx,0]*2+y%2).clip(0,h0-1);sx=(F[yy,xx,1]*2+x%2).clip(0,w0-1);out=img[sy,sx]
    a=(cv2.erode(ok.astype(np.uint8),np.ones((9,9)),borderValue=1)>0).astype(np.float32);a=(cv2.GaussianBlur(a,(9,9),0)*ok)[...,None]
    soft=cv2.resize(prev,(w0,h0));out=np.where(ok[...,None],img,out)
    return (img*a+out*(1-a)).astype(np.uint8)
def quilt(src,h,w,b=96,o=32,seed=1):
    r=np.random.default_rng(seed);st=b-o;out=np.zeros((h+b,w+b,3),np.float32);src=src.astype(np.float32)
    for y in range(0,h,st):
        for x in range(0,w,st):
            T=out[y:y+b,x:x+b];M=np.zeros((b,b),np.float32)
            if x:M[:,:o]=1
            if y:M[:o]=1
            if x or y:
                e=cv2.matchTemplate(src,T,cv2.TM_SQDIFF,mask=np.repeat(M[...,None],3,2));e=np.nan_to_num(e,nan=1e18,posinf=1e18)
                c=np.argwhere(e<=max(e.min(),1)*1.15+1);j,i=c[r.integers(len(c))]
            else:j,i=r.integers(src.shape[0]-b+1),r.integers(src.shape[1]-b+1)
            P=src[j:j+b,i:i+b];ramp=np.clip((np.arange(b)+.5)/o,0,1).astype(np.float32);a=np.ones((b,b),np.float32)
            if x:a*=ramp[None]
            if y:a*=ramp[:,None]
            out[y:y+b,x:x+b]=T*(1-a[...,None])+P*a[...,None]
    return out[:h,:w].astype(np.uint8)
def save(n,im):cv2.imwrite(A+n+'.jpg',im,[cv2.IMWRITE_JPEG_QUALITY,88])
def clean(ok,k=31):
    a=np.pad(ok.astype(np.uint8),k,mode='edge');return cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((k,k)))[k:-k,k:-k]>0
def seg(n):a,b=S['walls'][n];return np.array(S['plan'][a],float),np.array(S['plan'][b],float)
def wall(n):
    img=cv2.imread(A+'bedroom.jpg');m=mask();a,b=seg(n);L=np.linalg.norm(b-a);w=int(L*D);h=int(C*D)
    u=(np.arange(w)+.5)/w;X=np.tile(a[0]+(b[0]-a[0])*u,(h,1));Z=np.tile(a[1]+(b[1]-a[1])*u,(h,1));Y=np.repeat((C-(np.arange(h)+.5)/D)[:,None],w,1)
    o,ok,_=project(X,Y,Z,img,m)
    px=cx+f*X[0]/Z[0]
    if n=='R':  # 门只画了一半：左右镜像补全
        i=int(np.argmax(px>W-5));k=min(w-i,i);o[:,i:i+k]=o[:,i-k:i][:,::-1];ok[:,i:i+k]=ok[:,i-k:i][:,::-1]
    if n=='L':
        i=int(np.argmax(px>5));k=min(i,w-i);o[:,i-k:i]=o[:,i:i+k][:,::-1];ok[:,i-k:i]=ok[:,i:i+k][:,::-1]
    ok=clean(ok)
    if n=='R':  # 门和白墙分开补，免得颜色互相渗
        j=int(np.argmax(px>1350));pale=cv2.resize(img[154:742,2273:2427],None,fx=.75,fy=.75,interpolation=cv2.INTER_AREA)
        Q=quilt(np.concatenate([pale,pale[:,::-1]],1),h,w,seed=8)
        q=np.zeros((h,w),bool);q[:,:j]=~ok[:,:j];q[:,min(2*i-j,w):]=True
        a=cv2.GaussianBlur(cv2.dilate(q.astype(np.uint8),np.ones((15,15))).astype(np.float32),(15,15),0)[...,None]
        a[:,j:min(2*i-j,w)]=0;o=(o*(1-a)+Q*a).astype(np.uint8);ok=ok|q;o=np.concatenate([inpaint(o[:,:j],ok[:,:j]),inpaint(o[:,j:],ok[:,j:])],1);ok=ok|True
    save('wall_'+n,inpaint(o,ok));return n
def floor():
    img=cv2.imread(A+'bedroom.jpg');m=mask();x0,x1,z0,z1=-2.05,2.45,-.95,4.85;w=int((x1-x0)*D);zc=1.74
    h=int((z1-zc)*D);Z=np.repeat((z1-(np.arange(h)+.5)/D)[:,None],w,1);X=np.tile(x0+(np.arange(w)+.5)/D,(h,1))
    o,ok,_=project(X,np.zeros_like(X),Z,img,m)
    P=S['plan'];inside=np.zeros((h,w),np.uint8)
    cv2.fillPoly(inside,[np.array([[(p[0]-x0)*D,(z1-p[1])*D] for p in P]).astype(np.int32)],1)
    ok&=cv2.erode(inside,np.ones((61,61)))>0
    ok=clean(ok,41);H2=int((z1-z0)*D)
    src=o[int((z1-3.25)*D):int((z1-1.84)*D),int((-.30-x0)*D):int((.55-x0)*D)]
    full=quilt(src,H2,w,b=200,o=70,seed=6)
    a=cv2.erode(np.pad(ok.astype(np.uint8),((0,1),(0,0))),np.ones((41,41)))[:h];a=cv2.GaussianBlur(a.astype(np.float32),(41,41),0)[...,None]
    full[:h]=(o*a+full[:h]*(1-a)).astype(np.uint8)
    save('floor',full);return 'floor'
def plain():
    img=cv2.imread(A+'bedroom.jpg');k=img.shape[1]/W
    c=lambda x0,y0,x1,y1,s:cv2.resize(img[int(y0*k):int(y1*k),int(x0*k):int(x1*k)],None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
    pale=c(888,60,948,290,.75);blue=c(604,10,650,262,.75)
    pale=np.concatenate([pale,pale[:,::-1]],1);blue=np.concatenate([blue,blue[:,::-1]],1)
    def base(t):
        s=c(330,580,404,590,1);s=cv2.resize(s,(t.shape[1]//6,30));s=np.tile(s,(1,7,1))[:,:t.shape[1]];t[-30:]=s;return t
    for n,src,sd in (('R2',pale,2),('L2',blue,3),('Z',blue,4)):
        a,b=seg(n);save('wall_'+n,base(quilt(src,int(C*D),int(np.linalg.norm(b-a)*D),seed=sd)))
    q=quilt(pale,1160,900,seed=5);save('ceiling',np.clip(q*1.06+6,0,255).astype(np.uint8));return 'plain'
if __name__=='__main__':
    cv2.imwrite(A+'mask.png',cv2.GaussianBlur(cv2.dilate(mask(),np.ones((3,3))),(9,9),0))
    with ProcessPoolExecutor(5) as ex:
        js=[ex.submit(wall,n) for n in 'BRL']+([ex.submit(floor)]+[ex.submit(plain)] if len(sys.argv)<2 else [ex.submit(floor)])
        for j in js:print(j.result(),flush=True)
