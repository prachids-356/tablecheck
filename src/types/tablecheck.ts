export type VisitorIntent = 'chat' | 'cowork' | 'game' | 'open';

export type InviteStatus = 'pending' | 'accepted' | 'declined';

export type FlagVerdict = 'green_flag' | 'yellow_flag' | 'red_flag';

export type AudienceMode = 'trusted_circle' | 'anonymous_peer_room';

export type ExitSignalMode = 'fake_urgent_call' | 'cafe_wingman_rescue';

export type BackendMode = 'demo' | 'supabase';

export interface Cafe {
  id: string;
  name: string;
  neighborhood: string;
  qrCodeSlug: string;
  latitude: number;
  longitude: number;
  geofenceRadiusM: number;
  distanceM: number;
  activeVisitorsCount: number;
}

export interface CafeVisitor {
  checkinId: string;
  cafeId: string;
  userId: string;
  displayName: string;
  avatarEmoji: string;
  verifiedBadge: boolean;
  trustScore: number;
  intent: VisitorIntent;
  vibeNote: string;
  /** Private until mutual invite is accepted */
  privateTableLabel: string;
  checkedInAt: string;
  expiresAt: string;
  isCurrentUser?: boolean;
}

export interface TableInvite {
  id: string;
  cafeId: string;
  fromCheckinId: string;
  fromName: string;
  toCheckinId: string;
  toName: string;
  activityType: Exclude<VisitorIntent, 'open'>;
  message: string;
  status: InviteStatus;
  revealedTableLabel?: string;
  createdAt: string;
}

export interface RedactionBox {
  id: string;
  category: 'phone' | 'handle' | 'name' | 'face' | 'email';
  label: string;
  matchedText?: string;
  /** Normalized 0..100 percentages for cross-platform overlay */
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  enabled: boolean;
}

export interface RedactionSummary {
  facesBlurred: number;
  phonesRedacted: number;
  handlesRedacted: number;
  namesRedacted: number;
}

export interface GutCheckVote {
  id: string;
  gutCheckId: string;
  voterAlias: string;
  verdict: FlagVerdict;
  annotation: string;
  createdAt: string;
}

export interface GutCheckRoom {
  id: string;
  title: string;
  cafeName?: string;
  audienceMode: AudienceMode;
  /** Data URI or local URI or scenario key */
  imageUri?: string;
  /** Sanitized OCR lines after on-device redaction */
  redactedTranscript: string[];
  redactionBoxes: RedactionBox[];
  piiSummary: RedactionSummary;
  contextNote: string;
  votes: GutCheckVote[];
  createdAt: string;
  expiresAt: string;
}

export interface ExitSignal {
  id: string;
  cafeId: string;
  cafeName: string;
  requesterName: string;
  requesterTableHint: string;
  signalMode: ExitSignalMode;
  triggerSource: 'widget_tap' | 'volume_pattern';
  callerLabel: string;
  status: 'active' | 'acknowledged' | 'resolved';
  responderName?: string;
  createdAt: string;
  expiresAt: string;
}
