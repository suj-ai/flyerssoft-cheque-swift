import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { chequesApi, type ReviewQueueParams } from './cheques.api';

/** Query key factory: every cheques query key comes from here. */
export const chequesKeys = {
  all: ['cheques'] as const,
  summary: () => [...chequesKeys.all, 'summary'] as const,
  myDay: (reviewerId: string) => [...chequesKeys.all, 'my-day', reviewerId] as const,
  queues: () => [...chequesKeys.all, 'queue'] as const,
  queue: (params: ReviewQueueParams) => [...chequesKeys.queues(), params] as const,
  queueOrder: () => [...chequesKeys.all, 'queue-order'] as const,
  detail: (id: string) => [...chequesKeys.all, 'detail', id] as const,
  samples: () => [...chequesKeys.all, 'samples'] as const,
  released: () => [...chequesKeys.all, 'released'] as const,
  batches: () => [...chequesKeys.all, 'batches'] as const,
  audit: (params: { chequeId?: string; search?: string }) =>
    [...chequesKeys.all, 'audit', params] as const,
};

export function useSessionSummary() {
  return useQuery({ queryKey: chequesKeys.summary(), queryFn: chequesApi.summary });
}

/** The signed-in reviewer's decisions today. Waits until there is a reviewer to ask about. */
export function useMyDay(reviewerId: string | undefined) {
  return useQuery({
    queryKey: chequesKeys.myDay(reviewerId ?? ''),
    queryFn: () => chequesApi.myDay(reviewerId!),
    enabled: Boolean(reviewerId),
  });
}

export function useReviewQueue(params: ReviewQueueParams) {
  return useQuery({
    queryKey: chequesKeys.queue(params),
    queryFn: () => chequesApi.reviewQueue(params),
    // Filters swap rows in place: keep the previous rows on screen, no layout jump.
    placeholderData: keepPreviousData,
  });
}

export function useQueueOrder() {
  return useQuery({ queryKey: chequesKeys.queueOrder(), queryFn: chequesApi.queueOrder });
}

export function useCheque(id: string) {
  return useQuery({ queryKey: chequesKeys.detail(id), queryFn: () => chequesApi.get(id) });
}

export function useSamples() {
  return useQuery({ queryKey: chequesKeys.samples(), queryFn: chequesApi.samples });
}

export function useReleased() {
  return useQuery({ queryKey: chequesKeys.released(), queryFn: chequesApi.released });
}

export function useBatches() {
  return useQuery({ queryKey: chequesKeys.batches(), queryFn: chequesApi.batches });
}

export function useAudit(params: { chequeId?: string; search?: string }) {
  return useQuery({
    queryKey: chequesKeys.audit(params),
    queryFn: () => chequesApi.audit(params),
    placeholderData: keepPreviousData,
  });
}

export function useDecide() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: chequesApi.decide,
    onSuccess: (cheque) => {
      queryClient.setQueryData(chequesKeys.detail(cheque.id), cheque);
      return queryClient.invalidateQueries({ queryKey: chequesKeys.all });
    },
  });
}

export function useCapture() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: chequesApi.capture,
    onSuccess: (cheque) => {
      queryClient.setQueryData(chequesKeys.detail(cheque.id), cheque);
      return queryClient.invalidateQueries({ queryKey: chequesKeys.all });
    },
  });
}

export function useVerifyChain() {
  return useMutation({ mutationFn: chequesApi.verifyChain, meta: { errorMode: 'global' } });
}
