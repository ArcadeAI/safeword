"""Review five prevalidated Safeword hooks through the disposable Codex TUI."""

import errno
import fcntl
import os
import pty
import re
import select
import signal
import struct
import sys
import termios
import time
from pathlib import Path


def review(binary, root):
    project = root / "project"
    if (
        not root.name.startswith("internal-workflows-")
        or Path.cwd().resolve() != project
        or Path(os.environ["CODEX_HOME"]).resolve() != root / "profile"
    ):
        raise ValueError(
            "Native hook review requires the owned workflow project and profile"
        )

    pid, terminal = pty.fork()
    if pid == 0:
        os.environ["TERM"] = "xterm-256color"
        os.execv(
            binary,
            [
                binary,
                "--no-daemon",
                "--no-alt-screen",
                "--enable",
                "hooks",
                "--enable",
                "plugins",
            ],
        )
    fcntl.ioctl(terminal, termios.TIOCSWINSZ, struct.pack("HHHH", 50, 180, 0, 0))
    deadline = time.monotonic() + 60
    frame = b""
    stage = "startup"
    try:
        while time.monotonic() < deadline:
            if not select.select([terminal], [], [], 1)[0]:
                continue
            try:
                chunk = os.read(terminal, 65536)
            except OSError as error:
                if error.errno != errno.EIO:
                    raise
                chunk = b""
            if not chunk:
                if stage == "quitting":
                    return
                break
            if b"\x1b[6n" in chunk:
                os.write(terminal, b"\x1b[1;1R")
            frame = (frame + chunk).rsplit(b"\x1b[J", 1)[-1][-65536:]
            text = re.sub(rb"\x1b\[[0-?]*[ -/]*[@-~]", b"", frame).decode(
                errors="replace"
            )
            owned_folder = (
                "Folder access" in text
                and re.search(re.escape(str(project)) + r"(?:\s|$)", text)
                and "› 1. Trust and continue" in text
            )
            review_menu = (
                "5 hooks are new or changed" in text and "› 1. Review hooks" in text
            )
            # Codex 0.167 draws the dialog before it drains buffered input.
            # Read any pending redraw before sending a key to the visible prompt.
            if stage != "submitted" and select.select([terminal], [], [], 0.15)[0]:
                continue
            if stage == "startup" and owned_folder:
                stage = "folder-confirmed"
                os.write(terminal, b"\r")
            elif stage in {"startup", "folder-confirmed"} and review_menu:
                stage = "menu-open"
                os.write(terminal, b"\r")
            elif (
                stage == "menu-open"
                and "5 hooks need review" in text
                and "t trust all" in text
            ):
                os.write(terminal, b"t")
                stage = "submitted"
            elif (
                stage == "submitted"
                and "enter details" in text
                and "esc close" in text
                and "t trust all" not in text
                and "need review" not in text
            ):
                stage = "closing"
                os.write(terminal, b"\x1b")
            elif stage == "closing" and "›" in text and "esc close" not in text:
                stage = "quit-typed"
                os.write(terminal, b"/quit")
            elif stage == "quit-typed" and "/quit" in text:
                stage = "quitting"
                os.write(terminal, b"\r")
            else:
                continue
            frame = b""
    finally:
        try:
            os.kill(pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
        os.close(terminal)
        os.waitpid(pid, 0)
    raise RuntimeError(f"Codex did not finish native hook review (last stage: {stage})")


if __name__ == "__main__":
    review(sys.argv[1], Path(sys.argv[2]).resolve(strict=True))
