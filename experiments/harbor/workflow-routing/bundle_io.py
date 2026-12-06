"""Read and hash assets in the frozen routing plugin bundles."""

import hashlib
import json
import tarfile


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def encoded(data: object) -> bytes:
    return (json.dumps(data, indent=2) + "\n").encode()


def read_asset(source: tarfile.TarFile, name: str) -> bytes:
    stream = source.extractfile(name)
    if stream is None:
        raise ValueError(f"Expected a file in the plugin bundle: {name}")
    with stream:
        return stream.read()
