#!/usr/bin/env python3
"""يدخّل صور المنتجات الجديدة (١٠٨٠×١٣٥٠ على كريمي #EFE1C4) في البرنامج.

- يطابق كل صورة بصنف: باسم الملف = id الصنف (es-1) أو باسم الصنف بالعربي.
- يقصّ الصورة على حدود الباك (مع هامش للظل)، ويحطّه على لوحة ٧٢٠×٥٧٦
  بنفس كريم الإطار (#EFE1C4) — الباك بياخد ٨٨٪ من ارتفاع اللوحة،
  بنفس النسبة والقاعدة بتاعة الباكات التانية، من غير أي شدّ للصورة.
- يحفظ gen-<id>-lg.webp (٧٢٠×٥٧٦) و gen-<id>.webp (٤٠٠×٣٠٠).
- يطلّع تقرير + ورقة معاينة.

  python3 ingest.py /tmp/imgs85/gen3            # تقرير ومعاينة بس
  python3 ingest.py /tmp/imgs85/gen3 --apply    # يكتب في البرنامج
"""
import argparse
import json
import os
import re
import subprocess
import sys

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
FOOD = os.path.join(HERE, 'assets/img/food')
TW, TH = 720, 576
FILL = 0.88            # الباك = ٨٨٪ من ارتفاع اللوحة
BASE = 0.94            # قاعدة الباك على ٩٤٪ من ارتفاع اللوحة
CREAM = (239, 225, 196)  # #EFE1C4 — نفس خلفية الإطار في styles.css
EXTS = ('.png', '.jpg', '.jpeg', '.webp')


def norm(s):
    s = re.sub(r'[\u064B-\u0652]', '', s)
    s = s.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ى', 'ي').replace('ة', 'ه')
    return re.sub(r'\s+', ' ', s).strip()


def product_index():
    js = r'''
const fs=require('fs'),vm=require('vm');
const ctx={window:{},console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('images.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('data.js','utf8'),ctx);
const d=ctx.window.KHALTA;
console.log(JSON.stringify(d.products.map(p=>({id:p.id,name:p.name,cuisine:p.cuisineName,image:p.image}))));
'''
    out = subprocess.run(['node', '-e', js], cwd=HERE, capture_output=True, text=True)
    if out.returncode != 0:
        raise SystemExit('node failed: ' + out.stderr[:400])
    return json.loads(out.stdout)


def content_box(im, thr=18):
    """حدود الباك جوه الصورة، مع هامش بسيط للظل."""
    a = np.asarray(im.convert('RGB')).astype(np.int16)
    d = np.abs(a - np.array(CREAM, np.int16)).sum(axis=2)
    mask = d > thr
    rows = np.where(mask.sum(axis=1) > 3)[0]
    cols = np.where(mask.sum(axis=0) > 3)[0]
    if not len(rows) or not len(cols):
        return None
    pad = 10
    y0, y1 = max(0, rows.min() - pad), min(im.height, rows.max() + pad + 1)
    x0, x1 = max(0, cols.min() - pad), min(im.width, cols.max() + pad + 1)
    return x0, y0, x1, y1


def tile(path):
    im = Image.open(path).convert('RGB')
    box = content_box(im)
    if box:
        im = im.crop(box)
    w, h = im.size
    target_h = TH * FILL
    s = target_h / h
    nw = int(round(w * s))
    if nw > TW * 0.96:                      # مايلمسش حواف اللوحة
        nw = int(TW * 0.96)
        s = nw / w
        target_h = h * s
    nh = int(round(target_h))
    up = im.resize((nw, nh), Image.LANCZOS)
    if s < 1:                               # تكبير بسيط: تنعيم خفيف بدل الحدّة الزيادة
        up = up.filter(ImageFilter.UnsharpMask(radius=1.0, percent=55, threshold=2))
    canvas = Image.new('RGB', (TW, TH), CREAM)
    canvas.paste(up, ((TW - nw) // 2, int(round(TH * BASE)) - nh))
    return canvas


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('folder')
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--sheet', default='/downloads/ingest-review.png')
    a = ap.parse_args()

    prods = product_index()
    by_id = {p['id']: p for p in prods}
    by_name = {norm(p['name']): p for p in prods}

    files = []
    for root, _, fs in os.walk(a.folder):
        for f in sorted(fs):
            if f.lower().endswith(EXTS):
                files.append(os.path.join(root, f))

    matched, unknown, dupes = {}, [], []
    for path in sorted(files):
        stem = os.path.splitext(os.path.basename(path))[0].strip()
        p = by_id.get(stem.lower()) or by_name.get(norm(stem))
        if p is None:
            unknown.append(path)
        elif p['id'] in matched:
            dupes.append(f'{p["id"]}: {path} (اتاخد قبل كده من {matched[p["id"]]})')
        else:
            matched[p['id']] = path

    no_img = [p['id'] + ' — ' + p['name'] for p in prods if p['id'] not in matched]
    print(f'ملفات: {len(files)} · اطابق: {len(matched)} · مش معروف: {len(unknown)} · مكرر: {len(dupes)}')
    for u in unknown[:20]:
        print('  مش معروف:', u)
    for d in dupes[:20]:
        print('  مكرر:', d)
    print(f'أصناف من غير صورة جديدة: {len(no_img)}')
    for x in no_img:
        print('   ', x)

    if matched:
        cols, tw, th = 6, 240, 192
        ids = sorted(matched)
        rows = (len(ids) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * tw, rows * (th + 16)), '#dddddd')
        from PIL import ImageDraw
        d = ImageDraw.Draw(sheet)
        for i, pid in enumerate(ids):
            t = tile(matched[pid]).resize((tw, th), Image.LANCZOS)
            x, y = (i % cols) * tw, (i // cols) * (th + 16)
            sheet.paste(t, (x, y))
            d.text((x + 4, y + th + 2), pid, fill='black')
        sheet.save(a.sheet)
        print('معاينة:', a.sheet)

    if not a.apply:
        print('من غير --apply: مفيش أي ملف اتكتب في البرنامج.')
        return

    n = 0
    for pid, path in matched.items():
        t = tile(path)
        t.save(os.path.join(FOOD, f'gen-{pid}-lg.webp'), 'WEBP', quality=92, method=6)
        t.resize((400, 300), Image.LANCZOS).save(os.path.join(FOOD, f'gen-{pid}.webp'), 'WEBP', quality=90, method=6)
        n += 1
    print(f'اتكتب {n} صورة في {FOOD}')


if __name__ == '__main__':
    main()
