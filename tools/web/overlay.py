"""Register a reference trace to two actual renders with one similarity transform.

The small landmark JSON is a manual measurement, not an inferred hidden surface.
Use a new JSON for another character or fixed camera. No per-axis rescaling.
"""
import argparse
import cmath
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont


def registration(reference, rendered):
    """Near eye anchors position; eye line gives roll; crown/chin height gives scale."""
    def point(p): return complex(*p)

    r = point(reference["nearEye"]) - point(reference["farEye"])
    t = point(rendered["nearEye"]) - point(rendered["farEye"])
    k = (rendered["chin"][1]-rendered["crownY"])/(reference["chin"][1]-reference["crownY"])
    rotation = cmath.exp(1j*(cmath.phase(t)-cmath.phase(r)))
    origin = point(rendered["nearEye"]) - k*rotation*point(reference["nearEye"])

    def apply(p):
        q=origin+k*rotation*point(p)
        return [q.real,q.imag]

    return apply, k, cmath.phase(rotation)*180/np.pi


def visible_skin_trace(image, roi, thresholds):
    """Sample the visible light-peach face region, ignoring the deeper neck shade.
    This is a palette-specific diagnostic; another palette can replace the mask.
    """
    rgb=np.asarray(image.convert("RGB")).astype(np.int16)
    r,g,b=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2]
    skin=(r>=thresholds["redMin"])&(g>=thresholds["greenMin"])&(r-g>=thresholds["redMinusGreenMin"])&(g-b>=thresholds["greenMinusBlueMin"])
    l,top,right,bottom=roi
    mask=skin[top:bottom,l:right]
    ys,xs=np.where(mask)
    if len(xs)==0: return []
    lowest=ys.max()
    chin=round(float(np.median(xs[ys>=lowest-1])))
    border=[]
    for y in range(lowest+1):
        x=np.where(mask[y])[0]
        if len(x): border.append((int(x.min())+l,y+top))
    for x in range(chin,mask.shape[1]):
        y=np.where(mask[:,x])[0]
        if len(y): border.append((x+l,int(y.max())+top))
    return border


def render(args):
    data=json.loads(args.calibration.read_text())
    record=data["renders"][str(args.yaw)]
    transform,scale,roll=registration(data["referenceLandmarks"],record)
    a=Image.open(args.before).convert("RGB")
    b=Image.open(args.after).convert("RGB")
    assert a.size==b.size==tuple(data["renderSize"]), "Capture viewport does not match the calibration"
    ref=Image.open(args.calibration.resolve().parents[2]/data["reference"])
    ref=ref.crop(tuple(data["referenceCrop"])).resize(tuple(data["referenceSize"]),Image.Resampling.LANCZOS)
    colors={
        "cheek and jaw":"#22E7E7", "far eye rim":"#B5F675", "near eye rim":"#B5F675",
        "nose mark":"#F8C054", "visible forehead (hair boundary)":"#BCA4FD", "mouth":"#F8C054"
    }
    origin=complex(*transform((0,0)))
    z=complex(*transform((1,0)))-origin
    inv=1/z
    offset=-origin*inv
    ref=ref.transform(a.size,Image.Transform.AFFINE,
        (inv.real,-inv.imag,offset.real,inv.imag,inv.real,offset.imag),
        Image.Resampling.BICUBIC,fillcolor="#D6D7DD")
    W,H=1350,577
    out=Image.new("RGB",(W,H),"#FAF9F5")
    draw=ImageDraw.Draw(out)
    font=ImageFont.load_default(size=24)
    small=ImageFont.load_default(size=18)
    draw.text((16,12),f"Face trace · reference angle estimated near 30° / model {args.yaw}°",font=font,fill="#1B283D")
    draw.text((16,47),f"One similarity registration, fixed to original render: scale {scale:.3f}, roll {roll:+.1f}°. Hair-hidden outlines not invented.",font=small,fill="#405166")
    # All three panels use the same crop and exact display scale.
    crop=(55,156,426,473)
    for idx,(im,name) in enumerate([(ref,"Aligned drawing"),(a,"Original render"),(b,"Calibrated render")]):
        x=10+idx*450
        work=im.copy()
        pen=ImageDraw.Draw(work)
        for path,pts in data["paths"].items():
            pen.line([tuple(transform(p)) for p in pts],fill=colors[path],width=2,joint="curve")
        if idx:
            edge=visible_skin_trace(im,record["skinROI"],data["skinThresholds"])
            if edge: pen.line(edge,fill="#FF647C",width=2,joint="curve")
            px,py=record["nearEye"]
            pen.ellipse((px-2,py-2,px+2,py+2),fill="white")
        work=work.crop(crop).resize((435,372),Image.Resampling.LANCZOS)
        out.paste(work,(x,91))
        draw.text((x,480),name,font=font,fill="#1B283D")
    for x,txt,col in [(16,"Target cheek / jaw","#008D93"),(296,"Actual skin border","#D32F55"),(596,"Eye rims","#4B8619"),(775,"Nose / mouth","#A96C12"),(1061,"Hair boundary","#8063BF")]:
        draw.text((x,537),txt,font=small,fill=col)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    out.save(args.output)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--calibration",type=Path,required=True)
    parser.add_argument("--before",type=Path,required=True)
    parser.add_argument("--after",type=Path,required=True)
    parser.add_argument("--yaw",type=int,choices=(30,45),required=True)
    parser.add_argument("--output",type=Path,required=True)
    render(parser.parse_args())
