import {
  ActivityIcon,
  ArrowLeftRightIcon,
  InboxIcon,
  ScanLineIcon,
  ShieldCheckIcon,
} from 'lucide-react';
import { type AppRoute, lazyPage } from '@/router/route.types';

export const chequesRoutes: AppRoute[] = [
  {
    path: '/clearing',
    access: 'private',
    title: 'Clearing',
    nav: { label: 'Clearing', icon: ActivityIcon, order: 11 },
    lazy: lazyPage(() => import('../pages/clearing-page'), 'ClearingPage'),
  },
  {
    path: '/review',
    access: 'private',
    title: 'Review queue',
    nav: { label: 'Review queue', icon: InboxIcon, order: 12 },
    lazy: lazyPage(() => import('../pages/review-queue-page'), 'ReviewQueuePage'),
  },
  {
    path: '/cheques/:id',
    access: 'private',
    title: 'Cheque',
    lazy: lazyPage(() => import('../pages/cheque-inspector-page'), 'ChequeInspectorPage'),
  },
  {
    path: '/capture',
    access: 'private',
    title: 'Capture',
    nav: { label: 'Capture', icon: ScanLineIcon, order: 13 },
    lazy: lazyPage(() => import('../pages/capture-page'), 'CapturePage'),
  },
  {
    path: '/settlement',
    access: 'private',
    title: 'Settlement',
    nav: { label: 'Settlement', icon: ArrowLeftRightIcon, order: 14 },
    lazy: lazyPage(() => import('../pages/settlement-page'), 'SettlementPage'),
  },
  {
    path: '/audit',
    access: 'private',
    title: 'Audit trail',
    nav: { label: 'Audit trail', icon: ShieldCheckIcon, order: 15 },
    lazy: lazyPage(() => import('../pages/audit-page'), 'AuditPage'),
  },
];
