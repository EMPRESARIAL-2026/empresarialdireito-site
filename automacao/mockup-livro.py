# Gera o mockup 3D de cada volume (capa em perspectiva, bloco de páginas e sombra) como WebP com transparência.
import sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
def coefs(src, dst):
    A=[];B=[]
    for (x,y),(u,v) in zip(dst,src):
        A.append([x,y,1,0,0,0,-u*x,-u*y]); B.append(u)
        A.append([0,0,0,x,y,1,-v*x,-v*y]); B.append(v)
    return np.linalg.solve(np.array(A,float),np.array(B,float)).tolist()
def livro(capa, saida, paginas, W=760, H=640, ang=-32, ss=2):
    cv=Image.open(capa).convert('RGB'); cw,ch=cv.size
    S=ss; Wc,Hc=W*S,H*S
    bw=1.0; bh=bw*ch/cw; t=0.035+0.11*min(paginas,280)/280
    a=math.radians(ang); D=6.0; f=0.80*Hc*D/bh
    def P(x,y,z):
        X=x*math.cos(a)+z*math.sin(a); Z=-x*math.sin(a)+z*math.cos(a)
        k=f/(Z+D); return (Wc*0.47+X*k, Hc*0.47+y*k)
    # coordenadas: centro do livro na origem; frente em z=-t/2 (voltada para a câmera)
    x0,x1=-bw/2,bw/2; y0,y1=-bh/2,bh/2; zf,zb=-t/2,t/2
    F=[P(x0,y0,zf),P(x1,y0,zf),P(x1,y1,zf),P(x0,y1,zf)]
    R=[P(x1,y0+0.01,zf),P(x1,y0+0.01,zb),P(x1,y1-0.01,zb),P(x1,y1-0.01,zf)]
    img=Image.new('RGBA',(Wc,Hc),(0,0,0,0))
    # sombra no chão a partir da base do livro: luz vindo da frente e do alto, à esquerda
    def quad(zfr,zbk,xa=0.0,xb=0.0):
        return [P(x0+xa,y1,zfr),P(x1+xb,y1,zfr),P(x1+xb,y1,zbk),P(x0+xa,y1,zbk)]
    camadas=((quad(zf+0.01,zb+0.55,0.06,0.10),14,0.32),   # sombra projetada, para trás e para a direita
             (quad(zf,zb+0.06,0.0,0.02),4,0.55))            # sombra de contato, junto da base
    for q,blur,alpha in camadas:
        sh=Image.new('L',(Wc,Hc),0); ImageDraw.Draw(sh).polygon(q,fill=255)
        sh=sh.filter(ImageFilter.GaussianBlur(blur*S)).point(lambda v,al=alpha:int(v*al))
        img.paste((0,8,40,255),(0,0),sh)
    # bloco de páginas (lado direito)
    side_w=int(abs(R[1][0]-R[0][0]))+2
    if side_w>2:
        stripes=Image.new('RGB',(64,8),'#FBFBF7'); ds=ImageDraw.Draw(stripes)
        for i in range(0,64,3): ds.line([(i,0),(i,8)],fill='#DCDCD4')
        stripes=stripes.resize((64,8))
        pg=Image.new('RGB',(400,400),'#F5F5F0'); dp=ImageDraw.Draw(pg)
        for i in range(0,400,5): dp.line([(i,0),(i,400)],fill='#DADAD2')
        # sombreado: mais escuro junto da capa
        g=Image.linear_gradient('L').rotate(90).resize((400,400)); pg=Image.composite(pg,Image.new('RGB',(400,400),'#C9C9C1'),g)
        c=coefs([(0,0),(400,0),(400,400),(0,400)],R)
        pw=pg.transform((Wc,Hc),Image.PERSPECTIVE,c,Image.BICUBIC)
        m=Image.new('L',(Wc,Hc),0); ImageDraw.Draw(m).polygon(R,fill=255); img.paste(pw,(0,0),m)
        # borda da capa de trás (fina, azul)
        B=[P(x1,y0,zb),P(x1+0.004,y0,zb),P(x1+0.004,y1,zb),P(x1,y1,zb)]
    # capa
    c=coefs([(0,0),(cw,0),(cw,ch),(0,ch)],F)
    cp=cv.transform((Wc,Hc),Image.PERSPECTIVE,c,Image.BICUBIC)
    m=Image.new('L',(Wc,Hc),0); ImageDraw.Draw(m).polygon(F,fill=255)
    # dobradiça e brilho
    hl=Image.new('RGBA',(cw,ch),(0,0,0,0)); dh=ImageDraw.Draw(hl)
    for xx in range(cw):
        p=xx/cw
        if p<0.025: a_=int(110*(1-p/0.025)); col=(0,0,0,a_)
        elif p<0.045: col=(255,255,255,int(45*(1-(p-0.025)/0.02)))
        elif p<0.08: col=(0,0,0,int(30*(1-(p-0.045)/0.035)))
        else: col=(255,255,255,int(18*max(0,1-abs(p-0.55)/0.4)))
        dh.line([(xx,0),(xx,ch)],fill=col)
    cvh=Image.alpha_composite(cv.convert('RGBA'),hl).convert('RGB')
    cp=cvh.transform((Wc,Hc),Image.PERSPECTIVE,c,Image.BICUBIC)
    img.paste(cp,(0,0),m)
    img=img.resize((W,H),Image.LANCZOS)
    bb=img.getbbox(); img=img.crop((max(0,bb[0]-6),max(0,bb[1]-6),min(W,bb[2]+6),min(H,bb[3]+6)))
    img.save(saida,'WEBP',quality=86,method=6)
if __name__=='__main__':
    livro(sys.argv[1],sys.argv[2],int(sys.argv[3]))
