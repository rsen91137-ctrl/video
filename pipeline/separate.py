"""Separate vocals / accompaniment with htdemucs_ft, loading weights with weights_only=True."""
import sys, os, torch, numpy as np, soundfile as sf
import demucs.htdemucs, demucs.states
from demucs.apply import apply_model, BagOfModels
import fractions

model_dir, in_wav, out_dir = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out_dir, exist_ok=True)

_safe = [demucs.htdemucs.HTDemucs, fractions.Fraction,
         (np._core.multiarray.scalar, "numpy.core.multiarray.scalar"), np.dtype]
_safe += [getattr(np.dtypes, n) for n in dir(np.dtypes) if isinstance(getattr(np.dtypes, n), type)]
torch.serialization.add_safe_globals(_safe)

def load(path):
    pkg = torch.load(path, map_location="cpu", weights_only=True)
    klass, args, kwargs, state = pkg["klass"], pkg["args"], pkg["kwargs"], pkg["state"]
    model = klass(*args, **kwargs)
    model.load_state_dict(state)
    return model

sigs = ["f7e0c4bc-ba3fe64a", "d12395a8-e57c48e6", "92cfc3b6-ef3bcb9c", "04573f0d-f3cf25b2"]
models = [load(os.path.join(model_dir, s + ".th")) for s in sigs]
weights = [[1., 0., 0., 0.], [0., 1., 0., 0.], [0., 0., 1., 0.], [0., 0., 0., 1.]]
bag = BagOfModels(models, weights)
bag.eval()
print("sources:", bag.sources, "sr:", bag.samplerate)

wav, sr = sf.read(in_wav, dtype="float32", always_2d=True)
assert sr == bag.samplerate, sr
x = torch.from_numpy(wav.T.copy())
ref = x.mean(0)
x = (x - ref.mean()) / ref.std()
torch.set_num_threads(4)
with torch.no_grad():
    out = apply_model(bag, x[None], shifts=1, split=True, overlap=0.25, progress=True, num_workers=0)[0]
out = out * ref.std() + ref.mean()
for i, name in enumerate(bag.sources):
    sf.write(os.path.join(out_dir, f"{name}.wav"), out[i].numpy().T, sr, subtype="FLOAT")
vocals = out[bag.sources.index("vocals")]
inst = out.sum(0) - vocals
sf.write(os.path.join(out_dir, "instrumental.wav"), inst.numpy().T, sr, subtype="FLOAT")
print("done")
