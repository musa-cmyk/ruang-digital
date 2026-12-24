#!/usr/bin/env python3
"""Installs each released APK in the running emulator and photographs the listed steps. Usage: foto_android.py <apk-dir> <out-dir>"""
import json, pathlib, re, subprocess, sys, time
from PIL import Image, ImageDraw

HERE, APKS, OUT = pathlib.Path(__file__).parent, pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)

def adb(*args, timeout=180):
    return subprocess.run(["adb", *args], capture_output=True, text=True, errors="replace", timeout=timeout).stdout
def shell(command): return adb("shell", command)
def screen():
    shell("uiautomator dump /sdcard/u.xml"); return adb("exec-out", "cat", "/sdcard/u.xml")
def find(text):
    """Exact label first, so 'Catat' does not match 'Catatan'."""
    xml, box = screen(), r'[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"'
    for pattern in (rf'(?:text|content-desc)="{re.escape(text)}"', rf'(?:text|content-desc)="[^"]*{re.escape(text)}[^"]*"'):
        hits = re.findall(pattern + box, xml)
        if hits:
            a, b, c, d = map(int, hits[-1])
            return (a + c) // 2, (b + d) // 2
def wait(text, seconds=40):
    end = time.time() + seconds
    while time.time() < end:
        spot = find(text)
        if spot: return spot
        time.sleep(1)
    raise RuntimeError(f"tidak ada di layar: {text}")

def demo_bar():
    shell("settings put global sysui_demo_allowed 1")
    for extra in ("enter", "clock -e hhmm 0900", "battery -e level 100 -e plugged false", "network -e wifi show -e level 4 -e mobile hide", "notifications -e visible false"):
        shell(f"am broadcast -a com.android.systemui.demo -e command {extra}")

def sample_picture():
    """A drawn landscape, so no real photo is needed."""
    image = Image.new("RGB", (1200, 900), "#cfe6f5"); draw = ImageDraw.Draw(image)
    draw.ellipse((880, 110, 1040, 270), fill="#ffd97a")
    draw.polygon([(0, 620), (320, 300), (680, 640), (900, 420), (1200, 660), (1200, 900), (0, 900)], fill="#6f9f7f")
    draw.rectangle((0, 720, 1200, 900), fill="#4d7d5f")
    image.save("/tmp/pemandangan.jpg", quality=90)
    adb("push", "/tmp/pemandangan.jpg", "/sdcard/Pictures/pemandangan.jpg")
    shell("am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/pemandangan.jpg"); time.sleep(4)
    rows = shell("content query --uri content://media/external/images/media --projection _id:_display_name")
    return re.search(r"_id=(\d+), _display_name=pemandangan", rows)[1]

def run(app, step, shots):
    package = app["paket"]; name, _, value = step.partition(":")
    if name == "buka": shell(f"monkey -p {package} -c android.intent.category.LAUNCHER 1"); time.sleep(14)
    elif name == "foto":
        shell("input keyevent 111"); time.sleep(2)  # hides the keyboard
        path = OUT / f"{app['slug']}-{len(shots) + 1}.png"
        with open(path, "wb") as f: subprocess.run(["adb", "exec-out", "screencap", "-p"], stdout=f, timeout=60)
        shots.append(path)
    elif name == "ketuk": x, y = wait(value); shell(f"input tap {x} {y}"); time.sleep(3)
    elif name == "tunggu": wait(value, 120); time.sleep(2)
    elif name == "tulis": shell("input text '" + value.replace(" ", "%s") + "'"); time.sleep(2)
    elif name == "kembali": shell("input keyevent 4"); time.sleep(2)
    elif name == "jeda": time.sleep(int(value))
    elif name == "gulir": shell("input swipe 540 1700 540 800 400"); time.sleep(2)
    elif name == "gulir-atas":
        for _ in range(3): shell("input swipe 540 900 540 1900 200")
        time.sleep(2)
    elif name == "kirim-gambar":
        shell(f"su shell am start -n {package}/.MainActivity -a android.intent.action.SEND -t image/jpeg --eu android.intent.extra.STREAM content://media/external/images/media/{sample_picture()} --grant-read-uri-permission"); time.sleep(7)
    elif name == "kirim-teks": shell(f"am start -n {package}/.MainActivity -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT '{value}'"); time.sleep(3)
    else: raise RuntimeError(f"langkah tidak dikenal: {step}")

adb("root"); time.sleep(5); adb("wait-for-device")
shell("settings put global hide_error_dialogs 1"); shell("cmd uimode night no"); shell("settings put system system_locales id-ID"); time.sleep(20)
demo_bar()
for app in json.loads((HERE / "karya.json").read_text())["android"]:
    shots = []
    try:
        apk = next((APKS / app["slug"]).glob("*.apk"))
        print(app["slug"], adb("install", "-g", str(apk), timeout=400).strip(), flush=True)
        for step in app["langkah"]: run(app, step, shots)
    except Exception as error:
        print("GAGAL", app["slug"], str(error)[:300], flush=True)
        labels = re.findall(r'(?:text|content-desc)="([^"]+)"', screen()); print("  di layar:", labels[:40], flush=True)
        with open(OUT / f"{app['slug']}-gagal.png", "wb") as f: subprocess.run(["adb", "exec-out", "screencap", "-p"], stdout=f, timeout=60)
    shell(f"am force-stop {app['paket']}")
