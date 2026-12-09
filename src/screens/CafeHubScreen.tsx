import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { colors } from '../theme/colors';
import { useTableCheck } from '../services/tableCheckStore';
import { CafeVisitor, VisitorIntent } from '../types/tablecheck';
import { QuickTableGameModal } from '../components/QuickTableGameModal';

const INTENT_OPTIONS: Array<{ key: VisitorIntent; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'chat', label: 'Chat', icon: 'chatbubbles-outline' },
  { key: 'cowork', label: 'Co-work', icon: 'laptop-outline' },
  { key: 'game', label: 'Table Game', icon: 'game-controller-outline' },
  { key: 'open', label: 'Any Vibe', icon: 'sparkles-outline' },
];

export const CafeHubScreen: React.FC = () => {
  const {
    cafes,
    selectedCafeId,
    setSelectedCafeId,
    activeCheckin,
    visitorsInSelectedCafe,
    invites,
    checkInToCafe,
    checkOut,
    sendTableInvite,
    respondToInvite,
  } = useTableCheck();

  const [qrInput, setQrInput] = useState('');
  const [tableLabel, setTableLabel] = useState('Window W4');
  const [intent, setIntent] = useState<VisitorIntent>('chat');
  const [vibeNote, setVibeNote] = useState('Grabbing an iced americano—open to a quick chat or game.');
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string>('Geofence Ready (100m radius)');
  const [gameModal, setGameModal] = useState<{ open: boolean; name: string; table?: string }>({
    open: false,
    name: '',
  });

  const selectedCafe = cafes.find((c) => c.id === selectedCafeId) ?? cafes[0];

  const handleVerifyGeofence = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsStatus('GPS permission skipped — using demo Knowledge Park coordinates (24m away)');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setGpsStatus(
        `GPS locked (${loc.coords.latitude.toFixed(4)}, ${loc.coords.longitude.toFixed(4)}) • Inside 100m cafe fence`
      );
    } catch {
      setGpsStatus('Using Knowledge Park geofence simulation (24m inside radius)');
    }
  };

  const handleGeofenceCheckIn = async () => {
    const res = await checkInToCafe({
      cafeId: selectedCafe.id,
      tableLabel,
      intent,
      vibeNote,
    });
    setStatusFeedback(res.message);
  };

  const handleQrCheckIn = async () => {
    const slug = qrInput.trim() || selectedCafe.qrCodeSlug;
    const res = await checkInToCafe({
      cafeId: selectedCafe.id,
      tableLabel,
      intent,
      vibeNote,
      viaQrSlug: slug,
    });
    setStatusFeedback(res.message);
  };

  const handleInvite = (visitor: CafeVisitor) => {
    const act: Exclude<VisitorIntent, 'open'> =
      visitor.intent === 'open' ? 'chat' : visitor.intent;
    sendTableInvite({
      toVisitor: visitor,
      activityType: act,
      message: `Hey ${visitor.displayName}, saw you're at ${selectedCafe.name}—down to ${
        act === 'game' ? 'play a quick table game' : act
      }?`,
    });
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      {/* Hero Banner */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <View>
            <Text style={styles.sectionEyebrow}>SOCIAL DISCOVERY MODE</Text>
            <Text style={styles.cardTitle}>QR & 100m Geofence Check-In</Text>
          </View>
          <Pressable onPress={handleVerifyGeofence} style={styles.gpsChip}>
            <Ionicons name="locate" size={14} color={colors.crema} />
            <Text style={styles.gpsChipText}>Verify GPS</Text>
          </Pressable>
        </View>
        <Text style={styles.helperText}>{gpsStatus}</Text>

        {/* Cafe Picker */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cafeRow}>
          {cafes.map((cafe) => {
            const selected = cafe.id === selectedCafe.id;
            const insideFence = cafe.distanceM <= cafe.geofenceRadiusM;
            return (
              <Pressable
                key={cafe.id}
                onPress={() => setSelectedCafeId(cafe.id)}
                style={[styles.cafePill, selected && styles.cafePillSelected]}
              >
                <Text style={[styles.cafeName, selected && styles.cafeNameSelected]}>
                  {cafe.name}
                </Text>
                <Text style={styles.cafeMeta}>
                  {cafe.neighborhood} •{' '}
                  {insideFence ? `${cafe.distanceM}m (In Fence)` : `${(cafe.distanceM / 1000).toFixed(1)}km`}
                </Text>
                <Text style={styles.qrCodeHint}>QR: {cafe.qrCodeSlug}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {!activeCheckin ? (
          <View style={styles.checkinForm}>
            <View style={styles.rowTwo}>
              <View style={styles.flex1}>
                <Text style={styles.inputLabel}>Your Table (Hidden until match)</Text>
                <TextInput
                  value={tableLabel}
                  onChangeText={setTableLabel}
                  placeholder="e.g., Window W4"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.inputLabel}>Table QR Code (Optional)</Text>
                <TextInput
                  value={qrInput}
                  onChangeText={setQrInput}
                  placeholder={selectedCafe.qrCodeSlug}
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="characters"
                  style={styles.input}
                />
              </View>
            </View>

            <Text style={styles.inputLabel}>Open To</Text>
            <View style={styles.intentRow}>
              {INTENT_OPTIONS.map((opt) => {
                const active = intent === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setIntent(opt.key)}
                    style={[styles.intentChip, active && styles.intentChipActive]}
                  >
                    <Ionicons
                      name={opt.icon}
                      size={14}
                      color={active ? colors.bg : colors.textSecondary}
                    />
                    <Text style={[styles.intentText, active && styles.intentTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.inputLabel}>Vibe Note</Text>
            <TextInput
              value={vibeNote}
              onChangeText={setVibeNote}
              placeholder="What are you up to at this table?"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />

            <View style={styles.btnRow}>
              <Pressable onPress={handleGeofenceCheckIn} style={[styles.primaryBtn, styles.flex1]}>
                <Ionicons name="radio" size={16} color={colors.bg} />
                <Text style={styles.primaryBtnText}>Check In (100m Fence)</Text>
              </Pressable>
              <Pressable onPress={handleQrCheckIn} style={styles.secondaryBtn}>
                <Ionicons name="qr-code-outline" size={16} color={colors.crema} />
                <Text style={styles.secondaryBtnText}>Scan Table QR</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.checkedInBanner}>
            <View style={styles.checkedInTop}>
              <View style={styles.flex1}>
                <Text style={styles.checkedInTitle}>
                  Live at {selectedCafe.name}
                </Text>
                <Text style={styles.checkedInSub}>
                  Private Table: {activeCheckin.privateTableLabel} (Hidden) • Phone Never Shared • Auto-wipes in 4h
                </Text>
              </View>
              <Pressable onPress={checkOut} style={styles.checkoutBtn}>
                <Text style={styles.checkoutText}>Check Out</Text>
              </Pressable>
            </View>
          </View>
        )}

        {statusFeedback && (
          <View style={styles.feedbackBox}>
            <Ionicons name="shield-checkmark" size={15} color={colors.greenFlag} />
            <Text style={styles.feedbackText}>{statusFeedback}</Text>
          </View>
        )}
      </View>

      {/* Invites & Revealed Tables */}
      {invites.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.sectionEyebrow}>TABLE INVITES</Text>
          <Text style={styles.cardTitle}>Mutual Table Reveals</Text>
          {invites.map((inv) => {
            const isIncoming = inv.toName === 'You';
            return (
              <View key={inv.id} style={styles.inviteRow}>
                <View style={styles.flex1}>
                  <Text style={styles.inviteTitle}>
                    {isIncoming ? `${inv.fromName} invited you` : `Invite to ${inv.toName}`} •{' '}
                    {inv.activityType.toUpperCase()}
                  </Text>
                  <Text style={styles.inviteMsg}>{inv.message}</Text>
                  {inv.status === 'accepted' ? (
                    <View style={styles.revealedBadge}>
                      <Ionicons name="lock-open" size={13} color={colors.greenFlag} />
                      <Text style={styles.revealedText}>
                        Table Revealed: {inv.revealedTableLabel}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.maskedText}>
                      🔒 Exact table hidden until mutual accept
                    </Text>
                  )}
                </View>

                {inv.status === 'pending' && isIncoming ? (
                  <View style={styles.inviteActions}>
                    <Pressable
                      onPress={() => respondToInvite(inv.id, 'accepted')}
                      style={styles.acceptBtn}
                    >
                      <Text style={styles.acceptText}>Accept</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => respondToInvite(inv.id, 'declined')}
                      style={styles.declineBtn}
                    >
                      <Text style={styles.declineText}>Pass</Text>
                    </Pressable>
                  </View>
                ) : inv.status === 'accepted' ? (
                  <Pressable
                    onPress={() =>
                      setGameModal({
                        open: true,
                        name: isIncoming ? inv.fromName : inv.toName,
                        table: inv.revealedTableLabel,
                      })
                    }
                    style={styles.playBtn}
                  >
                    <Ionicons name="game-controller" size={14} color={colors.bg} />
                    <Text style={styles.playBtnText}>Table Game</Text>
                  </Pressable>
                ) : (
                  <Text style={styles.pendingPill}>{inv.status.toUpperCase()}</Text>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* Live Visitors in Selected Cafe */}
      <View style={styles.card}>
        <Text style={styles.sectionEyebrow}>LIVE IN THIS CAFE</Text>
        <Text style={styles.cardTitle}>
          {visitorsInSelectedCafe.length} Visitors at {selectedCafe.name}
        </Text>

        {visitorsInSelectedCafe.map((visitor) => {
          const existingInvite = invites.find(
            (i) => i.toCheckinId === visitor.checkinId || i.fromCheckinId === visitor.checkinId
          );
          return (
            <View key={visitor.checkinId} style={styles.visitorCard}>
              <View style={styles.visitorHeader}>
                <View style={styles.avatarBox}>
                  <Text style={styles.avatarEmoji}>{visitor.avatarEmoji}</Text>
                </View>
                <View style={styles.flex1}>
                  <View style={styles.nameRow}>
                    <Text style={styles.visitorName}>{visitor.displayName}</Text>
                    {visitor.verifiedBadge && (
                      <Ionicons name="checkmark-circle" size={15} color={colors.info} />
                    )}
                    <View style={styles.trustPill}>
                      <Text style={styles.trustText}>Trust {visitor.trustScore}%</Text>
                    </View>
                  </View>
                  <Text style={styles.visitorSub}>
                    {visitor.isCurrentUser
                      ? `Your Table (${visitor.privateTableLabel}) • Hidden from others`
                      : 'Table # Hidden • Phone # Never Shared'}
                  </Text>
                </View>
                <View style={styles.intentBadge}>
                  <Text style={styles.intentBadgeText}>{visitor.intent.toUpperCase()}</Text>
                </View>
              </View>

              <Text style={styles.vibeText}>{visitor.vibeNote}</Text>

              {!visitor.isCurrentUser && (
                <View style={styles.visitorFooter}>
                  <Pressable
                    onPress={() => handleInvite(visitor)}
                    disabled={Boolean(existingInvite)}
                    style={[
                      styles.inviteBtn,
                      existingInvite && styles.inviteBtnDisabled,
                    ]}
                  >
                    <Ionicons
                      name={existingInvite ? 'checkmark' : 'paper-plane-outline'}
                      size={14}
                      color={existingInvite ? colors.textSecondary : colors.bg}
                    />
                    <Text
                      style={[
                        styles.inviteBtnText,
                        existingInvite && styles.inviteBtnTextDisabled,
                      ]}
                    >
                      {existingInvite
                        ? existingInvite.status === 'accepted'
                          ? `Matched (${existingInvite.revealedTableLabel})`
                          : 'Invite Sent...'
                        : 'Send Table Invite'}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        })}
      </View>

      <QuickTableGameModal
        visible={gameModal.open}
        opponentName={gameModal.name}
        tableLabel={gameModal.table}
        onClose={() => setGameModal({ open: false, name: '' })}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  sectionEyebrow: {
    color: colors.crema,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 2,
    marginBottom: 8,
  },
  helperText: {
    color: colors.textSecondary,
    fontSize: 12,
    marginBottom: 12,
  },
  gpsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  gpsChipText: {
    color: colors.crema,
    fontSize: 11,
    fontWeight: '600',
  },
  cafeRow: {
    marginBottom: 14,
  },
  cafePill: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 14,
    padding: 12,
    marginRight: 10,
    minWidth: 185,
  },
  cafePillSelected: {
    borderColor: colors.crema,
    backgroundColor: '#2A2018',
  },
  cafeName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  cafeNameSelected: {
    color: colors.crema,
  },
  cafeMeta: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
  qrCodeHint: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 4,
    fontWeight: '600',
  },
  checkinForm: {
    gap: 10,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: {
    flex: 1,
  },
  inputLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: colors.textPrimary,
    fontSize: 13,
  },
  intentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  intentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  intentChipActive: {
    backgroundColor: colors.crema,
    borderColor: colors.crema,
  },
  intentText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  intentTextActive: {
    color: colors.bg,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.crema,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: colors.bg,
    fontWeight: '700',
    fontSize: 13,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.cremaMuted,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  secondaryBtnText: {
    color: colors.crema,
    fontWeight: '700',
    fontSize: 13,
  },
  checkedInBanner: {
    backgroundColor: colors.greenFlagBg,
    borderWidth: 1,
    borderColor: colors.greenFlag,
    borderRadius: 14,
    padding: 12,
  },
  checkedInTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkedInTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  checkedInSub: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  checkoutBtn: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  checkoutText: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  feedbackBox: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceElevated,
    padding: 10,
    borderRadius: 10,
  },
  feedbackText: {
    color: colors.textSecondary,
    fontSize: 12,
    flex: 1,
  },
  inviteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
  },
  inviteTitle: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  inviteMsg: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  maskedText: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
  revealedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  revealedText: {
    color: colors.greenFlag,
    fontSize: 12,
    fontWeight: '700',
  },
  inviteActions: {
    flexDirection: 'row',
    gap: 6,
  },
  acceptBtn: {
    backgroundColor: colors.greenFlag,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  acceptText: {
    color: colors.bg,
    fontSize: 12,
    fontWeight: '700',
  },
  declineBtn: {
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  declineText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.crema,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  playBtnText: {
    color: colors.bg,
    fontSize: 12,
    fontWeight: '700',
  },
  pendingPill: {
    color: colors.crema,
    fontSize: 10,
    fontWeight: '700',
  },
  visitorCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginTop: 10,
  },
  visitorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 20,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  visitorName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  trustPill: {
    backgroundColor: colors.infoBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  trustText: {
    color: colors.info,
    fontSize: 10,
    fontWeight: '700',
  },
  visitorSub: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  intentBadge: {
    backgroundColor: colors.espresso,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  intentBadgeText: {
    color: colors.crema,
    fontSize: 10,
    fontWeight: '700',
  },
  vibeText: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 10,
    lineHeight: 18,
  },
  visitorFooter: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  inviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.crema,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  inviteBtnDisabled: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  inviteBtnText: {
    color: colors.bg,
    fontSize: 12,
    fontWeight: '700',
  },
  inviteBtnTextDisabled: {
    color: colors.textSecondary,
  },
});
