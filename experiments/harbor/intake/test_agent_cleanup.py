import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock

from intake.agent import IntakeAgent


class IntakeCleanupTest(unittest.IsolatedAsyncioTestCase):
    async def test_setup_error_removes_login_and_preserves_failure(self) -> None:
        agent = Mock(
            spec=IntakeAgent,
            host="claude",
            expected="fixture",
            checked=AsyncMock(side_effect=[None, RuntimeError("setup failed"), None]),
            record=AsyncMock(side_effect=RuntimeError("evidence unavailable")),
        )
        env = AsyncMock()
        with self.assertRaisesRegex(RuntimeError, "setup failed") as caught:
            await IntakeAgent.setup(agent, env)
        self.assertIn(
            "rm -f /root/intake-codex/auth.json", agent.checked.await_args.args
        )
        self.assertIn("evidence unavailable", caught.exception.__notes__[0])

    async def run_trial(
        self, author_result: SimpleNamespace | Exception, failing_command: str
    ) -> None:
        with TemporaryDirectory() as directory:
            relay = Path(directory)
            agent = Mock(
                spec=IntakeAgent,
                relay=relay,
                host="claude",
                env={},
                author_command=Mock(return_value="author"),
                logger=Mock(),
            )
            commands = []

            async def checked(env: object, command: str) -> None:
                commands.append(command)
                if failing_command in command:
                    raise RuntimeError("collection failed")

            agent.checked = checked
            env = AsyncMock()
            env.exec.side_effect = [author_result, SimpleNamespace(return_code=0)]
            try:
                await IntakeAgent.run(agent, "fixture", env, Mock())
            finally:
                self.commands = commands
                self.logger = agent.logger

    async def test_git_diagnostic_failure_still_collects_required_artifacts(
        self,
    ) -> None:
        await self.run_trial(SimpleNamespace(return_code=0), "git diff HEAD")
        self.assertTrue(
            any("workflow-artifacts.tar.gz" in cmd for cmd in self.commands)
        )
        self.logger.warning.assert_called()

    async def test_archive_failure_preserves_primary_error(self) -> None:
        with self.assertRaisesRegex(RuntimeError, "original author error") as caught:
            await self.run_trial(
                RuntimeError("original author error"), "workflow-artifacts.tar.gz"
            )
        self.assertTrue(
            any("collection failed" in note for note in caught.exception.__notes__)
        )

    async def test_required_archive_failure_is_visible_after_success(self) -> None:
        with self.assertRaisesRegex(RuntimeError, "collection failed"):
            await self.run_trial(
                SimpleNamespace(return_code=0), "workflow-artifacts.tar.gz"
            )
