"""
Signage slicing service: prices 3D prints from a real slice.

POST /slice  (Authorization: Bearer $SLICER_KEY)
  {model_url, ext: "stl"|"3mf", slicer: "prusaslicer"|"orcaslicer", printer_profile, filament_profile?, process_profile?,
   material, layer_mm?, infill_pct, colours}
-> {ok: true, print_seconds, grams}  or  {ok: false, error}

Printer, filament and process settings come from YOUR exported profiles in /profiles (see README) — never guessed.
Only standard library; one slice at a time per worker; models are deleted after slicing.
"""
import json, os, re, subprocess, tempfile, threading, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

KEY = os.environ.get("SLICER_KEY", "")
PRUSA = os.environ.get("PRUSASLICER_BIN", "/opt/prusaslicer/AppRun")
ORCA = os.environ.get("ORCASLICER_BIN", "/opt/orcaslicer/AppRun")
PROFILES = os.environ.get("PROFILES_DIR", "/profiles")
MAX = 100 * 1024 * 1024
LOCK = threading.Semaphore(int(os.environ.get("SLICER_PARALLEL", "1")))
SAFE = re.compile(r"[^A-Za-z0-9 ._()+-]")

def dur(s):
    """'1d 2h 3m 4s' / '2h 3m' / '45m 10s' -> seconds"""
    t = 0
    for n, u in re.findall(r"(\d+(?:\.\d+)?)\s*([dhms])", s):
        t += float(n) * {"d": 86400, "h": 3600, "m": 60, "s": 1}[u]
    return int(t)

def parse_gcode(text):
    secs = None
    for pat in [r"estimated printing time \(normal mode\)\s*=\s*([^\n]+)", r"total estimated time:\s*([^;\n]+)", r"model printing time:\s*([^;\n]+)"]:
        m = re.search(pat, text)
        if m:
            secs = dur(m.group(1)); break
    grams = None
    m = re.search(r"total filament weight \[g\]\s*[:=]\s*([\d.,\s]+)", text) or re.search(r"filament used \[g\]\s*=\s*([\d.,\s]+)", text)
    if m:
        grams = sum(float(x) for x in re.findall(r"\d+(?:\.\d+)?", m.group(1)))
    return secs, grams

def profile(slicer, kind, name):
    """/profiles/<slicer>/<kind>/<name>.(ini|json); name must be a plain file name."""
    if not name:
        return None
    base = os.path.join(PROFILES, slicer, kind, SAFE.sub("_", name))
    for ext in (".ini", ".json"):
        if os.path.isfile(base + ext):
            return base + ext
    return None

def run(cmd, cwd):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=100)
    return r.returncode, (r.stdout or "") + (r.stderr or "")

def slice_model(b):
    slicer = b.get("slicer")
    if slicer not in ("prusaslicer", "orcaslicer"):
        return {"ok": False, "error": "unknown slicer"}
    ext = b.get("ext")
    if ext not in ("stl", "3mf"):
        return {"ok": False, "error": "STL or 3MF only"}
    infill = int(b.get("infill_pct") or 20)
    printer = profile(slicer, "printer", b.get("printer_profile"))
    if not printer:
        return {"ok": False, "error": f"no printer profile '{b.get('printer_profile')}' on the slicing service"}
    filament = profile(slicer, "filament", b.get("filament_profile") or b.get("material"))
    process = profile(slicer, "process", b.get("process_profile"))
    with tempfile.TemporaryDirectory() as d:
        model = os.path.join(d, "model." + ext)
        with urllib.request.urlopen(b["model_url"], timeout=60) as r, open(model, "wb") as f:
            n = 0
            while True:
                chunk = r.read(1 << 20)
                if not chunk:
                    break
                n += len(chunk)
                if n > MAX:
                    return {"ok": False, "error": "model over 100 MB"}
                f.write(chunk)
        if slicer == "prusaslicer":
            out = os.path.join(d, "out.gcode")
            cmd = [PRUSA, "--export-gcode", "--load", printer]
            for p in (filament, process):
                if p:
                    cmd += ["--load", p]
            cmd += ["--fill-density", f"{infill}%"]
            if b.get("layer_mm") and not process:
                cmd += ["--layer-height", str(float(b["layer_mm"]))]
            cmd += ["--output", out, model]
            code, log = run(cmd, d)
            if code != 0 or not os.path.isfile(out):
                return {"ok": False, "error": log.strip().splitlines()[-1][:300] if log.strip() else "slice failed"}
            text = open(out, encoding="utf-8", errors="ignore").read()
        else:
            settings = ";".join(p for p in (printer, process) if p)
            cmd = [ORCA, "--slice", "0", "--load-settings", settings]
            if filament:
                cmd += ["--load-filaments", filament]
            cmd += ["--outputdir", d, model]
            code, log = run(cmd, d)
            gcodes = [os.path.join(d, f) for f in os.listdir(d) if f.endswith(".gcode")]
            if code != 0 or not gcodes:
                return {"ok": False, "error": log.strip().splitlines()[-1][:300] if log.strip() else "slice failed"}
            text = "\n".join(open(g, encoding="utf-8", errors="ignore").read() for g in gcodes)
        secs, grams = parse_gcode(text)
        if not secs or not grams:
            return {"ok": False, "error": "the slicer finished but its print time or filament weight couldn't be read"}
        return {"ok": True, "print_seconds": secs, "grams": round(grams, 2)}

class H(BaseHTTPRequestHandler):
    def _send(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code); self.send_header("content-type", "application/json"); self.send_header("content-length", str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        if self.path == "/health":
            return self._send(200, {"ok": True, "prusaslicer": os.path.exists(PRUSA), "orcaslicer": os.path.exists(ORCA)})
        self._send(404, {"ok": False})
    def do_POST(self):
        if self.path != "/slice":
            return self._send(404, {"ok": False})
        if not KEY or self.headers.get("authorization") != f"Bearer {KEY}":
            return self._send(401, {"ok": False, "error": "unauthorised"})
        try:
            b = json.loads(self.rfile.read(min(int(self.headers.get("content-length") or 0), 65536)))
            if not str(b.get("model_url", "")).startswith("https://"):
                return self._send(400, {"ok": False, "error": "bad model url"})
            with LOCK:
                return self._send(200, slice_model(b))
        except subprocess.TimeoutExpired:
            return self._send(200, {"ok": False, "error": "slicing took too long"})
        except Exception as e:  # report, never crash the worker
            return self._send(200, {"ok": False, "error": str(e)[:300]})
    def log_message(self, *a):
        pass

if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("PORT", "8080"))), H).serve_forever()
