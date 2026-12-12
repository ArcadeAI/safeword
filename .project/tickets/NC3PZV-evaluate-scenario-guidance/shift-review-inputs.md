# What the twelve shift reviewer receipts establish

The paired packets differ by one previous specialist finding. The saved reviews identify the model and packet hash. They omit the complete rendered reviewer prompt, its digest and the reviewer build identity. The archived README names the intended revision `2799927d3`. The receipts cannot verify that revision for each call.

| Draft C condition | Repeat 1 input tokens | Repeat 2 input tokens | Difference |
| --- | ---: | ---: | ---: |
| Fresh | 26,813 | 30,335 | 3,522 |
| Prior finding | 30,422 | 26,900 | 3,522 |

Both pairs have identical within-condition packet hashes, zero cached and cache-write tokens, and zero reported tool events. The incomplete-attempts file includes rate-limited launches of C-fresh-1 and C-prior-2. The token counts alone cannot identify the cause. Both prior-C verdicts credited the save repair and flagged the sorting omission. The stopping rule required both observations under identical reviewer conditions. The second condition is unverified, so the shift comparison cannot establish that the handoff met the stopping rule. The independent equipment trial subsequently observed that both prior-comment reviewers missed a separate file-selection defect. Production keeps fresh specialist review.

The following check reads the original [archive](../../../experiments/harbor/scenario/controls/shift-prior-finding-comparison.tar.gz) from the repository root. Across B and C the only target edits swap the December 1 and December 3 setup rows.

```python
import json
import tarfile

with tarfile.open("experiments/harbor/scenario/controls/shift-prior-finding-comparison.tar.gz") as archive:
    def read(name):
        return json.load(archive.extractfile(name))

    b, c = (read(f"{case}-fresh.json") for case in "BC")
    before, after = (doc["targets"][0]["content"].splitlines() for doc in (b, c))
    assert len(before) == len(after)
    changes = [(x, y) for x, y in zip(before, after) if x != y]
    assert len(changes) == 2
    for (old, new), (a, z) in zip(changes, [("03", "01"), ("01", "03")]):
        assert "E17 has a shift from" in old and old.count(f"2026-12-{a}") == 2
        assert new == old.replace(f"2026-12-{a}", f"2026-12-{z}")
    b["targets"][0]["content"] = c["targets"][0]["content"]
    assert b == c

    for arm in ("fresh", "prior"):
        first, second = (read(f"C-{arm}-{n}-result.json") for n in (1, 2))
        assert first["input_sha256"] == second["input_sha256"]
        assert first["model"] == second["model"] == "gpt-6.2-sol"
        print(arm, first["usage"], second["usage"])
```
