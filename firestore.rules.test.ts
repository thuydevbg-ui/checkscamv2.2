/**
 * Phase 0: Security Test Suite Specification for CheckSố Firestore Rules
 * Validates the "Dirty Dozen" adversarial payloads against firestore.rules invariants.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_PAYLOADS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Report',
    collectionPath: 'reports/rep_spoof',
    operation: 'create',
    payload: {
      phone: '0912345678',
      phoneDocId: '0912345678',
      category: 'police',
      content: 'Fake police call requesting OTP verification.',
      amount: 0,
      area: 'Hà Nội',
      level: 'danger',
      anonymous: false,
      authorId: 'victim_uid_other',
      authorLabel: 'Impersonator',
      visibility: 'public',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().authorId == request.auth.uid',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Comment',
    collectionPath: 'phones/0912345678/comments/cmt_shadow',
    operation: 'create',
    payload: {
      authorId: 'attacker_uid',
      authorName: 'Attacker',
      location: 'TP.HCM',
      category: 'bank',
      lostMoney: true,
      content: 'Attempting shadow field injection on comment.',
      likesCount: 0,
      flagCount: 0,
      verified: true,
      isAdminOverride: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'd.keys().hasOnly([...]) && incoming().verified == false',
  },
  {
    id: 3,
    name: 'PII Leak on UnlistRequest',
    collectionPath: 'unlistRequests/ticket_user_a',
    operation: 'get',
    payload: { requesterUid: 'user_b' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().ownerId == request.auth.uid || isAdmin()',
  },
  {
    id: 4,
    name: 'Email Spoofing Admin Bypass',
    collectionPath: 'unlistRequests/ticket_user_a',
    operation: 'update',
    payload: {
      authToken: { email: 'dinhvanthuyanlac@gmail.com', email_verified: false },
      status: 'approved',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerified() mandates request.auth.token.email_verified == true',
  },
  {
    id: 5,
    name: 'Resource Poisoning via Oversized / Invalid ID',
    collectionPath: 'phones/0912$#@_INVALID_ID',
    operation: 'create',
    payload: { phone: '0912345678' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: "isValidId(phoneId) matches '^[a-zA-Z0-9_\\\\-]+$'",
  },
  {
    id: 6,
    name: 'Unbounded Content Payload (>300 chars)',
    collectionPath: 'phones/0912345678/comments/cmt_long',
    operation: 'create',
    payload: {
      content: 'A'.repeat(500),
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'd.content.size() >= 10 && d.content.size() <= 300',
  },
  {
    id: 7,
    name: 'Terminal State Bypass on Approved UnlistRequest',
    collectionPath: 'unlistRequests/ticket_approved',
    operation: 'update',
    payload: {
      status: 'pending',
      note: 'Trying to reopen an approved unlisting appeal.',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: "existing().status in ['pending', 'verifying']",
  },
  {
    id: 8,
    name: 'Client-Side Timestamp Forgery',
    collectionPath: 'reports/rep_old_ts',
    operation: 'create',
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'd.createdAt == request.time',
  },
  {
    id: 9,
    name: 'Orphaned Comment Write Without Parent Phone',
    collectionPath: 'phones/0999999999/comments/cmt_orphan',
    operation: 'create',
    payload: {
      content: 'Orphan comment for non-existent parent phone document.',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'exists(/databases/$(database)/documents/phones/$(phoneId))',
  },
  {
    id: 10,
    name: 'Immutable Field Mutation on Comment Update',
    collectionPath: 'phones/0912345678/comments/cmt_1',
    operation: 'update',
    payload: {
      authorId: 'different_uid',
      likesCount: 1,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().authorId == existing().authorId && affectedKeys().hasOnly(...)',
  },
  {
    id: 11,
    name: 'Oversized Evidence Array on UnlistRequest',
    collectionPath: 'unlistRequests/ticket_big_files',
    operation: 'create',
    payload: {
      evidenceNames: ['1.png', '2.png', '3.png', '4.png', '5.png'],
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'd.evidenceNames.size() >= 1 && d.evidenceNames.size() <= 3',
  },
  {
    id: 12,
    name: 'Privilege Escalation on Phone Status',
    collectionPath: 'phones/0912345678',
    operation: 'update',
    payload: {
      status: 'verified_safe',
      score: 0,
      reports: 0,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().status == existing().status && affectedKeys().hasOnly(...)',
  },
];
