from typing import Literal

from harbor.agents.base import BaseAgent
from harbor.environments.base import BaseEnvironment, ExecResult

class ClaudeCodeOptions:
    permission_mode: (
        Literal[
            "default", "acceptEdits", "plan", "auto", "dontAsk", "bypassPermissions"
        ]
        | None
    )
    allowed_tools: str | None
    max_budget_usd: str | None

class ClaudeCode(BaseAgent):
    options: ClaudeCodeOptions
    async def install(self, environment: BaseEnvironment) -> None: ...
    async def _installed_claude_satisfies_version(
        self, environment: BaseEnvironment
    ) -> bool: ...
    async def exec_as_agent(
        self,
        environment: BaseEnvironment,
        command: str,
        env: dict[str, str] | None = ...,
        cwd: str | None = ...,
        timeout_sec: int | None = ...,
    ) -> ExecResult: ...
    async def exec_as_root(
        self,
        environment: BaseEnvironment,
        command: str,
        env: dict[str, str] | None = ...,
        cwd: str | None = ...,
        timeout_sec: int | None = ...,
    ) -> ExecResult: ...
