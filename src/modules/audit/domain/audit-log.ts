export type AuditAction =
  | "LOGIN"
  | "LOGOUT"
  | "STUDENT_CREATE"
  | "STUDENT_UPDATE"
  | "STUDENT_DELETE"
  | "PAYMENT_UPDATE"
  | "SPP_RECORD"
  | "REG_STATUS"
  | "REG_ENROLL"
  | "REG_DELETE"
  | "USER_CREATE"
  | "USER_UPDATE"
  | "USER_DELETE"
  | "PASSWORD_CHANGE"
  | "EMAIL_RECIPIENT_CREATE"
  | "EMAIL_RECIPIENT_UPDATE"
  | "EMAIL_RECIPIENT_DELETE"
  | "EMAIL_TEST";

export interface AuditLogRecord {
  readonly id: string;
  readonly actorUsername: string;
  readonly actorDisplayName: string;
  readonly actorRole: string;
  readonly action: AuditAction;
  readonly entityType: string;
  readonly entityId: string | null;
  readonly summary: string;
  readonly createdAt: string;
}

export interface CreateAuditLogData {
  readonly actorUsername: string;
  readonly actorDisplayName: string;
  readonly actorRole: string;
  readonly action: AuditAction;
  readonly entityType: string;
  readonly entityId?: string | null;
  readonly summary: string;
}

export interface AuditLogRepository {
  listRecent(limit?: number): Promise<AuditLogRecord[]>;
  append(data: CreateAuditLogData): Promise<AuditLogRecord>;
}
