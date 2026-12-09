import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudienceMode,
  BackendMode,
  Cafe,
  CafeVisitor,
  ExitSignal,
  ExitSignalMode,
  FlagVerdict,
  GutCheckRoom,
  GutCheckVote,
  RedactionBox,
  RedactionSummary,
  TableInvite,
  VisitorIntent,
} from '../types/tablecheck';
import { backendMode, supabase } from './supabaseClient';

const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;

const INITIAL_CAFES: Cafe[] = [
  {
    id: '11111111-1111-1111-1111-111111111101',
    name: 'Bean & Bracket Roastery',
    neighborhood: 'Knowledge Park III',
    qrCodeSlug: 'TC-KP3-BEAN',
    latitude: 28.4744,
    longitude: 77.4977,
    geofenceRadiusM: 100,
    distanceM: 24,
    activeVisitorsCount: 4,
  },
  {
    id: '11111111-1111-1111-1111-111111111102',
    name: 'Third Wave Student Hub',
    neighborhood: 'Knowledge Park II',
    qrCodeSlug: 'TC-KP2-WAVE',
    latitude: 28.4731,
    longitude: 77.4992,
    geofenceRadiusM: 100,
    distanceM: 78,
    activeVisitorsCount: 3,
  },
  {
    id: '11111111-1111-1111-1111-111111111103',
    name: 'velvet.grind Espresso Bar',
    neighborhood: 'Connaught Place',
    qrCodeSlug: 'TC-CP-VELVET',
    latitude: 28.6315,
    longitude: 77.2167,
    geofenceRadiusM: 100,
    distanceM: 18500,
    activeVisitorsCount: 2,
  },
];

const nowIso = (offsetMs = 0) => new Date(Date.now() + offsetMs).toISOString();

const INITIAL_VISITORS: CafeVisitor[] = [
  {
    checkinId: 'chk-ananya',
    cafeId: '11111111-1111-1111-1111-111111111101',
    userId: 'usr-ananya',
    displayName: 'Ananya S.',
    avatarEmoji: '🎧',
    verifiedBadge: true,
    trustScore: 98,
    intent: 'cowork',
    vibeNote: 'Debugging React Native + sipping cold brew. Down for a 10m coffee break!',
    privateTableLabel: 'Window Table W2',
    checkedInAt: nowIso(-28 * 60 * 1000),
    expiresAt: nowIso(FOUR_HOURS_MS - 28 * 60 * 1000),
  },
  {
    checkinId: 'chk-dev',
    cafeId: '11111111-1111-1111-1111-111111111101',
    userId: 'usr-dev',
    displayName: 'Dev K.',
    avatarEmoji: '♟️',
    verifiedBadge: true,
    trustScore: 95,
    intent: 'game',
    vibeNote: 'Looking for a quick 5-min table game or chess rematch between lectures.',
    privateTableLabel: 'Corner Booth B4',
    checkedInAt: nowIso(-14 * 60 * 1000),
    expiresAt: nowIso(FOUR_HOURS_MS - 14 * 60 * 1000),
  },
  {
    checkinId: 'chk-meera',
    cafeId: '11111111-1111-1111-1111-111111111101',
    userId: 'usr-meera',
    displayName: 'Meera R.',
    avatarEmoji: '📚',
    verifiedBadge: true,
    trustScore: 99,
    intent: 'chat',
    vibeNote: 'New to Knowledge Park—happy to chat startups, design, or good biryani spots.',
    privateTableLabel: 'Patio Table P1',
    checkedInAt: nowIso(-42 * 60 * 1000),
    expiresAt: nowIso(FOUR_HOURS_MS - 42 * 60 * 1000),
  },
  {
    checkinId: 'chk-sam',
    cafeId: '11111111-1111-1111-1111-111111111102',
    userId: 'usr-sam',
    displayName: 'Samir V.',
    avatarEmoji: '💻',
    verifiedBadge: false,
    trustScore: 88,
    intent: 'cowork',
    vibeNote: 'Quiet Pomodoro sprints (25/5). Ping if you want an accountability buddy.',
    privateTableLabel: 'Bar Seat 3',
    checkedInAt: nowIso(-19 * 60 * 1000),
    expiresAt: nowIso(FOUR_HOURS_MS - 19 * 60 * 1000),
  },
];

const INITIAL_GUT_CHECKS: GutCheckRoom[] = [
  {
    id: 'gc-seed-1',
    title: 'First Cafe Date — Pushing for live location',
    cafeName: 'Bean & Bracket Roastery',
    audienceMode: 'trusted_circle',
    redactedTranscript: [
      '[NAME REDACTED] (@[REDACTED])',
      'Hey! Still on for Bean & Bracket at 5pm?',
      'Call me if u get lost: [PHONE REDACTED]',
      'Also don’t tell anyone we met, just say ur my ex’s coworker lol',
      'Wait why aren’t u replying?? Send live location now.',
    ],
    redactionBoxes: [
      { id: 's-f', category: 'face', label: 'Face Blurred', xPct: 6, yPct: 7, widthPct: 16, heightPct: 22, enabled: true },
      { id: 's-n', category: 'name', label: 'Name Redacted', xPct: 25, yPct: 8, widthPct: 33, heightPct: 9, enabled: true },
      { id: 's-h', category: 'handle', label: 'Handle Redacted', xPct: 59, yPct: 8, widthPct: 28, heightPct: 9, enabled: true },
      { id: 's-p', category: 'phone', label: 'Phone Redacted', xPct: 47, yPct: 42, widthPct: 42, heightPct: 9, enabled: true },
    ],
    piiSummary: { facesBlurred: 1, phonesRedacted: 1, handlesRedacted: 1, namesRedacted: 1 },
    contextNote: 'Met on Hinge yesterday, sitting at a cafe now and he keeps checking my phone screen.',
    votes: [
      {
        id: 'v-1',
        gutCheckId: 'gc-seed-1',
        voterAlias: 'Priya (Trusted Friend)',
        verdict: 'red_flag',
        annotation: '"Don’t tell anyone we met" + demanding live location = hard nope. Trigger Cafe Exit now!',
        createdAt: nowIso(-8 * 60 * 1000),
      },
      {
        id: 'v-2',
        gutCheckId: 'gc-seed-1',
        voterAlias: 'Neha (Trusted Friend)',
        verdict: 'red_flag',
        annotation: 'Do NOT share live location. Use the urgent call exit and walk to the counter.',
        createdAt: nowIso(-5 * 60 * 1000),
      },
      {
        id: 'v-3',
        gutCheckId: 'gc-seed-1',
        voterAlias: 'Arjun (Trusted Friend)',
        verdict: 'yellow_flag',
        annotation: 'Pressuring for replies before meeting is sketchy. Keep it short or bail.',
        createdAt: nowIso(-2 * 60 * 1000),
      },
    ],
    createdAt: nowIso(-12 * 60 * 1000),
    expiresAt: nowIso(TWENTY_FOUR_HOURS_MS - 12 * 60 * 1000),
  },
];

const INITIAL_EXIT_SIGNALS: ExitSignal[] = [
  {
    id: 'sig-peer-1',
    cafeId: '11111111-1111-1111-1111-111111111101',
    cafeName: 'Bean & Bracket Roastery',
    requesterName: 'Meera R.',
    requesterTableHint: 'Near the patio glass door (blue tote bag)',
    signalMode: 'cafe_wingman_rescue',
    triggerSource: 'volume_pattern',
    callerLabel: 'Old Classmate Rescue',
    status: 'active',
    createdAt: nowIso(-3 * 60 * 1000),
    expiresAt: nowIso(ONE_HOUR_MS - 3 * 60 * 1000),
  },
];

interface TableCheckContextValue {
  backendMode: BackendMode;
  currentUserName: string;
  cafes: Cafe[];
  selectedCafeId: string;
  setSelectedCafeId: (id: string) => void;
  activeCheckin: CafeVisitor | null;
  visitorsInSelectedCafe: CafeVisitor[];
  invites: TableInvite[];
  gutChecks: GutCheckRoom[];
  exitSignals: ExitSignal[];
  activeIncomingCall: ExitSignal | null;
  dismissIncomingCall: () => void;
  checkInToCafe: (params: {
    cafeId: string;
    tableLabel: string;
    intent: VisitorIntent;
    vibeNote: string;
    viaQrSlug?: string;
  }) => Promise<{ ok: boolean; message: string }>;
  checkOut: () => void;
  sendTableInvite: (params: {
    toVisitor: CafeVisitor;
    activityType: Exclude<VisitorIntent, 'open'>;
    message: string;
  }) => void;
  respondToInvite: (inviteId: string, status: 'accepted' | 'declined') => void;
  publishGutCheck: (params: {
    title: string;
    audienceMode: AudienceMode;
    imageUri?: string;
    redactedTranscript: string[];
    redactionBoxes: RedactionBox[];
    piiSummary: RedactionSummary;
    contextNote: string;
  }) => GutCheckRoom;
  castGutCheckVote: (params: {
    gutCheckId: string;
    verdict: FlagVerdict;
    annotation: string;
    voterAlias?: string;
  }) => void;
  triggerExitSignal: (params: {
    mode: ExitSignalMode;
    triggerSource: 'widget_tap' | 'volume_pattern';
    callerLabel?: string;
  }) => ExitSignal;
  acknowledgeWingmanSignal: (signalId: string) => void;
  runPrivacyPurgeNow: () => { purgedCheckins: number; purgedGutChecks: number };
}

const TableCheckContext = createContext<TableCheckContextValue | null>(null);

export const TableCheckProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUserName] = useState('You (Verified)');
  const [cafes, setCafes] = useState<Cafe[]>(INITIAL_CAFES);
  const [selectedCafeId, setSelectedCafeId] = useState<string>(INITIAL_CAFES[0].id);
  const [visitors, setVisitors] = useState<CafeVisitor[]>(INITIAL_VISITORS);
  const [invites, setInvites] = useState<TableInvite[]>([
    {
      id: 'inv-incoming-1',
      cafeId: INITIAL_CAFES[0].id,
      fromCheckinId: 'chk-dev',
      fromName: 'Dev K.',
      toCheckinId: 'self-placeholder',
      toName: 'You',
      activityType: 'game',
      message: 'Up for a quick table Tic-Tac-Toe while our lattes brew?',
      status: 'pending',
      createdAt: nowIso(-4 * 60 * 1000),
    },
  ]);
  const [gutChecks, setGutChecks] = useState<GutCheckRoom[]>(INITIAL_GUT_CHECKS);
  const [exitSignals, setExitSignals] = useState<ExitSignal[]>(INITIAL_EXIT_SIGNALS);
  const [activeIncomingCall, setActiveIncomingCall] = useState<ExitSignal | null>(null);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  // Optional live Supabase sync when env vars are provided
  useEffect(() => {
    if (!supabase) return;

    let cancelled = false;
    (async () => {
      const { data: cafeRows } = await supabase.from('cafes').select('*').limit(10);
      if (!cancelled && cafeRows && cafeRows.length > 0) {
        setCafes(
          cafeRows.map((c: Record<string, unknown>, idx: number) => ({
            id: String(c.id),
            name: String(c.name),
            neighborhood: String(c.neighborhood),
            qrCodeSlug: String(c.qr_code_slug),
            latitude: 28.4744,
            longitude: 77.4977,
            geofenceRadiusM: Number(c.geofence_radius_m ?? 100),
            distanceM: 25 + idx * 45,
            activeVisitorsCount: 2,
          }))
        );
      }
    })();

    const channel = supabase
      .channel('tablecheck-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'gut_check_votes' }, (payload) => {
        const row = payload.new as Record<string, unknown>;
        setGutChecks((prev) =>
          prev.map((gc) =>
            gc.id === String(row.gut_check_id)
              ? {
                  ...gc,
                  votes: [
                    ...gc.votes,
                    {
                      id: String(row.id),
                      gutCheckId: String(row.gut_check_id),
                      voterAlias: String(row.voter_alias ?? 'Peer'),
                      verdict: row.verdict as FlagVerdict,
                      annotation: String(row.annotation ?? ''),
                      createdAt: String(row.created_at ?? nowIso()),
                    },
                  ],
                }
              : gc
          )
        );
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase?.removeChannel(channel);
    };
  }, []);

  const activeCheckin = useMemo(
    () => visitors.find((v) => v.isCurrentUser && new Date(v.expiresAt).getTime() > Date.now()) ?? null,
    [visitors]
  );

  const visitorsInSelectedCafe = useMemo(
    () =>
      visitors.filter(
        (v) => v.cafeId === selectedCafeId && new Date(v.expiresAt).getTime() > Date.now()
      ),
    [visitors, selectedCafeId]
  );

  const checkInToCafe: TableCheckContextValue['checkInToCafe'] = async ({
    cafeId,
    tableLabel,
    intent,
    vibeNote,
    viaQrSlug,
  }) => {
    let targetCafe = cafes.find((c) => c.id === cafeId);
    if (viaQrSlug) {
      const normalized = viaQrSlug.trim().toUpperCase();
      const matched = cafes.find((c) => c.qrCodeSlug.toUpperCase() === normalized);
      if (!matched) {
        return {
          ok: false,
          message: `QR "${normalized}" not recognized. Try TC-KP3-BEAN or TC-KP2-WAVE.`,
        };
      }
      targetCafe = matched;
      setSelectedCafeId(matched.id);
    }

    if (!targetCafe) {
      return { ok: false, message: 'Select a valid cafe first.' };
    }

    if (!viaQrSlug && targetCafe.distanceM > targetCafe.geofenceRadiusM) {
      return {
        ok: false,
        message: `You are ${targetCafe.distanceM}m away — outside ${targetCafe.name}'s ${targetCafe.geofenceRadiusM}m geofence. Scan the table QR code instead.`,
      };
    }

    const newCheckin: CafeVisitor = {
      checkinId: `chk-self-${Date.now()}`,
      cafeId: targetCafe.id,
      userId: 'usr-self',
      displayName: currentUserName,
      avatarEmoji: '☕',
      verifiedBadge: true,
      trustScore: 100,
      intent,
      vibeNote: vibeNote.trim() || 'Checked in via TableCheck — open to saying hi!',
      privateTableLabel: tableLabel.trim() || 'Table A3',
      checkedInAt: nowIso(),
      expiresAt: nowIso(FOUR_HOURS_MS),
      isCurrentUser: true,
    };

    setVisitors((prev) => [...prev.filter((v) => !v.isCurrentUser), newCheckin]);
    setInvites((prev) =>
      prev.map((inv) =>
        inv.toCheckinId === 'self-placeholder' ? { ...inv, toCheckinId: newCheckin.checkinId } : inv
      )
    );

    if (supabase) {
      await supabase.from('cafe_checkins').insert({
        cafe_id: targetCafe.id,
        table_label: newCheckin.privateTableLabel,
        intent,
        vibe_note: newCheckin.vibeNote,
      });
    }

    return {
      ok: true,
      message: `Checked into ${targetCafe.name} (${viaQrSlug ? 'Table QR' : `${targetCafe.distanceM}m geofence`}). Phone & exact table hidden until mutual accept. Auto-wipes in 4h.`,
    };
  };

  const checkOut = () => {
    setVisitors((prev) => prev.filter((v) => !v.isCurrentUser));
  };

  const sendTableInvite: TableCheckContextValue['sendTableInvite'] = ({
    toVisitor,
    activityType,
    message,
  }) => {
    const newInvite: TableInvite = {
      id: `inv-${Date.now()}`,
      cafeId: toVisitor.cafeId,
      fromCheckinId: activeCheckin?.checkinId ?? 'chk-self',
      fromName: currentUserName,
      toCheckinId: toVisitor.checkinId,
      toName: toVisitor.displayName,
      activityType,
      message: message.trim() || `Want to ${activityType === 'game' ? 'play a quick table game' : activityType}?`,
      status: 'pending',
      createdAt: nowIso(),
    };

    setInvites((prev) => [newInvite, ...prev]);

    // In demo mode, simulate mutual acceptance & exact table reveal
    if (backendMode === 'demo') {
      const t = setTimeout(() => {
        setInvites((prev) =>
          prev.map((inv) =>
            inv.id === newInvite.id
              ? {
                  ...inv,
                  status: 'accepted',
                  revealedTableLabel: toVisitor.privateTableLabel,
                }
              : inv
          )
        );
      }, 1800);
      timersRef.current.push(t);
    }
  };

  const respondToInvite: TableCheckContextValue['respondToInvite'] = (inviteId, status) => {
    setInvites((prev) =>
      prev.map((inv) => {
        if (inv.id !== inviteId) return inv;
        const sender = visitors.find((v) => v.checkinId === inv.fromCheckinId);
        return {
          ...inv,
          status,
          revealedTableLabel:
            status === 'accepted' ? sender?.privateTableLabel ?? 'Corner Booth B4' : undefined,
        };
      })
    );
  };

  const publishGutCheck: TableCheckContextValue['publishGutCheck'] = ({
    title,
    audienceMode,
    imageUri,
    redactedTranscript,
    redactionBoxes,
    piiSummary,
    contextNote,
  }) => {
    const cafeName = cafes.find((c) => c.id === selectedCafeId)?.name;
    const room: GutCheckRoom = {
      id: `gc-${Date.now()}`,
      title: title.trim() || 'Live Cafe Gut-Check',
      cafeName,
      audienceMode,
      imageUri,
      redactedTranscript,
      redactionBoxes,
      piiSummary,
      contextNote: contextNote.trim() || 'Should I stay or trigger a Cafe Exit?',
      votes: [],
      createdAt: nowIso(),
      expiresAt: nowIso(TWENTY_FOUR_HOURS_MS),
    };

    setGutChecks((prev) => [room, ...prev]);

    // Simulate real-time incoming votes from 3 trusted friends or anonymous peers
    if (backendMode === 'demo') {
      const simulatedVotes: Array<{ delay: number; alias: string; verdict: FlagVerdict; note: string }> =
        audienceMode === 'trusted_circle'
          ? [
              {
                delay: 1500,
                alias: 'Priya (Trusted Friend)',
                verdict: 'red_flag',
                note: 'Zero personal info leaked in the screenshot. Also that message feels pushy—trust your gut!',
              },
              {
                delay: 3200,
                alias: 'Arjun (Trusted Friend)',
                verdict: 'yellow_flag',
                note: 'Stay near the barista counter if you keep talking. Ping me if you want the urgent call!',
              },
              {
                delay: 4800,
                alias: 'Neha (Trusted Friend)',
                verdict: 'red_flag',
                note: 'Red flag on boundary testing. Hit Covert Exit if the vibe feels off.',
              },
            ]
          : [
              {
                delay: 1600,
                alias: 'Peer #418 (Verified)',
                verdict: 'red_flag',
                note: 'Classic pressure tactic. Don’t share extra details—keep your bag on your lap.',
              },
              {
                delay: 3400,
                alias: 'Peer #109 (Verified)',
                verdict: 'green_flag',
                note: 'Could just be awkward texting, but watch how they react when you set a small boundary.',
              },
            ];

      simulatedVotes.forEach((sv, idx) => {
        const t = setTimeout(() => {
          setGutChecks((prev) =>
            prev.map((gc) =>
              gc.id === room.id
                ? {
                    ...gc,
                    votes: [
                      ...gc.votes,
                      {
                        id: `sim-v-${room.id}-${idx}`,
                        gutCheckId: room.id,
                        voterAlias: sv.alias,
                        verdict: sv.verdict,
                        annotation: sv.note,
                        createdAt: nowIso(),
                      },
                    ],
                  }
                : gc
            )
          );
        }, sv.delay);
        timersRef.current.push(t);
      });
    }

    return room;
  };

  const castGutCheckVote: TableCheckContextValue['castGutCheckVote'] = ({
    gutCheckId,
    verdict,
    annotation,
    voterAlias,
  }) => {
    const newVote: GutCheckVote = {
      id: `v-${Date.now()}`,
      gutCheckId,
      voterAlias: voterAlias?.trim() || 'You (Peer Vote)',
      verdict,
      annotation: annotation.trim(),
      createdAt: nowIso(),
    };

    setGutChecks((prev) =>
      prev.map((gc) => (gc.id === gutCheckId ? { ...gc, votes: [...gc.votes, newVote] } : gc))
    );
  };

  const triggerExitSignal: TableCheckContextValue['triggerExitSignal'] = ({
    mode,
    triggerSource,
    callerLabel,
  }) => {
    const targetCafe = cafes.find((c) => c.id === (activeCheckin?.cafeId ?? selectedCafeId)) ?? cafes[0];
    const signal: ExitSignal = {
      id: `sig-${Date.now()}`,
      cafeId: targetCafe.id,
      cafeName: targetCafe.name,
      requesterName: currentUserName,
      requesterTableHint: activeCheckin?.privateTableLabel ?? 'Near main counter',
      signalMode: mode,
      triggerSource,
      callerLabel: callerLabel || (mode === 'fake_urgent_call' ? 'Mom (Urgent)' : 'Cafe Wingman Alert'),
      status: 'active',
      createdAt: nowIso(),
      expiresAt: nowIso(ONE_HOUR_MS),
    };

    setExitSignals((prev) => [signal, ...prev]);

    if (mode === 'fake_urgent_call') {
      setActiveIncomingCall(signal);
    } else if (backendMode === 'demo') {
      // Simulate nearby verified cafe visitor accepting the wingman rescue ping
      const t = setTimeout(() => {
        setExitSignals((prev) =>
          prev.map((s) =>
            s.id === signal.id
              ? {
                  ...s,
                  status: 'acknowledged',
                  responderName: 'Ananya S. (Verified, Table W2)',
                }
              : s
          )
        );
      }, 2200);
      timersRef.current.push(t);
    }

    return signal;
  };

  const acknowledgeWingmanSignal = (signalId: string) => {
    setExitSignals((prev) =>
      prev.map((s) =>
        s.id === signalId
          ? { ...s, status: 'acknowledged', responderName: 'You (Walking over now)' }
          : s
      )
    );
  };

  const runPrivacyPurgeNow = () => {
    const now = Date.now();
    let purgedCheckins = 0;
    let purgedGutChecks = 0;

    setVisitors((prev) => {
      const kept = prev.filter((v) => new Date(v.expiresAt).getTime() > now);
      purgedCheckins = prev.length - kept.length;
      return kept;
    });

    setGutChecks((prev) => {
      const kept = prev.filter((g) => new Date(g.expiresAt).getTime() > now);
      purgedGutChecks = prev.length - kept.length;
      return kept;
    });

    return { purgedCheckins, purgedGutChecks };
  };

  return (
    <TableCheckContext.Provider
      value={{
        backendMode,
        currentUserName,
        cafes,
        selectedCafeId,
        setSelectedCafeId,
        activeCheckin,
        visitorsInSelectedCafe,
        invites,
        gutChecks,
        exitSignals,
        activeIncomingCall,
        dismissIncomingCall: () => setActiveIncomingCall(null),
        checkInToCafe,
        checkOut,
        sendTableInvite,
        respondToInvite,
        publishGutCheck,
        castGutCheckVote,
        triggerExitSignal,
        acknowledgeWingmanSignal,
        runPrivacyPurgeNow,
      }}
    >
      {children}
    </TableCheckContext.Provider>
  );
};

export function useTableCheck() {
  const ctx = useContext(TableCheckContext);
  if (!ctx) {
    throw new Error('useTableCheck must be used inside TableCheckProvider');
  }
  return ctx;
}
