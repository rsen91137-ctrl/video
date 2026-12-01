"""Minimal Replicate client (auth header is injected by the environment proxy).

Usage:
  python rep.py MODEL OUT_DIR '{"prompt": "...", "image_input": ["@/path/to/img.jpg"]}'
Values starting with "@" are local files, sent as data URIs (or uploaded via /v1/files if large).
"""
import sys, json, time, base64, mimetypes, os, urllib.request, urllib.error

API = "https://api.replicate.com/v1"


def _req(method, url, data=None, headers=None, timeout=120):
    h = {"Content-Type": "application/json", "User-Agent": "replicate-client/0.1"}
    if headers:
        h.update(headers)
    body = json.dumps(data).encode() if data is not None else None
    r = urllib.request.Request(url, data=body, method=method, headers=h)
    for attempt in range(8):
        try:
            with urllib.request.urlopen(r, timeout=timeout) as resp:
                return json.loads(resp.read().decode())
        except urllib.error.HTTPError as e:
            txt = e.read().decode()[:2000]
            if e.code == 429 and attempt < 7:
                try:
                    wait = float(json.loads(txt).get("retry_after", 5)) + 1
                except Exception:
                    wait = 10
                time.sleep(min(wait * (attempt + 1), 60))
                continue
            raise RuntimeError(f"HTTP {e.code}: {txt}")


def upload_file(path):
    """Upload via the files API; returns the file's URL usable as model input."""
    boundary = "----replicateupload7f3a"
    mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
    name = os.path.basename(path)
    payload = open(path, "rb").read()
    body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"content\"; filename=\"{name}\"\r\n"
            f"Content-Type: {mime}\r\n\r\n").encode() + payload + f"\r\n--{boundary}--\r\n".encode()
    r = urllib.request.Request(API + "/files", data=body, method="POST",
                               headers={"Content-Type": f"multipart/form-data; boundary={boundary}", "User-Agent": "replicate-client/0.1"})
    with urllib.request.urlopen(r, timeout=300) as resp:
        d = json.loads(resp.read().decode())
    return d["urls"]["get"]


def to_input_value(v):
    if isinstance(v, str) and v.startswith("@"):
        path = v[1:]
        size = os.path.getsize(path)
        if size < 6_000_000:
            mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
            return f"data:{mime};base64," + base64.b64encode(open(path, "rb").read()).decode()
        return upload_file(path)
    if isinstance(v, list):
        return [to_input_value(x) for x in v]
    return v


def run(model, inp, out_dir, prefix="out", version=None, poll=3, max_wait=3600):
    os.makedirs(out_dir, exist_ok=True)
    inp = {k: to_input_value(v) for k, v in inp.items()}
    if version:
        pred = _req("POST", API + "/predictions", {"version": version, "input": inp})
    else:
        pred = _req("POST", f"{API}/models/{model}/predictions", {"input": inp})
    pid = pred["id"]
    print("prediction", pid, pred["status"], flush=True)
    t0 = time.time()
    while pred["status"] not in ("succeeded", "failed", "canceled"):
        if time.time() - t0 > max_wait:
            raise RuntimeError("timeout waiting for prediction " + pid)
        time.sleep(poll)
        pred = _req("GET", f"{API}/predictions/{pid}")
    print("status", pred["status"], "metrics", pred.get("metrics"), flush=True)
    if pred["status"] != "succeeded":
        print("error", pred.get("error"), flush=True)
        print((pred.get("logs") or "")[-3000:], flush=True)
        return pred, []
    out = pred["output"]
    urls = []
    def collect(o):
        if isinstance(o, str) and o.startswith("http"):
            urls.append(o)
        elif isinstance(o, list):
            for x in o:
                collect(x)
        elif isinstance(o, dict):
            for x in o.values():
                collect(x)
    collect(out)
    files = []
    for i, u in enumerate(urls):
        ext = os.path.splitext(u.split("?")[0])[1] or ".bin"
        fn = os.path.join(out_dir, f"{prefix}_{i}{ext}" if len(urls) > 1 else f"{prefix}{ext}")
        dl = urllib.request.Request(u, headers={"User-Agent": "replicate-client/0.1"})
        with urllib.request.urlopen(dl, timeout=600) as resp, open(fn, "wb") as f:
            f.write(resp.read())
        files.append(fn)
        print("saved", fn, flush=True)
    json.dump({"id": pid, "model": model, "metrics": pred.get("metrics"), "output": out},
              open(os.path.join(out_dir, prefix + ".json"), "w"), indent=1)
    return pred, files


if __name__ == "__main__":
    model, out_dir, inp = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
    prefix = sys.argv[4] if len(sys.argv) > 4 else "out"
    run(model, inp, out_dir, prefix)
