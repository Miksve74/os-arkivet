#!/usr/bin/env python3
"""Create uniform 16:9 sport film display copies, with originals never overwritten.

Owner-approved 2026-12-31: smooth panoramic widening confined to outer edges;
keep central region unchanged and every source frame, no crop, no added audio.
Run locally with ffmpeg/ffprobe and numpy after each new approved original.
`--check` verifies exact input/output/poster hashes, actual dimensions and timing.
"""
import argparse, hashlib, json, math, subprocess, tempfile
from pathlib import Path
from fractions import Fraction
from concurrent.futures import ThreadPoolExecutor
import numpy as np
ROOT=Path(__file__).resolve().parents[1]/'public'
TARGET=ROOT/'sport-motion-formats.mjs'
PREFIX='// Uniform 16:9 display copies and matching first frames from approved original films.\n// Generated locally; original MP4 bytes and directory illustrations are unchanged.\nexport const sportMotionFormats=Object.freeze('
MAX_BYTES=3_900_000
METHOD='panorama-edge-v1'
BORDER_METHOD='letterbox-edge-v1'
PILLAR_METHOD='pillarbox-edge-v1'
# Exact approved sources with baked-in thin black bars at their edges.
# Bind the cleanup to the reviewed original bytes; never blindly crop new films.
BORDER_ORIGINALS={
 'alpine-skiing.mp4':'1ac00989157072330f3a8ba5dd9d2ecb94fe3b9a922c9d3f62628160821212ed',
 'alpinism.mp4':'c363404d95e5bde11e1f65db75cce8840c150e95385d4d72dfe90f21a8f9c808',
 'badminton.mp4':'4704662aa24400ff2ad999bcb660213f5a26e3cb1ed7f9fdbffddb943a770780',
 'baseball.mp4':'3070d6b4225f50ed13f43468221a4cd49206cc35948949d2b9ef123396cca40e',
 'basketball.mp4':'1d17ed8eaae04e82bc6e563b123c31d66540341de55684ee7be0e26656549b3a',
 'ski-jumping.mp4':'b2879e6848b0d817e3fa8c2bef10df571ee26068d64ff249d670301e4a7cc867',
 'art-competitions.mp4':'55055d78cfcd7a0b5b56c7e45a8dd029a0f20a713357853646168e9ea2cb4fe6',
 'jeu-de-paume.mp4':'2ba25d1ed052e18388f96889a60725e73c51ba22513f5c5c399c9aaf384505df',
 'diving.mp4':'5df4dbe1d7245309e4e17ae0d155851d1f164dff44e99b9a5ba53316f7cbb1bb',
 'fencing.mp4':'cc63adb04885877a948cf9cb94503beb11c9200ae184a2c89bffe699b5b363f4',
 'football.mp4':'b0b131cd70540e6887c3d86748e62845a3f5d619db846065a12371672e489e9a',
 'swimming.mp4':'d3517c953b57cd5995f8752ef8517cced1886de5f42c9a78f680394cda94d880',
 'modern-pentathlon.mp4':'69327abbeb769595ff952f0742ac39aeef96054bc060b6d288485b3c8396a5b9',
}
# The new 16:9 copies contain these exact thin bars in the encoded source.
# Values are derived from whole-frame inspection across every decoded frame.
BORDER_FIELDS={
 'art-competitions.mp4':'top=8:bottom=7',
 'jeu-de-paume.mp4':'left=3:right=3',
 'diving.mp4':'left=3:right=3',
 'swimming.mp4':'left=3:right=3',
 'modern-pentathlon.mp4':'left=3:right=3',
}
# 8:5 source content was padded to 16:9 by the supplied compression.
# 62 pixels per edge are padded columns (up to 2px codec ringing), not athletes.
PILLAR_ORIGINALS={
 'breaking.mp4':('80b0e322c7a9c412c463d0b31b818c5eef9722103deaba5e974907bbb52ab051',62,62),
 'sport-climbing.mp4':('82f8fb43d5696971280ce0a1f8d72f645fefe147c77a175884d74aaf097d0dcb',62,62),
 'field-hockey.mp4':('ede66ee9162ec98d1c4ea1e5c6c0bb11bd2bd54f954f4fe1d3a1d2eafdc6451e',62,62),
 'sailing.mp4':('eb5030c0a1c0081c603efbacfce6e0836606f885b8e20c3a5bbb63d817542584',62,62),
 'water-polo.mp4':('7e7ca47add283ef34e13e332849f1a61ef7775fbb5e78bd3da41de8b81968f2e',62,62),
 'lacrosse.mp4':('d18ff9b23f2aba4d58a4fb432b008aadbbbb50c8f74c4b9188cd6caf478629ce',62,62),
}


def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def probe(path):
 return json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,display_aspect_ratio,nb_frames,duration,r_frame_rate,avg_frame_rate,codec_name','-of','json',str(path)]))['streams'][0]
def ratio(info):
 w,h=info['width'],info['height'];a,b=map(int,(info.get('display_aspect_ratio') or f'{w}:{h}').split(':'));g=math.gcd(a,b);return a//g,b//g

def maps(w,h,wd,hd,td):
 # Existing library is 720px tall. Keep the centre scaled only by uniform
 # source-height normalisation if a future film uses another resolution.
 assert h==hd and w<wd, (w,h,wd,hd)
 delta=(wd-w)/2;E=int(w*.22);L=E+delta;d0=2*E/L-1;assert d0>0
 x=np.arange(wd,dtype=np.float64)
 m=np.where(x<L,d0*x+(1-d0)*x*x/(2*L),x-delta)
 r=wd-1-x;right=d0*r+(1-d0)*r*r/(2*L)
 m=np.where(r<L,w-1-right,m);m=np.clip(np.rint(m),0,w-1).astype('>u2')
 ym=np.broadcast_to(np.arange(h,dtype='>u2')[:,None],(hd,wd));xm=np.broadcast_to(m[None,:],(hd,wd))
 # No folding/crop; all input x positions occur, monotonic map, central x identity.
 assert (np.diff(m.astype(int))>=0).all() and set(m.astype(int))==set(range(w))
 assert np.array_equal(m[math.ceil(L):math.floor(wd-L)].astype(int),np.rint(x[math.ceil(L):math.floor(wd-L)]-delta).astype(int))
 for name,arr in [('xmap',xm),('ymap',ym)]:
  p=td/(name+'.pgm');p.write_bytes(f'P5\n{wd} {hd}\n65535\n'.encode()+arr.astype('>u2').tobytes())

def render(film,info,output,letterbox=False,pillar=None):
 w,h=info['width'],info['height'];frames=int(info['nb_frames']);duration=float(info['duration']);fr=info['r_frame_rate'];wd,hd=1280,720
 output.parent.mkdir(parents=True,exist_ok=True)
 with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
  td=Path(tmp)
  if letterbox:
   assert (w,h)==(wd,hd)
   # Extend the adjacent eight natural image rows into the encoded bars.
   # The entire original 1280x704 active picture remains pixel-aligned.
   args=['ffmpeg','-hide_banner','-loglevel','error','-i',str(film),'-vf','fillborders='+BORDER_FIELDS.get(film.name,'top=8:bottom=8')+':mode=mirror,setsar=1','-map','0:v:0']
  else:
   l,r=pillar[1:] if pillar else (0,0)
   active=w-l-r;maps(active,h,wd,hd,td)
   crop=f'crop={active}:{h}:{l}:0,' if pillar else ''
   args=['ffmpeg','-hide_banner','-loglevel','error','-filter_complex_threads','2','-i',str(film),'-loop','1','-framerate',fr,'-i',str(td/'xmap.pgm'),'-loop','1','-framerate',fr,'-i',str(td/'ymap.pgm'),'-filter_complex','[0:v]'+crop+'setsar=1[v];[v][1:v][2:v]remap[out]','-map','[out]']
  args+=['-frames:v',str(frames),'-an','-fps_mode','passthrough','-c:v','libx264','-threads','2','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart']
  # The approved preview used CRF 20; Web display caps throughput so the
  # app still loads only one compact file. Re-encode only when size necessitates.
  rate=max(500,int((MAX_BYTES-150000)*8/duration/1000))
  temporary=td/'out.mp4'
  subprocess.run(args+['-crf','20','-maxrate',f'{rate}k','-bufsize',f'{rate*2}k','-y',str(temporary)],check=True)
  if temporary.stat().st_size>MAX_BYTES:
   # Prefer deterministic bounded bitrate with a fresh two-pass encode.
   br=int(rate*.95);log=str(td/'pass');subprocess.run(args+['-b:v',f'{br}k','-pass','1','-passlogfile',log,'-f','null','-y','/dev/null'],check=True)
   subprocess.run(args+['-b:v',f'{br}k','-pass','2','-passlogfile',log,'-y',str(temporary)],check=True)
  assert temporary.stat().st_size<=MAX_BYTES,(film.name,temporary.stat().st_size)
  di=probe(temporary);assert ratio(di)==(16,9) and int(di['nb_frames'])==frames,(film.name,di,info)
  assert abs(float(di['duration'])-duration)<=max(.025,1/float(Fraction(info['avg_frame_rate']))+.001),(film.name,di,info)
  output.parent.mkdir(parents=True,exist_ok=True);temporary.replace(output)

def build_one(film,old,check):
 info=probe(film);w,h=info['width'],info['height'];a,b=ratio(info);source='./'+film.relative_to(ROOT).as_posix();source_sha=sha(film)
 letterbox=film.name in BORDER_ORIGINALS
 if letterbox:assert source_sha==BORDER_ORIGINALS[film.name],f'New original needs border review: {film.name}'
 pillar=PILLAR_ORIGINALS.get(film.name)
 if pillar:assert source_sha==pillar[0] and (w,h)==(1280,720),f'New original needs pillar review: {film.name}'
 display=film if (a,b)==(16,9) and not letterbox and not pillar else ROOT/'sport-motion/wide'/film.name
 method=BORDER_METHOD if letterbox else PILLAR_METHOD if pillar else METHOD if display!=film else 'original'
 poster=ROOT/'sport-motion/posters'/f'{film.stem}{"-edge" if letterbox else ""}.webp';p=old.get(source)
 original={'ratio':[a,b],'width':w,'height':h,'sha256':source_sha,'frames':int(info['nb_frames']),'duration':float(info['duration'])}
 valid=isinstance(p,dict) and p.get('original')==original and p.get('method')==method and display.is_file() and poster.is_file() and p.get('displaySha256')==sha(display) and p.get('posterSha256')==sha(poster)
 if not valid:
  assert not check,f'Stale or missing display copy: {film.name}'
  if display!=film: render(film,info,display,letterbox,pillar)
  poster.parent.mkdir(parents=True,exist_ok=True)
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-i',str(display),'-frames:v','1','-vf','setsar=1','-c:v','libwebp','-quality','82','-y',str(poster)],check=True)
 di=probe(display);pi=probe(poster);assert ratio(di)==(16,9) and (pi['width'],pi['height'])==(di['width'],di['height']);assert int(di['nb_frames'])==original['frames'];assert abs(float(di['duration'])-original['duration'])<=max(.025,1/float(Fraction(info['avg_frame_rate']))+.001)
 assert sha(film)==source_sha and (display==film or display.stat().st_size<=MAX_BYTES)
 print('PASS',film.name,f'{w}x{h}→{di["width"]}x{di["height"]}',original['frames'],f'{float(di["duration"]):.6f}s',display.stat().st_size,flush=True)
 return source,{'method':method,'original':original,'src':'./'+display.relative_to(ROOT).as_posix(),'width':di['width'],'height':di['height'],'displaySha256':sha(display),'poster':'./'+poster.relative_to(ROOT).as_posix(),'posterSha256':sha(poster)}

def build(check=False,jobs=2):
 old=json.JSONDecoder().raw_decode(TARGET.read_text().split('Object.freeze(',1)[1])[0] if TARGET.is_file() else {}
 films=sorted((ROOT/'sport-motion').glob('*.mp4'))+[ROOT/'os-kollen-results-loop.mp4']
 with ThreadPoolExecutor(max_workers=jobs) as pool: result=dict(pool.map(lambda f:build_one(f,old,check),films))
 text=PREFIX+json.dumps(result,indent=2,ensure_ascii=False)+');\n'
 if check:assert TARGET.read_text()==text,'Display format manifest drift'
 else:TARGET.write_text(text)
 print(f'PASS {len(result)} actual 16:9 display films, matching first frames, exact source hashes and frame counts',flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');p.add_argument('--jobs',type=int,default=2);args=p.parse_args();build(args.check,args.jobs)
