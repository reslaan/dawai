# Original sounds for دوائي, synthesised from scratch (no samples), so the app can ship them freely.
import numpy as np, subprocess, os, sys
from scipy.io import wavfile
SR = 44100
OUT = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)

def T(d): return np.arange(int(SR * d)) / SR
def env(t, a, d):
    e = np.exp(-np.maximum(t - a, 0) / d)
    return np.where(t < a, t / max(a, 1e-4), e)
def place(buf, x, at):
    x = x.copy(); n = min(len(x), int(SR*0.04)); x[-n:] *= np.linspace(1, 0, n) ** 2   # every note ends at zero: no clicks
    i = int(at * SR); j = min(len(buf), i + len(x)); buf[i:j] += x[:j - i]; return buf
def soft(f, dur=1.2, dec=0.45, h2=0.18):
    t = T(dur); return (np.sin(2*np.pi*f*t) + h2*np.sin(2*np.pi*2*f*t) + 0.05*np.sin(2*np.pi*3*f*t)) * env(t, 0.008, dec)
def marimba(f, dur=1.0):
    t = T(dur)
    x = np.sin(2*np.pi*f*t)*env(t, 0.002, 0.32) + 0.35*np.sin(2*np.pi*3.93*f*t)*env(t, 0.001, 0.05) + 0.06*np.sin(2*np.pi*9.2*f*t)*env(t, 0.001, 0.015)
    return x
def bell(f, dur=2.2, dec=0.9):
    t = T(dur); x = np.zeros_like(t)
    for r, a, d in [(0.5, .35, 1.4), (1, 1, 1), (1.19, .45, .8), (1.56, .3, .6), (2, .45, .55), (2.51, .2, .35), (3.01, .15, .25), (4.07, .08, .15)]:
        x += a*np.sin(2*np.pi*f*r*t + r)*env(t, 0.002, dec*d)
    return x
def drop(f, dur=0.35):
    t = T(dur); fr = f*(0.55 + 0.45*(1 - np.exp(-t/0.025)))
    ph = 2*np.pi*np.cumsum(fr)/SR
    return np.sin(ph)*env(t, 0.003, 0.07)
def beep(f, dur):
    t = T(dur)
    x = np.sin(2*np.pi*f*t) + 0.3*np.sin(2*np.pi*3*f*t) + 0.12*np.sin(2*np.pi*5*f*t)
    a = np.minimum(1, np.minimum(t/0.006, (dur - t)/0.012)); return x*np.clip(a, 0, 1)
def pluck(f, dur=1.4):
    n = int(SR*dur); p = int(SR/f); buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        v = buf[i % p]; out[i] = v; buf[i % p] = 0.996*0.5*(v + buf[(i+1) % p])
    t = T(dur); return out*env(t, 0.001, 0.6)
def reverb(x, mix=0.16, length=0.7):
    t = T(length); ir = rng.normal(0, 1, len(t))*np.exp(-t/0.18); ir[0] = 0
    wet = np.convolve(x, ir)[:len(x)]; wet /= (np.max(np.abs(wet)) + 1e-9)
    return x*(1 - mix) + wet*mix*np.max(np.abs(x))
def fin(x, rms=0.2, tail=0.02):
    # same perceived level across sounds: match the loudness of the sounding part, then limit the peaks softly
    x = x - np.mean(x); act = x[np.abs(x) > 0.01*np.max(np.abs(x))]
    x = x*(rms/np.sqrt(np.mean(act**2)))
    pk = np.max(np.abs(x))
    if pk > 0.95: x = x*(0.95/pk)   # clean: never distort, a peaky bell just ends up a little quieter
    n = int(SR*tail); x[-n:] *= np.linspace(1, 0, n); x[:64] *= np.linspace(0, 1, 64); return x

SOUNDS = {}
# --- notification sounds (short)
b = np.zeros(int(SR*1.7)); place(b, soft(659.3), 0); place(b, soft(987.8), 0.17); SOUNDS['n_calm'] = fin(reverb(b), 0.2)
b = np.zeros(int(SR*2.1)); place(b, bell(1568, 2.0, 0.8), 0); SOUNDS['n_bell'] = fin(reverb(b, 0.12), 0.2)
b = np.zeros(int(SR*0.9)); [place(b, drop(f), at) for f, at in [(1250, 0), (1700, .12), (1450, .24)]]; SOUNDS['n_drops'] = fin(reverb(b, .2), 0.2)
b = np.zeros(int(SR*1.3)); place(b, marimba(1046.5), 0); place(b, 0.9*marimba(1318.5), 0.14); SOUNDS['n_marimba'] = fin(reverb(b, .12), 0.2)
b = np.zeros(int(SR*1.6)); [place(b, soft(f, 1.2, 0.32, 0.3), i*0.09) for i, f in enumerate([523.3, 659.3, 784, 1046.5])]; SOUNDS['n_rise'] = fin(reverb(b, .18), 0.2)
b = np.zeros(int(SR*0.75)); [place(b, beep(f, .12), at) for f, at in [(1397, 0), (1865, .18), (1397, .36)]]; SOUNDS['n_clear'] = fin(b, 0.5)
# --- ring sounds (loop until the dose is logged)
b = np.zeros(int(SR*2.4))
for k in range(2):
    for i in range(4): place(b, beep(2093, 0.075), k*1.2 + i*0.13)
SOUNDS['r_alarm'] = fin(b, 0.55, 0.005)
b = np.zeros(int(SR*3.4)); mel = [659.3, 784, 1046.5, 784, 880, 1046.5, 1318.5, 1046.5]
for i, f in enumerate(mel): place(b, marimba(f, 0.9), i*0.21)
SOUNDS['r_morning'] = fin(reverb(b, .12), 0.24, 0.05)
b = np.zeros(int(SR*3.2)); [place(b, bell(f, 2.0, .7), at) for f, at in [(784, 0), (659.3, .45), (523.3, .9)]]; SOUNDS['r_chimes'] = fin(reverb(b, .1), 0.22, 0.08)
t = T(1.0); ring = (np.sin(2*np.pi*440*t) + np.sin(2*np.pi*480*t))*(0.55 + 0.45*np.sign(np.sin(2*np.pi*20*t)))
ring *= np.clip(np.minimum(t/0.01, (1 - t)/0.02), 0, 1)
b = np.zeros(int(SR*4.0)); place(b, ring, 0); place(b, ring, 1.4); SOUNDS['r_phone'] = fin(b, 0.35, 0.005)

# a rooster crow ("ko-ke-ko-koooo"), synthesised: a strained, buzzy voice with fast flutter through bright resonances
from scipy.signal import butter, sosfilt, lfilter
def reson(x, f, bw):
    r = np.exp(-np.pi*bw/SR); th = 2*np.pi*f/SR
    return lfilter([1 - r], [1, -2*r*np.cos(th), r*r], x)
def crow():
    # (duration, pitch points Hz, loudness points)
    segs=[(0.11,[480,700,620],[0,1,.6]),(0.04,None,None),(0.10,[620,760,700],[0,1,.7]),(0.04,None,None),(0.12,[700,880,820],[0,1,.8]),(0.03,None,None),
          (1.15,[760,980,1040,1010,990,960,700],[0,1,1,1,.95,.9,0])]
    out=[];ph=0.0
    for dur,fp,ap in segs:
        n=int(SR*dur)
        if not fp: out.append(np.zeros(n));continue
        t=np.arange(n)/SR
        f0=np.interp(t,np.linspace(0,dur,len(fp)),fp)
        f0*=1+0.035*np.sin(2*np.pi*31*t)+0.01*rng.normal(0,1,n)        # fast flutter + jitter: the strained, rattling quality
        phs=ph+2*np.pi*np.cumsum(f0)/SR;ph=phs[-1]
        saw=sum(((-1)**(k+1))/k*np.sin(k*phs) for k in range(1,20))   # bright, buzzy source
        sub=0.35*np.sin(phs/2)*(np.sin(2*np.pi*3*t)>0.3)               # bursts of period doubling (roughness)
        amp=np.interp(t,np.linspace(0,dur,len(ap)),ap)
        amp=np.minimum(amp,np.clip(t/0.012,0,1))*np.clip((dur-t)/0.03,0,1)
        amp*=1+0.3*np.sin(2*np.pi*31*t+1)
        out.append((saw+sub)*amp)
    x=np.concatenate(out)
    y=reson(x,1150,260)+0.9*reson(x,2300,380)+0.55*reson(x,3400,500)+0.25*reson(x,650,200)
    y+=0.06*rng.normal(0,1,len(y))*np.abs(x)                             # breath
    return sosfilt(butter(2,350,'highpass',fs=SR,output='sos'),y)
# the rooster ringing uses the user's own recording when it's here: one crow, then a pause, looped
def recorded_crow(path):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(float)/32768
    w = int(SR*0.02); e = np.array([np.sqrt(np.mean(x[k:k+w]**2)) for k in range(0, len(x)-w, w)])
    on = e > np.max(e)*0.08
    runs = []; k = 0
    while k < len(on):
        if on[k]:
            st = k
            while k < len(on) and (on[k] or any(on[k:k+15])): k += 1   # bridge gaps under 0.3 s
            runs.append((st, k))
        k += 1
    runs = [r for r in runs if (r[1]-r[0])*0.02 > 1.0]
    best = max(runs[:3], key=lambda r: e[r[0]:r[1]].mean())                  # the cleanest strong crow
    a = max(0, best[0]*w - int(SR*0.04)); b = min(len(x), best[1]*w + int(SR*0.12))
    c = x[a:b].copy(); n = int(SR*0.01); c[:n] *= np.linspace(0, 1, n); n = int(SR*0.12); c[-n:] *= np.linspace(1, 0, n)
    c = sosfilt(butter(2, 120, 'highpass', fs=SR, output='sos'), c)
    out = np.zeros(len(c) + int(SR*1.3)); out[:len(c)] = c; return out
src = os.path.join(OUT, 'rooster_src.mp3')
if os.path.exists(src): SOUNDS['r_rooster'] = fin(recorded_crow(src), 0.3, 0.02)
else:
    b=np.zeros(int(SR*3.4)); place(b, crow(), 0.03); SOUNDS['r_rooster'] = fin(reverb(b, .14), 0.33, 0.05)

if __name__ == '__main__':
    www = os.path.join(OUT, '..', 'www', 'sounds'); raw = os.path.join(OUT, '..', 'android', 'res', 'raw')
    os.makedirs(www, exist_ok=True); os.makedirs(raw, exist_ok=True)
    for k, x in SOUNDS.items():
        wav = os.path.join(OUT, k + '.wav'); wavfile.write(wav, SR, (x*32767).astype(np.int16))
        # the phone plays OGG from res/raw; the in-app preview uses MP3, which every browser plays
        ogg = os.path.join(raw, k + '.ogg'); mp3 = os.path.join(www, k + '.mp3')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-c:a', 'libvorbis', '-q:a', '5', ogg], check=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', mp3], check=True)
        print(k, round(len(x)/SR, 2), 's', os.path.getsize(ogg)//1024, 'KB')
