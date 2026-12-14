/**
 * Cheques API: an in-memory MOCK with the shape the real endpoints will have. When the backend
 * feature exists, replace each function body with `api.get(...)` / `api.post(...)` from
 * `@/lib/http`; the query hooks and every screen stay unchanged.
 */
import { ErrorCode } from '@flyers/shared';
import { ApiError } from '@/lib/http';
import type {
  AuditEvent,
  Channel,
  Cheque,
  ReasonCategory,
  ReviewerDay,
  SessionSummary,
  SettlementBatch,
} from '../types/cheque.types';
import { approversNeeded, REASONS } from '../types/cheque.rules';
import {
  ARCHIVED_MINE,
  ARCHIVED_TODAY,
  BATCHES,
  buildAudit,
  buildFixtures,
  DEMO_TODAY,
  demoHash,
  demoNow,
} from './cheques.fixtures';

const db = {
  cheques: buildFixtures(),
  audit: [] as AuditEvent[],
};
db.audit = buildAudit(db.cheques);

const latency = (ms = 260) => new Promise((resolve) => setTimeout(resolve, ms));
const clone = <T>(value: T): T => structuredClone(value);

export type QueueFilter = 'all' | 'mine' | 'second' | 'fraud' | 'above_limit';

export interface ReviewQueueParams {
  filter: QueueFilter;
  search?: string;
  category?: ReasonCategory | 'all';
  reviewerId?: string;
}

const isOpen = (cheque: Cheque) =>
  cheque.status === 'in_review' || cheque.status === 'awaiting_second';

function matchesFilter(cheque: Cheque, filter: QueueFilter, reviewerId?: string) {
  switch (filter) {
    case 'mine':
      // Items this reviewer can act on: not already approved by them.
      return !cheque.approvals.some((approval) => approval.reviewerId === reviewerId);
    case 'second':
      return cheque.status === 'awaiting_second';
    case 'fraud':
      return cheque.flags.some((flag) => REASONS[flag.code].category === 'tamper');
    case 'above_limit':
      return approversNeeded(cheque) === 2;
    default:
      return true;
  }
}

function appendAudit(cheque: Cheque, type: AuditEvent['type'], actor: string, summary: string) {
  const prev = db.audit.at(-1);
  const prevHash = prev?.hash ?? demoHash('genesis');
  const at = demoNow().toISOString();
  db.audit.push({
    seq: (prev?.seq ?? 18_239) + 1,
    at,
    chequeId: cheque.id,
    chequeNumber: cheque.chequeNumber,
    type,
    actor,
    summary,
    hash: demoHash(`${prevHash}${at}${type}${cheque.id}`),
    prevHash,
  });
}

export const chequesApi = {
  async summary(): Promise<SessionSummary> {
    await latency();
    const open = db.cheques.filter(isOpen);
    const reasonCounts = new Map<ReasonCategory, number>();
    for (const cheque of open)
      for (const category of new Set(cheque.flags.map((flag) => REASONS[flag.code].category)))
        reasonCounts.set(category, (reasonCounts.get(category) ?? 0) + 1);

    const flaggedByStage = {
      ingest: 0,
      physical: 0,
      tamper: 0,
      extraction: 0,
      validation: 0,
      routing: 0,
    };
    for (const cheque of db.cheques)
      for (const flag of cheque.flags) flaggedByStage[REASONS[flag.code].raisedBy] += 1;

    const stp = db.cheques.filter((cheque) => cheque.route === 'stp').length;
    const returned = db.cheques.filter((cheque) => cheque.status === 'returned').length;
    return {
      processed: ARCHIVED_TODAY.processed + db.cheques.length,
      stp: ARCHIVED_TODAY.stp + stp,
      inReview: open.length,
      needsMe: open.filter((cheque) => cheque.approvals.length === 0).length,
      awaitingSecond: open.filter((cheque) => cheque.status === 'awaiting_second').length,
      returned: ARCHIVED_TODAY.returned + returned,
      settledValueFils: BATCHES.filter((batch) => batch.status === 'settled').reduce(
        (sum, batch) => sum + batch.valueFils,
        0,
      ),
      inFlight: { ingest: 2, physical: 1, tamper: 1, extraction: 4, validation: 0, routing: 0 },
      flaggedByStage: {
        ingest: 0,
        physical: flaggedByStage.physical + 23,
        tamper: flaggedByStage.tamper + 9,
        extraction: flaggedByStage.extraction + 6,
        validation: flaggedByStage.validation + 51,
        routing: flaggedByStage.routing + 31,
      },
      reviewReasons: [...reasonCounts.entries()]
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count),
      session: {
        date: DEMO_TODAY,
        depositCutoff: `${DEMO_TODAY}T10:00:00+04:00`,
        presentmentClose: `${DEMO_TODAY}T17:00:00+04:00`,
        now: demoNow().toISOString(),
      },
    };
  },

  /** One reviewer's tally for today: earlier decisions plus any made in this session. */
  async myDay(reviewerId: string): Promise<ReviewerDay> {
    await latency(200);
    const mine = db.cheques
      .flatMap((cheque) => cheque.approvals)
      .filter((approval) => approval.reviewerId === reviewerId);
    return {
      approved: ARCHIVED_MINE.approved + mine.filter((a) => a.decision === 'approve').length,
      returned: ARCHIVED_MINE.returned + mine.filter((a) => a.decision === 'return').length,
      avgHandleSeconds: ARCHIVED_MINE.avgHandleSeconds,
      firstDecisionAt: ARCHIVED_MINE.firstDecisionAt,
    };
  },

  async reviewQueue(
    params: ReviewQueueParams,
  ): Promise<{ items: Cheque[]; counts: Record<QueueFilter, number> }> {
    await latency();
    const open = db.cheques.filter(isOpen);
    const counts = Object.fromEntries(
      (['all', 'mine', 'second', 'fraud', 'above_limit'] as QueueFilter[]).map((filter) => [
        filter,
        open.filter((cheque) => matchesFilter(cheque, filter, params.reviewerId)).length,
      ]),
    ) as Record<QueueFilter, number>;

    const search = params.search?.trim().toLowerCase();
    const items = open
      .filter((cheque) => matchesFilter(cheque, params.filter, params.reviewerId))
      .filter(
        (cheque) =>
          !params.category ||
          params.category === 'all' ||
          cheque.flags.some((flag) => REASONS[flag.code].category === params.category),
      )
      .filter(
        (cheque) =>
          !search ||
          cheque.chequeNumber.includes(search) ||
          (cheque.extraction.payee.value ?? '').toLowerCase().includes(search),
      )
      // Oldest SLA first: the item about to breach is always on top.
      .sort((a, b) => (a.slaDueAt ?? '').localeCompare(b.slaDueAt ?? ''));
    return { items: clone(items), counts };
  },

  async get(id: string): Promise<Cheque> {
    await latency(180);
    const cheque = db.cheques.find((item) => item.id === id);
    if (!cheque)
      throw new ApiError({
        status: 404,
        code: ErrorCode.NOT_FOUND,
        message: 'This cheque does not exist.',
      });
    return clone(cheque);
  },

  /** Ids of open review items in queue order, for previous / next in the inspector. */
  async queueOrder(): Promise<string[]> {
    await latency(80);
    return db.cheques
      .filter(isOpen)
      .sort((a, b) => (a.slaDueAt ?? '').localeCompare(b.slaDueAt ?? ''))
      .map((cheque) => cheque.id);
  },

  async decide(input: {
    id: string;
    decision: 'approve' | 'return';
    comment?: string;
    reviewer: string;
    reviewerId: string;
  }): Promise<Cheque> {
    await latency(520);
    const cheque = db.cheques.find((item) => item.id === input.id);
    if (!cheque)
      throw new ApiError({
        status: 404,
        code: ErrorCode.NOT_FOUND,
        message: 'This cheque does not exist.',
      });
    if (!isOpen(cheque))
      throw new ApiError({
        status: 409,
        code: ErrorCode.CONFLICT,
        message: 'This cheque has already been decided.',
      });
    if (input.reviewerId === 'system')
      throw new ApiError({
        status: 403,
        code: ErrorCode.FORBIDDEN,
        message: 'The system cannot approve cheques.',
      });
    if (cheque.approvals.some((approval) => approval.reviewerId === input.reviewerId))
      throw new ApiError({
        status: 409,
        code: ErrorCode.CONFLICT,
        message:
          'You already signed this cheque. A different approver must sign the second approval.',
      });

    cheque.approvals.push({
      reviewer: input.reviewer,
      reviewerId: input.reviewerId,
      at: demoNow().toISOString(),
      decision: input.decision,
      comment: input.comment || undefined,
    });

    if (input.decision === 'return') {
      cheque.status = 'returned';
      appendAudit(cheque, 'RETURNED', input.reviewer, input.comment || 'Returned with reason');
    } else {
      appendAudit(cheque, 'APPROVED', input.reviewer, input.comment || 'Approved');
      const approvals = cheque.approvals.filter(
        (approval) => approval.decision === 'approve',
      ).length;
      if (approvals >= approversNeeded(cheque)) {
        cheque.status = 'released';
        appendAudit(
          cheque,
          'SETTLEMENT_QUEUED',
          'system',
          `Released after ${approvals} approval(s)`,
        );
      } else {
        cheque.status = 'awaiting_second';
      }
    }
    return clone(cheque);
  },

  /**
   * Runs a synthetic sample through the (mocked) pipeline. The real endpoint uploads both images;
   * here extraction reads the sample's ground truth, exactly like the prototype's mock provider.
   */
  async capture(input: { sampleId: string; channel: Channel }): Promise<Cheque> {
    await latency(200);
    const template = db.cheques.find((item) => item.id === input.sampleId);
    if (!template)
      throw new ApiError({
        status: 404,
        code: ErrorCode.NOT_FOUND,
        message: 'That sample is not available.',
      });
    const sequence = db.cheques.length + 100;
    const cheque: Cheque = {
      ...clone(template),
      id: `chq-${sequence}`,
      chequeNumber: String(200000 + sequence * 31).padStart(6, '0'),
      channel: input.channel,
      direction: input.channel === 'iccs_inward' ? 'inward' : template.direction,
      capturedAt: demoNow().toISOString(),
      approvals: [],
      status: template.route === 'stp' ? 'released' : 'in_review',
      slaDueAt:
        template.route === 'review'
          ? new Date(demoNow().getTime() + 4 * 60 * 60_000).toISOString()
          : undefined,
      imageHashes: { front: demoHash(`${sequence}-front`), back: demoHash(`${sequence}-back`) },
    };
    db.cheques.push(cheque);
    appendAudit(cheque, 'INGESTED', 'system', `Captured via ${input.channel}`);
    appendAudit(
      cheque,
      cheque.route === 'stp' ? 'ROUTED_STP' : 'ROUTED_HITL',
      'system',
      cheque.flags.map((flag) => flag.code).join(', ') || 'Zero flags',
    );
    return clone(cheque);
  },

  async samples(): Promise<Pick<Cheque, 'id' | 'sample' | 'route'>[]> {
    await latency(80);
    return db.cheques
      .filter((cheque) => /^\d\d /.test(cheque.sample))
      .map(({ id, sample, route }) => ({ id, sample, route }));
  },

  async released(): Promise<Cheque[]> {
    await latency();
    return clone(
      db.cheques
        .filter((cheque) => cheque.status === 'released' || cheque.status === 'settled')
        .sort((a, b) => b.capturedAt.localeCompare(a.capturedAt)),
    );
  },

  async batches(): Promise<SettlementBatch[]> {
    await latency();
    return clone(BATCHES);
  },

  async audit(params: { chequeId?: string; search?: string }): Promise<AuditEvent[]> {
    await latency();
    const search = params.search?.trim().toLowerCase();
    return clone(
      db.audit
        .filter((event) => !params.chequeId || event.chequeId === params.chequeId)
        .filter(
          (event) =>
            !search ||
            event.chequeNumber.includes(search) ||
            event.type.toLowerCase().includes(search) ||
            event.actor.toLowerCase().includes(search),
        )
        .reverse(),
    );
  },

  async verifyChain(): Promise<{ ok: boolean; events: number; head: string; checkedAt: string }> {
    await latency(900);
    let ok = true;
    for (let index = 1; index < db.audit.length; index++)
      if (db.audit[index]?.prevHash !== db.audit[index - 1]?.hash) ok = false;
    return {
      ok,
      events: db.audit.at(-1)?.seq ?? 0,
      head: db.audit.at(-1)?.hash ?? '',
      checkedAt: demoNow().toISOString(),
    };
  },
};
