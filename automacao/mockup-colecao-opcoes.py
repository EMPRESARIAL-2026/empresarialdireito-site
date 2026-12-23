from PIL import Image, ImageDraw, ImageFont, ImageFilter
import sys; sys.path.insert(0,'/tmp/bk'); sys.path.insert(0,'/home/claude/ed-repo/automacao')
L='/home/claude/ed-repo/src/assets/img/materiais/livros/vol-%d.webp'
C='/home/claude/ed-repo/src/assets/img/materiais/capas/vol-%d.webp'
bk=[Image.open(L%n) for n in range(1,8)]
def sc(im,f): return im.resize((int(im.width*f),int(im.height*f)),Image.LANCZOS)
def salvar(o,nome):
    o=o.crop(o.getbbox()); o.save('/tmp/bk/op_%s.webp'%nome,'WEBP',quality=88); return o
# A: família em duas fileiras (4 atrás, 3 na frente)
W,H=1500,760; o=Image.new('RGBA',(W,H),(0,0,0,0))
for k,n in enumerate((1,2,3,4)):
    im=sc(bk[n-1],.78); o.alpha_composite(im,(40+k*330,20))
for k,n in enumerate((5,6,7)):
    im=sc(bk[n-1],.9); o.alpha_composite(im,(190+k*370,250))
IA=salvar(o,"a")
# B: leque de sete livros em arco
W,H=1700,900; o=Image.new('RGBA',(W,H),(0,0,0,0))
ordem=[1,7,2,6,3,5,4]  # das pontas para o centro
pos={1:-3,2:-2,3:-1,4:0,5:1,6:2,7:3}
for n in sorted(range(1,8),key=lambda n:-abs(pos[n])):
    p=pos[n]; f=.92-abs(p)*.07; im=sc(bk[n-1],f).rotate(-p*5,expand=True,resample=Image.BICUBIC)
    x=int(W/2+p*190-im.width/2); y=int(60+abs(p)*28)
    o.alpha_composite(im,(x,y))
IB=salvar(o,"b")
# C: pilha de livros deitados, lombadas à frente (o Vol. 7 em cima, com a capa)
S=2; NAVY=(0,18,80); LIME=(196,255,0); TEAL=(2,155,142)
F7=lambda n: ImageFont.truetype('/tmp/bk/hg700.ttf',n*S); F8=lambda n: ImageFont.truetype('/tmp/bk/hg800.ttf',n*S)
V=[(1,"Código Civil · Direito de Empresa",88),(2,"Lei das Sociedades Anônimas",232),(3,"Propriedade Industrial",259),(4,"Títulos de Crédito",278),(5,"Contratos Empresariais",232),(6,"Ordem Econômica e Sistema Financeiro",269),(7,"Lei de Recuperação e Falência",163)]
Lw=520*S; DX,DY=110*S,-190*S
esp=lambda p:int((18+26*p/280)*S)
tot=sum(esp(p) for *_,p in V)
W=Lw+DX+120*S; H=tot+abs(DY)+140*S
o=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(o)
base=H-50*S
sh=Image.new('L',(W,H),0); ds=ImageDraw.Draw(sh); ds.ellipse([20*S,base-30*S,W-10*S,base+26*S],fill=255); sh=sh.filter(ImageFilter.GaussianBlur(16*S)).point(lambda v:int(v*.4)); o.paste((0,8,40,255),(0,0),sh)
y=base; offs=[0,6,-4,5,-3,6,0]
for i,(n,t,p) in enumerate(V):
    h=esp(p); x=40*S+offs[i]*S; y-=h
    # lado direito (páginas)
    d.polygon([(x+Lw,y),(x+Lw+DX,y+DY),(x+Lw+DX,y+DY+h),(x+Lw,y+h)],fill=(236,236,230))
    for k in range(1,int(h/(3*S))): d.line([(x+Lw,y+k*3*S),(x+Lw+DX,y+DY+k*3*S)],fill=(214,214,206))
    # lombada
    sp=Image.new('RGB',(Lw,h),NAVY); dd=ImageDraw.Draw(sp)
    for yy in range(h):
        f=abs(yy/(h-1)-0.4)/0.6; a=int(60*f**1.6); dd.line([(0,yy),(Lw,yy)],fill=(0,max(0,18-a//4),max(0,80-a)))
    fs=int(min(15,6+h/S*0.3)); ft=F7(fs); fn=F8(int(min(18,8+h/S*0.4)))
    dd.text((14*S,(h-fn.size)/2-1*S),str(n),font=fn,fill=LIME)
    dd.text((44*S,(h-ft.size)/2-1*S),t,font=ft,fill=(255,255,255))
    dd.text((Lw-34*S,(h-F7(7).size)/2),"ED",font=F7(7),fill=TEAL)
    dd.rectangle([Lw-52*S,0,Lw-50*S,h],fill=LIME)
    o.paste(sp,(x,y))
# capa do volume de cima (Vol. 7) no topo
cv=Image.open(C%7).convert('RGB').rotate(90,expand=True)
x=40*S
top=[(x,y),(x+Lw,y),(x+Lw+DX,y+DY),(x+DX,y+DY)]
import numpy as np
def coefs(src,dst):
    A=[];B=[]
    for (X,Y),(u,v) in zip(dst,src):
        A.append([X,Y,1,0,0,0,-u*X,-u*Y]);B.append(u);A.append([0,0,0,X,Y,1,-v*X,-v*Y]);B.append(v)
    return np.linalg.solve(np.array(A,float),np.array(B,float)).tolist()
cw,ch=cv.size
tw=cv.transform((W,H),Image.PERSPECTIVE,coefs([(0,0),(cw,0),(cw,ch),(0,ch)],[top[3],top[2],top[1],top[0]]),Image.BICUBIC)
m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(top,fill=255); o.paste(tw,(0,0),m)
o=o.resize((W//S,H//S),Image.LANCZOS); IC=salvar(o,"c")
# prancha de comparação
ims=[IA,IB,IC]; th=340
row=[sc(i,th/i.height) for i in ims]
P=Image.new('RGB',(sum(i.width for i in row)+40*4,th+80),'#EEF0F5'); dp=ImageDraw.Draw(P); x=40
for k,i in enumerate(row):
    P.paste(i,(x,50),i); dp.text((x,12),"ABC"[k],font=ImageFont.truetype('/tmp/bk/hg800.ttf',28),fill=(0,18,80)); x+=i.width+40
P.save('/tmp/bk/opcoes.png'); print(P.size)
