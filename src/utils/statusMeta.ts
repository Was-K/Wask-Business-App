import type {
  OperationalStatus,
  OrderStatus,
  ProductApprovalStatus,
  ProductStatus,
  VerificationStatus,
} from '../types/api';

export type BadgeTone = 'emerald' | 'amber' | 'red' | 'blue' | 'violet' | 'slate';

export function getApprovalBadgeMeta(status?: ProductApprovalStatus | string): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case 'APPROVED':
      return { label: 'Aprobado', tone: 'emerald' };
    case 'VERIFIED':
      return { label: 'Verificado', tone: 'emerald' };
    case 'REJECTED':
      return { label: 'Rechazado', tone: 'red' };
    default:
      return { label: 'En revisión', tone: 'amber' };
  }
}

export function getProductStatusMeta(
  status?: ProductStatus | string,
  approvalStatus?: ProductApprovalStatus | string,
): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case 'ACTIVE':
      return { label: 'Publicado', tone: 'emerald' };
    case 'INACTIVE':
      return { label: 'Pausado', tone: 'amber' };
    case 'ARCHIVED':
      return { label: 'Archivado', tone: 'slate' };
    case 'DRAFT':
      if (approvalStatus === 'APPROVED') {
        return { label: 'Pausado', tone: 'amber' };
      }
      return { label: 'Por publicar', tone: 'slate' };
    default:
      return { label: 'Por publicar', tone: 'slate' };
  }
}

export function getOrderStatusMeta(status?: OrderStatus | string): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case 'PENDING':
      return { label: 'Pendiente', tone: 'amber' };
    case 'APPROVED':
      return { label: 'Aprobado', tone: 'blue' };
    case 'PROCESSING':
      return { label: 'En preparación', tone: 'blue' };
    case 'SHIPPED':
      return { label: 'En camino', tone: 'violet' };
    case 'DELIVERED':
      return { label: 'Entregado', tone: 'emerald' };
    case 'CANCELLED':
      return { label: 'Cancelado', tone: 'red' };
    default:
      return { label: status ?? 'Pendiente', tone: 'slate' };
  }
}

export function getVerificationMeta(status?: VerificationStatus): {
  label: string;
  tone: BadgeTone;
} {
  return getApprovalBadgeMeta(status);
}

export function getOperationalMeta(status?: OperationalStatus): {
  label: string;
  tone: BadgeTone;
} | null {
  switch (status) {
    case 'ACTIVE':
      return { label: 'Activo', tone: 'emerald' };
    case 'PAUSED':
      return { label: 'Pausado', tone: 'amber' };
    case 'SUSPENDED':
      return { label: 'Suspendido', tone: 'red' };
    default:
      return null;
  }
}
