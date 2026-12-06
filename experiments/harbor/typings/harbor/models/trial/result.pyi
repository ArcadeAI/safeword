from datetime import datetime

from harbor.models.agent.context import AgentContext

class TimingInfo:
    started_at: datetime | None
    finished_at: datetime | None

class ExceptionInfo: ...

class TrialResult:
    agent_result: AgentContext | None
    exception_info: ExceptionInfo | None
    agent_execution: TimingInfo | None
