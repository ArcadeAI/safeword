import type { ReviewDispositionContext } from './planning-accepted-boundary.js';
import type { PlanningRoleContext } from './planning-role-context.js';
export type ReviewAgent = 'claude' | 'codex' | 'opencode';
export type ReviewAuthor = ReviewAgent | 'cursor' | 'unknown';
export type SupportedReviewAuthor = Exclude<ReviewAuthor, 'unknown'>;
export type ReviewKind =
  | 'quality-review'
  | 'scenario-gate'
  | 'plan-implementation'
  | 'plan-execution'
  | 'delivery-compatibility'
  | 'executable-red'
  | 'retrospective-eligibility'
  | 'retrospective-proof';
export type ReviewPolicy = 'prefer' | 'off';
/** Author evidence qualifies evaluation; only the fresh reviewer judges the correction. */
export interface PlanningCorrectionRecordV1 {
  readonly version: 1;
  readonly review_id: string;
  readonly finding_fingerprint: string;
  readonly decision: string;
  readonly before: string;
  readonly after: string;
}

export interface PlanningCorrectionFinding {
  readonly review_id: string;
  readonly finding_fingerprint: string;
  readonly finding_message: string;
  readonly origin_agent: SupportedReviewAuthor;
  readonly corrections: readonly (PlanningCorrectionRecordV1 & { readonly path: string })[];
}

/** A judgment is authoritative only inside a current authenticated exact-plan receipt. */
export interface PlanningFindingResolution {
  readonly review_id: string;
  readonly finding_fingerprint: string;
  readonly judgment: 'addressed' | 'unresolved';
  readonly reason: string;
}
export type RedEvidenceClass =
  'pure-contract' | 'simulated-host' | 'local-live-host' | 'external-live-host';

export interface RedExecutionRequest {
  readonly scenario: string;
  readonly ledger: string;
  readonly argv: readonly [string, ...string[]];
  readonly cwd: string;
  readonly evidenceClass: RedEvidenceClass;
  readonly expectedFailure: string;
  readonly timeoutMs: number;
}

export interface RedExecutionAttestation {
  readonly schema_version: 1;
  readonly argv: readonly string[];
  readonly cwd: string;
  readonly evidence_class: RedEvidenceClass;
  readonly expected_failure: { readonly literal: string; readonly matched: boolean };
  readonly timeout_ms: number;
  readonly source_fingerprint: string;
  readonly environment: {
    readonly sha256: string;
    readonly variable_count: number;
    readonly platform: string;
    readonly arch: string;
    readonly node: string;
    readonly bun?: string;
  };
  readonly started_at: string;
  readonly finished_at: string;
  readonly duration_ms: number;
  readonly termination: {
    readonly exit_code: number | null;
    readonly signal: NodeJS.Signals | null;
    readonly timed_out: boolean;
  };
  readonly stdout: RedExecutionStream;
  readonly stderr: RedExecutionStream;
}

export interface RedExecutionStream {
  readonly excerpt: string;
  readonly bytes: number;
  readonly sha256: string;
  readonly truncated: boolean;
}
export type ReviewFailure =
  | 'not_installed'
  | 'untrusted_install'
  | 'unsupported'
  | 'probe_timed_out'
  | 'launch_failed'
  | 'not_authenticated'
  | 'process_failed'
  | 'timed_out'
  | 'invalid_output'
  | 'REVIEWER_PROVENANCE_MISSING'
  | 'REVIEWER_PROVENANCE_CONTRADICTORY';

interface ReviewFinding {
  readonly severity: 'info' | 'warning' | 'error';
  readonly message: string;
}

export interface ReviewEvidenceRecordV1 {
  readonly source_identity: string;
  readonly checked_version: string;
  readonly source_version: string;
  readonly target_version: string;
  readonly supported_claim: string;
  readonly license_identifier: string;
  readonly attribution_notice: string;
  readonly redistribution_limit: string;
  readonly security_limit: string;
  readonly privacy_limit: string;
  readonly reuse_limit: string;
}

export interface ReviewEvidenceRecordsV1 {
  readonly schema_version: 1;
  readonly records: readonly ReviewEvidenceRecordV1[];
}

export interface ExecutionPlanSlice {
  readonly name: string;
  readonly purpose: string;
  readonly boundary: string;
  readonly prerequisites: readonly string[];
  readonly proof: string;
  readonly completion_signal: string;
  readonly relies_on_unmerged_successor: boolean;
}

export interface ExecutionPlanObligationOwner {
  readonly obligation: string;
  readonly slices: readonly string[];
}

export interface ExecutionPlanDecisionStatus {
  readonly decision: string;
  readonly status: 'unchanged';
}

export interface ExecutionPlanProofSpecification {
  readonly proof_id: string;
  readonly method: 'command' | 'review_receipt';
  readonly scope: 'unit' | 'integration' | 'E2E' | 'eval';
  readonly boundary_exercised: string;
  readonly qualifies_as: 'real_boundary' | 'partial_or_structural';
  readonly currency: 'current_required' | 'compatible_earlier_allowed';
  readonly invocation:
    | { readonly type: 'command'; readonly cwd: string; readonly argv: readonly string[] }
    | {
        readonly type: 'review_receipt';
        readonly kind: string;
        readonly targets: readonly string[];
      };
}

export interface ExecutionPlanChecklistDefinitionItem {
  readonly id: string;
  readonly category: string;
  readonly obligation: string;
  readonly owner: 'contributor' | 'human';
  readonly required_proof: string;
  readonly reviewed_disposition: 'not_applicable' | 'pending_human' | null;
  readonly reviewed_detail: string | null;
}

export interface ExecutionPlanDeliveryDefinition {
  readonly schema_version: 1;
  readonly design_approval_gate: boolean;
  readonly proof_specifications: readonly ExecutionPlanProofSpecification[];
  readonly checklist_items: readonly ExecutionPlanChecklistDefinitionItem[];
}

export interface ExecutionPlanRecord {
  readonly slicing_decision: 'one_pull_request' | 'multiple_pull_requests';
  readonly rationale: string;
  readonly slices: readonly ExecutionPlanSlice[];
  readonly obligation_owners: readonly ExecutionPlanObligationOwner[];
  readonly decision_statuses: readonly ExecutionPlanDecisionStatus[];
  readonly accepted_scenarios_covered: true;
  readonly accepted_approach_preserved: true;
  readonly normalized_plan_digest: string;
  readonly delivery_definition: ExecutionPlanDeliveryDefinition;
}

export interface ReviewerOutput {
  readonly schema_version: 1;
  readonly dispatch_id: string;
  readonly reviewer_agent: SupportedReviewAuthor;
  readonly verdict: 'approve' | 'request_changes';
  readonly summary: string;
  readonly findings: readonly ReviewFinding[];
  readonly finding_resolutions?: readonly PlanningFindingResolution[];
  readonly evidence_records?: ReviewEvidenceRecordsV1;
  readonly planning_destination?: 'plan-execution' | 'plan-implementation';
  readonly execution_plan_record?: ExecutionPlanRecord | null;
}

export interface UnverifiedReviewerOutput {
  readonly schema_version: 1;
  readonly dispatch_id?: unknown;
  readonly reviewer_agent?: unknown;
  readonly verdict: 'approve' | 'request_changes';
  readonly summary: string;
  readonly findings: readonly ReviewFinding[];
  readonly finding_resolutions?: unknown;
  readonly evidence_records?: unknown;
  readonly planning_destination?: unknown;
  readonly execution_plan_record?: unknown;
}

export interface PlanContractIdentity {
  readonly sha256: string;
  readonly obligations: readonly string[];
}

export interface PlanContractPair {
  readonly author: PlanContractIdentity;
  readonly reviewer: PlanContractIdentity;
}

export interface GitDiffRepresentation {
  readonly kind: 'git-diff';
  readonly base_ref: string;
  readonly base_commit: string;
  readonly base_path: string;
  readonly base_blob: string;
  readonly base_sha256: string;
  readonly base_mode: '100644' | '100755';
  readonly source_sha256: string;
  readonly source_bytes: number;
  readonly source_mode: '100644' | '100755';
}

export interface ReviewPacketFile {
  readonly path: string;
  readonly content: string;
  /** Present only for a coordinator-validated logical lockfile patch. */
  readonly representation?: GitDiffRepresentation;
}

export interface ReviewPacket {
  readonly pending_corrections?: readonly PlanningCorrectionFinding[];
  readonly schema_version: 1;
  readonly dispatch_id: string;
  readonly kind: ReviewKind;
  readonly logical_files: readonly ReviewPacketFile[];
  /** Bounded evidence available to the reviewer, but not part of the work product. */
  readonly context_files?: readonly ReviewPacketFile[];
  /** Exact author/reviewer planning obligations carried through semantic review. */
  readonly planning_phase?: 'product-plan' | 'plan-implementation' | 'plan-execution';
  readonly planning_context?: PlanningRoleContext;
  readonly review_disposition_context?: ReviewDispositionContext;
  readonly upstream_plan_contract?: PlanContractPair;
  readonly plan_contract?: PlanContractPair;
  /** Trusted normalized definition the plan-execution reviewer must retain exactly. */
  readonly execution_plan_delivery_definition?: ExecutionPlanDeliveryDefinition;
  /** Trusted digest of the whole Execution Plan with ordinary progress normalized out. */
  readonly execution_plan_normalized_digest?: string;
  /** Trusted process evidence, present only for executable RED review. */
  readonly execution_attestation?: RedExecutionAttestation;
}

const REVIEW_KINDS = new Set<ReviewKind>([
  'quality-review',
  'scenario-gate',
  'plan-implementation',
  'plan-execution',
  'delivery-compatibility',
  'executable-red',
  'retrospective-eligibility',
  'retrospective-proof',
]);

export function isReviewKind(value: unknown): value is ReviewKind {
  return typeof value === 'string' && REVIEW_KINDS.has(value as ReviewKind);
}
