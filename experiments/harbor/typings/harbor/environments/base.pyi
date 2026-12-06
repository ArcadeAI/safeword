from pathlib import Path

class ExecResult:
    stdout: str | None
    stderr: str | None
    return_code: int

class BaseEnvironment:
    async def upload_file(self, source_path: Path | str, target_path: str) -> None: ...
    async def download_file(
        self, source_path: str, target_path: Path | str
    ) -> None: ...
    async def exec(
        self,
        command: str,
        cwd: str | None = ...,
        env: dict[str, str] | None = ...,
        timeout_sec: int | None = ...,
        user: str | int | None = ...,
    ) -> ExecResult: ...
