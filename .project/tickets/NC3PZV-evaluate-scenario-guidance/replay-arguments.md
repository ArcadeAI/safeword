# Command arguments in the frozen draft replays

The saved bundle contains 18 lane configurations. All 18 record the command under `model_argv`, the key read by the bundled `rerun.py`. Eight name Claude and ten name Codex. Each of the 49 distinct template hashes named in those configurations matches its archived file. This checks the inputs without calling either model. [Frozen bundle](../../../experiments/harbor/scenario/controls/draft-forward-replays.tar.gz)

The archived `probe.py` uses a different layout for a newly captured run. It writes the command to `args`. Passing that new configuration directly to the archived `rerun.py` raises `KeyError`. To replay a new probe with this historical runner, work in a copy of the probe output and copy its `args` array to `model_argv` in that copy’s `config.json`. The 18 shipped configurations already have the expected field.

Run this from the repository root to reproduce the check.

```sh
python3 - <<'PY'
import hashlib
import json
import tarfile
from collections import Counter
from pathlib import Path

bundle = Path("experiments/harbor/scenario/controls/draft-forward-replays.tar.gz")
assert hashlib.sha256(bundle.read_bytes()).hexdigest() == (
    "42f0b71a0b16f8bb77226d613ab5d9e8c94c4d50799c29b58b0e5527e7a48a8b"
)
hosts = Counter()
hashes = set()
with tarfile.open(bundle) as archive:
    for member in archive:
        if member.isfile() and member.name.endswith("/config.json"):
            config = json.load(archive.extractfile(member))
            argv = config["model_argv"]
            assert argv and all(isinstance(arg, str) for arg in argv)
            hosts[Path(argv[0]).name] += 1
            hashes.update(config["hashes"].values())
    for digest in hashes:
        template = archive.extractfile("templates/" + digest).read()
        assert hashlib.sha256(template).hexdigest() == digest
assert hosts == {"claude": 8, "codex": 10} and len(hashes) == 49
print("18 recorded commands and 49 templates verified")
PY
```
