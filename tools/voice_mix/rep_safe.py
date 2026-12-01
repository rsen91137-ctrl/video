"""Billing-safe, resumable Replicate runner (one prediction per call, never retried on billing errors).

usage:
  rep_safe.py create  VERSION OUT_DIR PREFIX 'JSON_INPUT' [max_wait]   -> creates ONE prediction, polls, downloads
  rep_safe.py resume  PRED_ID OUT_DIR PREFIX [max_wait]                 -> polls an existing prediction, downloads
Values starting with "@" in the input are local files (data URI if < 6 MB, else uploaded via /v1/files).
On HTTP 402 / insufficient credit / billing errors it writes work/sample/CREDIT_EXHAUSTED and exits with code 42.
If that flag file exists, 'create' refuses to run.
The prediction id is written to OUT_DIR/PREFIX.pred_id immediately after creation so polling can be resumed.
"""
import sys, os, json, time, urllib.request
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
sys.path.insert(0, SP + '/scripts')
import rep  # noqa: E402

FLAG = SP + '/work/sample/CREDIT_EXHAUSTED'
API = rep.API


def is_billing(msg):
    m = (msg or '').lower()
    return ('http 402' in m or 'payment required' in m or 'insufficient credit' in m or 'insufficient_credit' in m
            or 'billing' in m or 'out of credit' in m or ('credit' in m and ('exhaust' in m or 'insufficient' in m)))


def billing_stop(msg):
    open(FLAG, 'w').write(time.strftime('%F %T') + ' ' + str(msg)[:2000])
    print('BILLING/CREDIT ERROR -> stop. ' + str(msg)[:500], flush=True)
    sys.exit(42)


def poll(pid, out_dir, prefix, max_wait):
    t0 = time.time()
    pred = None
    errs = 0
    last_status = None
    while True:
        try:
            pred = rep._req('GET', f'{API}/predictions/{pid}')
            errs = 0
        except Exception as e:  # transient network errors: keep polling (never re-create)
            if is_billing(str(e)):
                billing_stop(e)
            errs += 1
            print('poll error', errs, str(e)[:200], flush=True)
            if errs > 40:
                raise
            time.sleep(15)
            continue
        st = pred['status']
        if st != last_status:
            print(time.strftime('%T'), 'status', st, flush=True)
            last_status = st
        if st in ('succeeded', 'failed', 'canceled'):
            break
        if time.time() - t0 > max_wait:
            raise RuntimeError('timeout waiting for prediction ' + pid)
        time.sleep(10)
    logs = pred.get('logs') or ''
    open(os.path.join(out_dir, prefix + '.logs.txt'), 'w').write(logs)
    json.dump({k: pred.get(k) for k in ('id', 'status', 'error', 'metrics', 'output', 'created_at', 'started_at',
                                        'completed_at', 'version')},
              open(os.path.join(out_dir, prefix + '.pred.json'), 'w'), indent=1)
    print('status', pred['status'], 'metrics', pred.get('metrics'), flush=True)
    if pred['status'] != 'succeeded':
        err = str(pred.get('error'))
        print('error', err, flush=True)
        print(logs[-3000:], flush=True)
        if is_billing(err) or is_billing(logs[-2000:]):
            billing_stop(err)
        return pred, []
    urls = []

    def collect(o):
        if isinstance(o, str) and o.startswith('http'):
            urls.append(o)
        elif isinstance(o, list):
            for x in o:
                collect(x)
        elif isinstance(o, dict):
            for x in o.values():
                collect(x)
    collect(pred['output'])
    files = []
    for i, u in enumerate(urls):
        ext = os.path.splitext(u.split('?')[0])[1] or '.bin'
        fn = os.path.join(out_dir, f'{prefix}_{i}{ext}' if len(urls) > 1 else f'{prefix}{ext}')
        for attempt in range(5):
            try:
                dl = urllib.request.Request(u, headers={'User-Agent': 'replicate-client/0.1'})
                with urllib.request.urlopen(dl, timeout=900) as resp, open(fn, 'wb') as f:
                    while True:
                        chunk = resp.read(1 << 20)
                        if not chunk:
                            break
                        f.write(chunk)
                break
            except Exception as e:
                print('download error', attempt, e, flush=True)
                time.sleep(10)
        files.append(fn)
        print('saved', fn, os.path.getsize(fn), flush=True)
    json.dump({'id': pid, 'urls': urls, 'files': files, 'metrics': pred.get('metrics')},
              open(os.path.join(out_dir, prefix + '.json'), 'w'), indent=1)
    return pred, files


def create(version, out_dir, prefix, inp, max_wait):
    if os.path.exists(FLAG):
        print('CREDIT_EXHAUSTED flag present; refusing to create a prediction', flush=True)
        sys.exit(42)
    os.makedirs(out_dir, exist_ok=True)
    pid_file = os.path.join(out_dir, prefix + '.pred_id')
    if os.path.exists(pid_file):
        print('prediction already created for this prefix:', open(pid_file).read().strip(), '-> use resume', flush=True)
        sys.exit(3)
    inp2 = {k: rep.to_input_value(v) for k, v in inp.items()}
    try:
        pred = rep._req('POST', API + '/predictions', {'version': version, 'input': inp2})
    except Exception as e:
        if is_billing(str(e)):
            billing_stop(e)
        raise
    pid = pred['id']
    open(pid_file, 'w').write(pid)
    print(time.strftime('%T'), 'prediction', pid, pred['status'], flush=True)
    return poll(pid, out_dir, prefix, max_wait)


if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'create':
        version, out_dir, prefix, inp = sys.argv[2], sys.argv[3], sys.argv[4], json.loads(sys.argv[5])
        mw = float(sys.argv[6]) if len(sys.argv) > 6 else 3600
        create(version, out_dir, prefix, inp, mw)
    elif mode == 'resume':
        pid, out_dir, prefix = sys.argv[2], sys.argv[3], sys.argv[4]
        mw = float(sys.argv[5]) if len(sys.argv) > 5 else 3600
        poll(pid, out_dir, prefix, mw)
