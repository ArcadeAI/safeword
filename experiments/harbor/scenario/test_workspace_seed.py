"""A frozen intake receipt is evidence for Harbor, local reviews belong to the new author."""

import tempfile
import unittest
from pathlib import Path

from scenario.agent import workspace_seed_files


class WorkspaceSeedTest(unittest.TestCase):
    def test_import_preserves_the_frozen_record_outside_the_live_job_inventory(
        self,
    ) -> None:
        with tempfile.TemporaryDirectory() as directory:
            seed = Path(directory)
            receipt = Path(".safeword/state/reviews/prior.json")
            ticket = Path(".project/tickets/SHIFT1-shift/ticket.md")
            stamp = Path(".project/skill-invocations.log")
            for relative in (receipt, ticket, stamp):
                (seed / relative).parent.mkdir(parents=True, exist_ok=True)
                (seed / relative).write_bytes(b"frozen")

            self.assertEqual(set(workspace_seed_files(seed)), {ticket, stamp})
            self.assertEqual((seed / receipt).read_bytes(), b"frozen")
