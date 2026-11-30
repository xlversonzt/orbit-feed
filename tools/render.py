"""Render the nine original silent loops. Requires Pillow, numpy and ffmpeg on PATH."""
from pathlib import Path
import os
import subprocess
import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / "dist" / "media"
OUT.mkdir(parents=True, exist_ok=True)
W, H, FPS, SECONDS = 400, 600, 15, 8
y, x = np.mgrid[:H, :W]
rng = np.random.default_rng(51)
grain = rng.normal(0, 1.7, (H, W))
stars = rng.random((H, W)) > .996
palettes = [(255, 133, 62), (136, 186, 253), (248, 172, 129),
            (81, 226, 207), (105, 143, 255), (168, 221, 100),
            (247, 128, 170), (248, 194, 98), (140, 156, 255)]

def frame(clip, t):
    color = np.array(palettes[clip])
    shift = clip % 3
    u, v = x - W * .5, y - H * .46
    if clip < 3:
        # An inclined ring crosses behind the top and in front of the bottom of the planet.
        a = -.47 + .13 * shift
        rx, ry = u*np.cos(a) + v*np.sin(a), -u*np.sin(a) + v*np.cos(a)
        ring = np.sqrt(rx**2 + (ry*4.1)**2)
        radius = 104 - 5*shift
        r = np.hypot(u,v)
        z = np.sqrt(np.maximum(0, radius**2-r**2))
        lighting = np.clip((-.74*u-.49*v+.32*z)/radius, 0, 1)
        bands = np.sin(v*.22 + np.sin(u*.028+t)*1.8 + t)
        planet = .08 + lighting**.75*(.80+.11*bands)
        intensity = .045 + .14*np.exp(-((r-radius)/39)**2) + stars*.55
        intensity = np.where(r < radius, planet, intensity)
        visible = (ring>126)&(ring<193)&((r>=radius)|(ry>0))
        intensity = np.where(visible, .32+.46*(.5+.5*np.cos(ring*1.7+t))**2
                             + .12*np.cos(ring*.32), intensity)
    elif clip < 6:
        wave = v + 30*np.sin(u/81+t+shift) + 15*np.cos(u/43 - v/100-t)
        intensity = .045 + .13*np.exp(-abs(v)/150)
        intensity += np.exp(-((wave%13-6.5)/1.2)**2)*np.exp(-(v/172)**2)*.82
    else:
        angle = np.arctan2(v,u)
        r = np.hypot(u,v)
        rings = r + 17*np.sin((4+shift)*angle+t+r/59) + 9*np.cos(3*angle-t)
        intensity = .055 + .88*np.exp(-((rings%14-7)/1.85)**2)*np.exp(-((r-103)/71)**2)
    rgb = intensity[:,:,None]*color + np.array([6,8,14]) + grain[:,:,None]
    return Image.fromarray(np.uint8(np.clip(rgb,0,255)))

for clip in range(9):
    name = f"loop-{clip+1}"
    frame(clip,0).save(OUT / f"{name}.jpg", quality=90)
    command = [os.environ.get("ORBIT_FFMPEG","ffmpeg"), "-v","error","-y","-f","rawvideo",
               "-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-an",
               "-c:v","libx264","-preset","veryfast","-crf","25","-pix_fmt","yuv420p",
               "-movflags","+faststart",str(OUT / f"{name}.mp4")]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as proc:
        for n in range(FPS*SECONDS):
            proc.stdin.write(frame(clip, 2*np.pi*n/(FPS*SECONDS)).tobytes())
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError(name)
    print(name, flush=True)

