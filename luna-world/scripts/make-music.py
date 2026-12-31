"""月光島原創配樂：旋律、和聲與音色全部由這個程式產生，沒有使用任何現成錄音或樂曲。
用法：python3 scripts/make-music.py   （需要 numpy 與 ffmpeg），輸出到 src/music/
檔案長度比一個循環多 0.4 秒；播放時從 LEAD 循環到 LEAD + 循環長度，接點完全相同。"""
import os, subprocess, sys
import numpy as np
SR, LEAD, TAIL = 44100, 0.2, 0.2
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../src/music')
rng = np.random.default_rng(7)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n): return 12 * (int(n[-1]) + 1) + NOTE[n[0]] + (1 if '#' in n else -1 if 'b' in n else 0)
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def t_(d): return np.arange(int(SR * d)) / SR
def soft(x, a=0.004, r=0.05): n, m = int(SR * a), int(SR * r); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def pluck(m, d=1.6, bright=0.5):  # 烏克麗麗：Karplus–Strong 撥弦
    f = hz(m); n = int(round(SR / f)); buf = rng.uniform(-1, 1, n)
    for _ in range(int(3 + 5 * (1 - bright))): buf = 0.5 * (buf + np.roll(buf, 1))
    buf /= np.abs(buf).max(); out = np.empty(int(SR * d * 1.03) + n); out[:n] = buf
    for i in range(n, len(out), n):
        prev = out[i - n:i]; k = min(n, len(out) - i); out[i:i + k] = (0.994 * (0.5 * prev + 0.5 * np.roll(prev, 1)))[:k]
    x = np.interp(np.arange(int(SR * d)) * (n + 0.5) * f / SR, np.arange(len(out)), out)  # 每圈實際延遲 n+0.5 個取樣，重新取樣校準音高
    return soft(x * np.exp(-t_(d) * 1.6), 0.002, 0.1)
def bars(m, d, parts, click=0.0):  # 木琴、鐵琴、音樂盒：不同泛音的敲擊音色
    t = t_(d); x = sum(a * np.sin(2 * np.pi * hz(m) * r * t) * np.exp(-t * k) for r, a, k in parts)
    if click: x += click * rng.normal(size=len(t)) * np.exp(-t * 260)
    return soft(x, 0.002, 0.05)
marimba = lambda m: bars(m, 1.0, [(1, 1, 5.5), (3.93, 0.28, 16), (9.2, 0.07, 40)], 0.05)
glock = lambda m: bars(m, 1.8, [(1, 0.8, 3.2), (2.76, 0.28, 6), (5.4, 0.1, 12)])
box = lambda m: bars(m, 2.6, [(1, 0.9, 2.0), (2, 0.16, 3.4), (3.01, 0.2, 4.5), (5.8, 0.05, 11)], 0.015)
def bass(m, d): t = t_(d); return soft((np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(4 * np.pi * hz(m) * t)) * np.exp(-t * 2.2), 0.008, 0.08)
def pad(m, d):
    t = t_(d); x = sum(np.sin(2 * np.pi * hz(m) * c * t + p) + 0.25 * np.sin(4 * np.pi * hz(m) * c * t) for c, p in ((0.9985, 0), (1.0015, 1.3), (1, 2.4)))
    e = np.minimum(1, t / 0.9) * np.minimum(1, (d - t) / 1.1); return x * e / 3
def shaker(): t = t_(0.09); x = rng.normal(size=len(t)); return np.diff(x, prepend=0) * np.exp(-t * 55) * np.minimum(1, t / 0.008)
def tock(f=880): t = t_(0.12); return np.sin(2 * np.pi * f * t) * np.exp(-t * 60)
def thump(): t = t_(0.3); return np.sin(2 * np.pi * (52 * t + 3.2 * (1 - np.exp(-t * 28)))) * np.exp(-t * 14)

class Mix:
    def __init__(s, length): s.n = int(round(length * SR)); s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2))
    def add(s, at, x, vol, pan=0.0, rev=0.2):  # 超過結尾的餘音繞回開頭，循環才會無縫
        i = (int(at * SR) + np.arange(len(x))) % s.n; g = vol * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]); y = x[:, None] * g
        np.add.at(s.dry, i, y); np.add.at(s.wet, i, y * rev)
    def out(s, peak=0.8):
        n = int(SR * 1.8); t = np.arange(n) / SR; ir = rng.normal(size=(n, 2)) * np.exp(-t * 4.2)[:, None]
        k = np.ones(24) / 24; ir = np.stack([np.convolve(ir[:, c], k, 'same') for c in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0))
        w = np.stack([np.fft.irfft(np.fft.rfft(s.wet[:, c]) * np.fft.rfft(ir[:, c], s.n), s.n) for c in (0, 1)], 1)  # 環狀殘響
        x = s.dry + w; x -= x.mean(0); x = np.tanh(x / np.abs(x).max() * 1.35); return x / np.abs(x).max() * peak

CH = {'C': 'C4 E4 G4 C5', 'Am': 'C4 E4 A4 C5', 'F': 'C4 F4 A4 C5', 'G': 'D4 G4 B4 D5', 'Em': 'B3 E4 G4 B4', 'Dm': 'D4 F4 A4 D5', 'G7': 'D4 F4 G4 B4', 'Fmaj7': 'C4 E4 F4 A4', 'Cmaj7': 'B3 E4 G4 C5', 'Am7': 'C4 E4 G4 A4'}
ROOT = {'C': 'C3', 'Am': 'A2', 'F': 'F2', 'G': 'G2', 'Em': 'E2', 'Dm': 'D3', 'G7': 'G2', 'Fmaj7': 'F2', 'Cmaj7': 'C3', 'Am7': 'A2'}
FIFTH = {'C': 'G2', 'Am': 'E2', 'F': 'C3', 'G': 'D3', 'Em': 'B2', 'Dm': 'A2', 'G7': 'D3', 'Fmaj7': 'C3', 'Cmaj7': 'G2', 'Am7': 'E2'}

def island():
    """樂園：C 大調、每分鐘 108 拍、搖擺八分音符，32 小節 A A' B A"""
    beat = 60 / 108; at = lambda bar, e: (bar * 4 + e // 2 + (0.6 if e % 2 else 0)) * beat  # e：第幾個八分音符
    A = ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G7']; A2 = ['C', 'Am', 'F', 'G', 'Em', 'Am', 'G7', 'C']; B = ['F', 'G', 'Em', 'Am', 'F', 'G', 'Dm', 'G7']
    a = ['E5:0 G5:2 E5:3 D5:5 C5:6', 'E5:0 A5:3 G5:4 E5:6', 'F5:0 A5:2 G5:3 F5:5 C5:6', 'D5:0 B4:3 D5:4', 'E5:0 G5:2 E5:3 G5:5 C6:6', 'A5:0 G5:3 E5:4 C5:6', 'D5:0 F5:2 A5:3 G5:5 F5:6', 'D5:0 B4:2 G4:4']
    a2 = a[:4] + ['G5:0 E5:2 G5:3 B5:4', 'A5:0 C6:2 A5:3 E5:4 G5:6', 'F5:0 D5:2 B4:3 D5:5', 'C5:0 E5:2 C5:4']
    b = ['A5:0 C6:3 A5:4', 'G5:0 B5:3 G5:4 D5:6', 'G5:0 E5:2 B4:4 E5:6', 'A5:0 E5:3 C5:4', 'F5:0 A5:2 C6:3 A5:5 F5:6', 'G5:0 D5:2 G5:3 B5:5', 'A5:0 F5:2 D5:3 F5:5 A5:6', 'G5:0 F5:2 D5:4 B4:6']
    form = [(A, a), (A2, a2), (B, b), (A2, a2)]; m = Mix(32 * 4 * beat); strum = {}
    for s, (chords, tune) in enumerate(form):
        for i, (c, line) in enumerate(zip(chords, tune)):
            bar = s * 8 + i; notes = [midi(n) for n in CH[c].split()]
            for e, v, up in ((0, 1, 0), (2, .75, 0), (3, .5, 1), (5, .6, 1), (6, .8, 0), (7, .5, 1)):  # 島歌刷法
                for k, n in enumerate(notes[::-1] if up else notes):
                    if (n, up) not in strum: strum[n, up] = pluck(n, 1.1, 0.75 if up else 0.5)
                    m.add(at(bar, e) + k * 0.013, strum[n, up], 0.15 * v * rng.uniform(.9, 1.05), -0.35, 0.15)
            m.add(at(bar, 0), bass(midi(ROOT[c]), 0.75), 0.5, 0, 0.03); m.add(at(bar, 4), bass(midi(FIFTH[c]), 0.6), 0.4, 0, 0.03)
            for e in (0, 4): m.add(at(bar, e), thump(), 0.32, 0, 0.02)
            for e in range(8): m.add(at(bar, e), shaker(), (0.035, 0.06)[e % 4 == 2] * (1 if e % 2 == 0 else .6), 0.45, 0.1)
            for e in (2, 6): m.add(at(bar, e), tock(), 0.05, 0.25, 0.3)
            for q in line.split():
                n, e = q.split(':'); m.add(at(bar, int(e)), marimba(midi(n)), 0.36, 0.15, 0.25)
                if s in (1, 3) and int(e) % 4 == 0: m.add(at(bar, int(e)), glock(midi(n) + 12), 0.07, 0.5, 0.5)
            if s == 2: m.add(at(bar, 0), pad(midi(CH[c].split()[2]), 4 * beat), 0.09, -0.1, 0.5)
            if i % 4 == 3 and s != 2:
                for k, n in enumerate(notes): m.add(at(bar, 6) + k * beat / 6, glock(n + 24), 0.05, 0.6, 0.6)
    return m, 32 * 4 * beat
def room():
    """室內與聊天：每分鐘 66 拍，音樂盒與柔和長音，留白多，不干擾閱讀"""
    beat = 60 / 66; m = Mix(16 * 4 * beat)
    chords = ['Cmaj7', 'Am7', 'Fmaj7', 'G', 'Cmaj7', 'Em', 'Fmaj7', 'G', 'Am7', 'Em', 'Fmaj7', 'Cmaj7', 'Dm', 'G7', 'Cmaj7', 'Cmaj7']
    tune = ['E5:0 G5:3', 'C5:0 E5:2', 'A4:0 C5:3', 'D5:0', 'G5:0 E5:3', 'B4:0 G4:2', 'A4:0 C5:2 E5:3', 'D5:0', 'E5:0 C5:3', 'B4:0 E5:2', 'C5:0 A4:3', 'G4:0', 'F5:0 D5:2', 'B4:0 D5:3', 'C5:0', 'G4:2']
    for i, (c, line) in enumerate(zip(chords, tune)):
        t0 = i * 4 * beat; notes = [midi(n) for n in CH[c].split()]
        for k, n in enumerate(notes[:3]): m.add(t0 - 0.3, pad(n, 4 * beat + 1.0), 0.13, (-0.5, 0, 0.5)[k], 0.4)
        m.add(t0, bass(midi(ROOT[c]), 2.4), 0.22, 0, 0.1)
        for k, n in enumerate((notes[0], notes[1], notes[2], notes[1])): m.add(t0 + k * beat + 0.5 * beat, pluck(n, 1.8, 0.2), 0.07, -0.3, 0.5)
        for q in line.split(): n, b = q.split(':'); m.add(t0 + int(b) * beat, box(midi(n)), 0.24, 0.2, 0.6)
    return m, 16 * 4 * beat

os.makedirs(OUT, exist_ok=True)
for name, make, rate in (('island', island, '96k'), ('room', room, '64k')):
    mix, length = make(); x = mix.out(); n = len(x); lead, tail = int(LEAD * SR), int(TAIL * SR)
    y = np.concatenate([x[n - lead:], x, x[:tail]]); path = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-metadata', 'title=Luna World - ' + name, '-c:a', 'libmp3lame', '-b:a', rate, path], input=y.astype('<f4').tobytes(), check=True)
    seam = np.abs(x[0] - x[-1]).max(); print(name, '循環', round(length, 4), '秒', os.path.getsize(path) // 1024, 'KB', '接點差', round(float(seam), 4), 'RMS', round(float(np.sqrt((x ** 2).mean())), 3))
