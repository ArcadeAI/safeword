from logging import Logger
from pathlib import Path, PurePosixPath
from typing import Any

from harbor.environments.base import BaseEnvironment
from harbor.models.agent.context import AgentContext

class BaseAgent:
    logs_dir: Path
    environment_logs_dir: PurePosixPath
    logger: Logger
    def __init__(
        self,
        logs_dir: Path,
        model_name: str | None = ...,
        logger: Logger | None = ...,
        mcp_servers: list[Any] | None = ...,
        skills_dir: str | None = ...,
        **kwargs: Any,
    ) -> None: ...
    @staticmethod
    def name() -> str: ...
    def version(self) -> str | None: ...
    async def setup(self, environment: BaseEnvironment) -> None: ...
    async def run(
        self, instruction: str, environment: BaseEnvironment, context: AgentContext
    ) -> None: ...
    def populate_context_post_run(self, context: AgentContext) -> None: ...
