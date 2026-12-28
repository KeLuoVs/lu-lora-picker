# -*- coding: utf-8 -*-
"""Automatic local-edit mask planner for LuLu one-click edit.

Reads the source image + the user's original instruction, detects the target body
region with the models already installed for Impact Pack, and paints a white-on-
black PNG mask. Prints one JSON result line prefixed with AUTO_MASK_RESULT=.
"""
import argparse
import json
import os
import re
import sys
from PIL import Image, ImageDraw

os.environ.setdefault("YOLO_VERBOSE", "False")
os.environ.setdefault("ULTRALYTICS_OFFLINE", "True")
from ultralytics import YOLO

FACE_MODEL = ""
HAND_MODEL = ""
SCALE = 4

def has(pattern, text):
    return re.search(pattern, text, re.I | re.U) is not None

def classify(instruction):
    t = instruction.strip()
    general = has(r"表情|神态|神情|魅惑|撩|更骚|骚一点|诱惑|挑逗|温柔|高冷|生气|委屈|惊讶|得意|撒娇|害羞|微笑|坏笑|冷笑|expression|seductive|flirtatious|teasing|alluring|smirk|smile|shy|angry|surprised|pout", t)
    eye = has(r"眼神|眼睛|眼睑|眼皮|眼尾|眼角|眼眶|瞳孔|眨眼|眯眼|半睁|半闭|睁眼|闭眼|睁大|睡眼|wink|eye contact|gaze|eyes|eyelid|bedroom eyes|lidded", t)
    mouth = has(r"嘴角|嘴唇|嘴巴|嘴型|嘴上|嘴巴|吐舌|张嘴|张嘴|张口|吻|口红|唇形|smirk|mouth|lip|parted lips|tongue", t)
    blush = has(r"脸红|红晕|腮红|害羞|脸红红|blush|flushed|shy", t)
    hand = has(r"手势|手指|比耶|比心|握拳|竖起大拇指|拇指|挥手|招手|抬手|举手|摊手|指指点点|食指|中指|无名指|小指|掌心|手心|手部|双手|单手|手指动作|finger|hand|peace sign|thumbs up|wave|palm|fist", t)
    if hand and not (general or eye or mouth or blush):
        return "hands", ["hand"]
    if not (general or eye or mouth or blush):
        return "global", []
    regions = []
    # Generic "表情" means redraw eyelids + mouth; more specific requests stay narrower.
    if general and not (eye or mouth):
        regions = ["eyes", "mouth"]
    else:
        if eye:
            regions.append("eyes")
        if mouth:
            regions.append("mouth")
        if blush:
            regions.append("cheeks")
        if general and not regions:
            regions = ["eyes", "mouth"]
    return ("local" if regions else "global"), regions

LABELS = {
    "hands": "自动局部 · 手部",
    "eyes": "自动局部 · 眼部",
    "mouth": "自动局部 · 嘴部",
    "cheeks": "自动局部 · 脸颊",
    "eyes+mouth": "自动局部 · 双眼+嘴",
    "eyes+cheeks": "自动局部 · 眼部+脸颊",
    "mouth+cheeks": "自动局部 · 嘴+脸颊",
    "eyes+mouth+cheeks": "自动局部 · 眼+嘴+脸颊",
}

def ellipse(draw, cx, cy, rx, ry, fill=255):
    draw.ellipse((int((cx-rx)*SCALE), int((cy-ry)*SCALE), int((cx+rx)*SCALE), int((cy+ry)*SCALE)), fill=fill)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--image", required=True)
    ap.add_argument("--instruction", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--comfy-dir", default=os.environ.get("LU_COMFY_DIR", ""))
    args = ap.parse_args()
    global FACE_MODEL, HAND_MODEL
    bbox_dir = os.path.join(args.comfy_dir, "models", "ultralytics", "bbox") if args.comfy_dir else ""
    FACE_MODEL = os.path.join(bbox_dir, "face_yolov8m.pt")
    HAND_MODEL = os.path.join(bbox_dir, "hand_yolov8s.pt")
    kind, regions = classify(args.instruction)
    src = Image.open(args.image).convert("RGB")
    w, h = src.size
    mask_hi = Image.new("L", (w * SCALE, h * SCALE), 0)
    draw = ImageDraw.Draw(mask_hi)
    boxes = []
    if kind == "local" and any(r in regions for r in ("eyes", "mouth", "cheeks")):
        model = YOLO(FACE_MODEL)
        res = model.predict(args.image, conf=0.15, iou=0.45, verbose=False)[0]
        faces = [[float(v) for v in b] for b in res.boxes.xyxy.cpu().tolist()]
        for fx1, fy1, fx2, fy2 in faces:
            fw, fh = fx2 - fx1, fy2 - fy1
            boxes.append([round(fx1,1), round(fy1,1), round(fx2,1), round(fy2,1)])
            if "eyes" in regions:
                # Same proportional geometry validated on the Endministrator source.
                ellipse(draw, fx1 + 0.267 * fw, fy1 + 0.457 * fh, 0.135 * fw, 0.083 * fh)
                ellipse(draw, fx1 + 0.655 * fw, fy1 + 0.460 * fh, 0.120 * fw, 0.085 * fh)
            if "mouth" in regions:
                ellipse(draw, fx1 + 0.474 * fw, fy1 + 0.672 * fh, 0.105 * fw, 0.060 * fh)
            if "cheeks" in regions:
                ellipse(draw, fx1 + 0.255 * fw, fy1 + 0.575 * fh, 0.125 * fw, 0.050 * fh)
                ellipse(draw, fx1 + 0.660 * fw, fy1 + 0.575 * fh, 0.125 * fw, 0.050 * fh)
        if not faces:
            kind, regions = "global", []
    if kind == "hands":
        model = YOLO(HAND_MODEL)
        res = model.predict(args.image, conf=0.25, iou=0.45, verbose=False)[0]
        hands = [[float(v) for v in b] for b in res.boxes.xyxy.cpu().tolist()]
        for x1, y1, x2, y2 in hands:
            bw, bh = x2 - x1, y2 - y1
            # Cover hand + a little wrist so a new gesture joins the arm cleanly.
            x1e, y1e, x2e, y2e = x1 - 0.12*bw, y1 - 0.10*bh, x2 + 0.12*bw, y2 + 0.14*bh
            radii = int(min(x2e-x1e, y2e-y1e) * 0.22 * SCALE)
            draw.rounded_rectangle((int(x1e*SCALE), int(y1e*SCALE), int(x2e*SCALE), int(y2e*SCALE)), radius=max(4, radii), fill=255)
            boxes.append([round(x1,1), round(y1,1), round(x2,1), round(y2,1)])
        if not hands:
            kind, regions = "global", []
    result = {"mode": kind, "regions": regions, "boxes": boxes, "painted": 0, "label": "整图改图（未检测到可自动定位区域）"}
    if kind == "local":
        mask = mask_hi.resize((w, h), Image.Resampling.LANCZOS)
        bbox = mask.getbbox()
        # Count robust painted pixels.
        hist = mask.histogram()
        painted = sum(hist[32:])
        if painted < 20 or bbox is None:
            result.update({"mode": "global", "regions": [], "painted": 0, "label": "整图改图（自动蒙版为空）"})
        else:
            mask.save(args.out, "PNG")
            key = "+".join(regions)
            result.update({"painted": painted, "maskBbox": list(bbox), "label": LABELS.get(key, "自动局部")})
    print("AUTO_MASK_RESULT=" + json.dumps(result, ensure_ascii=False))

if __name__ == "__main__":
    main()
