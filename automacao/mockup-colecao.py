# Coleção completa: os sete volumes em pé, lado a lado, com as lombadas à frente (vista levemente de cima).
from PIL import Image, ImageDraw, ImageFont, ImageFilter
S=2
F7=lambda n: ImageFont.truetype('automacao/fontes/hg700.ttf',n*S); F8=lambda n: ImageFont.truetype('automacao/fontes/hg800.ttf',n*S)
V=[(1,"Código Civil · Direito de Empresa",88),(2,"Lei das Sociedades Anônimas",232),(3,"Propriedade Industrial",259),(4,"Títulos de Crédito",278),
   (5,"Contratos Empresariais",232),(6,"Ordem Econômica e Sistema Financeiro",269),(7,"Lei de Recuperação e Falência",163)]
H=430*S; DX,DY=30*S,-16*S
NAVY=(0,18,80); LIME=(196,255,0); TEAL=(2,155,142)
larg=lambda p: int((30+46*p/280)*S)
total=sum(larg(p) for _,_,p in V)+DX+60*S
W=total; Hc=H+abs(DY)+90*S
img=Image.new('RGBA',(W,Hc),(0,0,0,0))
# sombra no chão
sh=Image.new('L',(W,Hc),0); d=ImageDraw.Draw(sh)
base=abs(DY)+20*S+H
d.ellipse([10*S,base-14*S,W-10*S,base+22*S],fill=255); sh=sh.filter(ImageFilter.GaussianBlur(14*S)).point(lambda v:int(v*.38)); img.paste((0,8,40,255),(0,0),sh)
sh=Image.new('L',(W,Hc),0); d=ImageDraw.Draw(sh); d.rectangle([24*S,base-4*S,W-40*S,base+4*S],fill=255); sh=sh.filter(ImageFilter.GaussianBlur(4*S)).point(lambda v:int(v*.5)); img.paste((0,8,40,255),(0,0),sh)
dr=ImageDraw.Draw(img)
x=24*S; y=abs(DY)+20*S
for i,(n,t,p) in enumerate(V):
    w=larg(p)
    # topo (páginas) visto de cima
    top=[(x,y),(x+w,y),(x+w+DX,y+DY),(x+DX,y+DY)]
    dr.polygon(top,fill=(238,238,232))
    for k in range(1,6): 
        yy=y+DY*k/6; dr.line([(x+DX*k/6+2*S,yy),(x+w+DX*k/6-2*S,yy)],fill=(214,214,206),width=1)
    dr.polygon([(x,y),(x+w,y),(x+w+3*S,y-2*S),(x+3*S,y-2*S)],fill=NAVY)  # beirada da capa
    # lombada
    sp=Image.new('RGB',(w,H),NAVY); ds=ImageDraw.Draw(sp)
    for xx in range(w):  # curvatura da lombada
        f=abs(xx/(w-1)-0.42)/0.58; a=int(70*f**1.6)
        ds.line([(xx,0),(xx,H)],fill=(max(0,NAVY[0]-a//6),max(0,NAVY[1]-a//4),max(0,NAVY[2]-a)))
    ds.rectangle([0,int(22*S),w,int(24*S)],fill=LIME); ds.rectangle([0,H-int(24*S),w,H-int(22*S)],fill=LIME)
    num=F8(int(min(26, 10+w/S*0.38))); tw=ds.textlength(str(n),font=num); ds.text(((w-tw)/2,int(36*S)),str(n),font=num,fill=LIME)
    # título na vertical, lido de cima para baixo
    fs=int(min(15,6+w/S*0.15)); ft=F7(fs)
    tl=Image.new('RGBA',(int(ds.textlength(t,font=ft))+8,fs*S+10*S),(0,0,0,0)); ImageDraw.Draw(tl).text((4,2),t,font=ft,fill=(255,255,255))
    tl=tl.rotate(-90,expand=True)
    sp.paste(tl,((w-tl.width)//2,int(82*S)),tl)
    br=F7(7); bt="ED"; ds.text(((w-ds.textlength(bt,font=br))/2,H-int(44*S)),bt,font=br,fill=TEAL)
    img.paste(sp,(x,y))
    x+=w
# lateral (capa de trás) do último volume
dr.polygon([(x,y),(x+DX,y+DY),(x+DX,y+DY+H),(x,y+H)],fill=(0,10,48))
img=img.crop(img.getbbox()); img=img.resize((img.width//S,img.height//S),Image.LANCZOS)
img.save('/home/claude/ed-repo/src/assets/img/materiais/livros/colecao.webp','WEBP',quality=88,method=6); print(img.size)
