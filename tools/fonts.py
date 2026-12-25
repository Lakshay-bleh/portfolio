# Subsets the two typefaces and bakes Bagel Fat One capitals to outlines for the foam letters.
import json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools import subset
B='node_modules/@fontsource/bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff2'
G='node_modules/@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2'
def sub(src,dst,text):
    o=subset.Options();o.flavor='woff2';o.layout_features=['kern','liga','calt','tnum']
    f=subset.load_font(src,o);s=subset.Subsetter(o);s.populate(text=text);s.subset(f);subset.save_font(f,dst,o)
asc=''.join(map(chr,range(32,127)))
sub(B,'src/fonts/bagel.woff2',asc+'’');sub(G,'src/fonts/gabarito.woff2',asc+'’‘“”–—·→↓×₹é…')
f=TTFont(B);gs=f.getGlyphSet();cm=f.getBestCmap();up=f['OS/2'].sCapHeight or 700
out={}
for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ'!?.":
    p=DecomposingRecordingPen(gs);gs[cm[ord(ch)]].draw(p);d=[]
    for op,a in p.value:
        r=lambda q:[round(q[0]/up,3),round(q[1]/up,3)]
        if op=='moveTo':d.append(['M',*r(a[0])])
        elif op=='lineTo':d.append(['L',*r(a[0])])
        elif op=='curveTo':d.append(['C',*r(a[0]),*r(a[1]),*r(a[2])])
        elif op=='qCurveTo':
            pts=list(a)
            for i in range(len(pts)-1):
                c=pts[i];e=pts[i+1] if i==len(pts)-2 else ((pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2)
                d.append(['Q',*r(c),*r(e)])
    out[ch]={'w':round(gs[cm[ord(ch)]].width/up,3),'d':d}
json.dump(out,open('src/glyphs.json','w'),separators=(',',':'))
