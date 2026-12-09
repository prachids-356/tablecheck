import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme/colors';
import { useTableCheck } from '../services/tableCheckStore';
import { ExitSignalMode } from '../types/tablecheck';

const CALLER_PERSONAS = [
  'Mom (Urgent)',
  'Roommate — Keys Locked',
  'Lab Partner — Demo Crash',
];

const TARGET_PATTERN: Array<'DOWN' | 'UP'> = ['DOWN', 'DOWN', 'UP'];

export const WingmanExitScreen: React.FC = () => {
  const {
    cafes,
    selectedCafeId,
    exitSignals,
    triggerExitSignal,
    acknowledgeWingmanSignal,
  } = useTableCheck();

  const [selectedPersona, setSelectedPersona] = useState(CALLER_PERSONAS[0]);
  const [selectedMode, setSelectedMode] = useState<ExitSignalMode>('fake_urgent_call');
  const [patternBuffer, setPatternBuffer] = useState<Array<'DOWN' | 'UP'>>([]);
  const [patternFeedback, setPatternFeedback] = useState<string>(
    'Tap Vol- → Vol- → Vol+ to test covert hardware exit trigger'
  );

  const currentCafe = cafes.find((c) => c.id === selectedCafeId) ?? cafes[0];

  const handleVolumeKey = (dir: 'DOWN' | 'UP') => {
    Haptics.selectionAsync().catch(() => {});
    const next = [...patternBuffer, dir].slice(-3);
    setPatternBuffer(next);

    if (
      next.length === 3 &&
      next[0] === TARGET_PATTERN[0] &&
      next[1] === TARGET_PATTERN[1] &&
      next[2] === TARGET_PATTERN[2]
    ) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      triggerExitSignal({
        mode: selectedMode,
        triggerSource: 'volume_pattern',
        callerLabel: selectedPersona,
      });
      setPatternFeedback(
        `Pattern matched! Fired ${
          selectedMode === 'fake_urgent_call' ? 'Urgent Call' : 'Cafe Wingman Ping'
        }.`
      );
      setPatternBuffer([]);
    } else {
      setPatternFeedback(`Pattern buffer: ${next.map((k) => (k === 'DOWN' ? 'Vol-' : 'Vol+')).join(' → ')}`);
    }
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      {/* Covert Exit Control Card */}
      <View style={styles.card}>
        <Text style={styles.sectionEyebrow}>COVERT “CAFE EXIT” SIGNAL</Text>
        <Text style={styles.cardTitle}>Discreet Rescue & Fake Urgent Call</Text>
        <Text style={styles.helperText}>
          If a blind date, client meeting, or flatmate interview goes south, double-tap the top espresso widget or press the volume-button pattern.
        </Text>

        <Text style={styles.inputLabel}>Choose Rescue Action</Text>
        <View style={styles.modeRow}>
          <Pressable
            onPress={() => setSelectedMode('fake_urgent_call')}
            style={[styles.modeBtn, selectedMode === 'fake_urgent_call' && styles.modeBtnActive]}
          >
            <Ionicons
              name="call"
              size={16}
              color={selectedMode === 'fake_urgent_call' ? colors.bg : colors.textSecondary}
            />
            <Text
              style={[
                styles.modeBtnText,
                selectedMode === 'fake_urgent_call' && styles.modeBtnTextActive,
              ]}
            >
              Urgent Call
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setSelectedMode('cafe_wingman_rescue')}
            style={[styles.modeBtn, selectedMode === 'cafe_wingman_rescue' && styles.modeBtnActive]}
          >
            <Ionicons
              name="walk"
              size={16}
              color={selectedMode === 'cafe_wingman_rescue' ? colors.bg : colors.textSecondary}
            />
            <Text
              style={[
                styles.modeBtnText,
                selectedMode === 'cafe_wingman_rescue' && styles.modeBtnTextActive,
              ]}
            >
              Cafe Wingman
            </Text>
          </Pressable>
        </View>

        {selectedMode === 'fake_urgent_call' && (
          <>
            <Text style={styles.inputLabel}>Caller Persona</Text>
            <View style={styles.personaWrap}>
              {CALLER_PERSONAS.map((persona) => {
                const active = selectedPersona === persona;
                return (
                  <Pressable
                    key={persona}
                    onPress={() => setSelectedPersona(persona)}
                    style={[styles.personaChip, active && styles.personaChipActive]}
                  >
                    <Text style={[styles.personaText, active && styles.personaTextActive]}>
                      {persona}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <View style={styles.triggerRow}>
          <Pressable
            onPress={() =>
              triggerExitSignal({
                mode: 'fake_urgent_call',
                triggerSource: 'widget_tap',
                callerLabel: selectedPersona,
              })
            }
            style={[styles.urgentBtn, styles.flex1]}
          >
            <Ionicons name="call-outline" size={16} color={colors.white} />
            <Text style={styles.urgentBtnText}>Trigger Urgent Call</Text>
          </Pressable>

          <Pressable
            onPress={() =>
              triggerExitSignal({
                mode: 'cafe_wingman_rescue',
                triggerSource: 'widget_tap',
              })
            }
            style={[styles.wingmanBtn, styles.flex1]}
          >
            <Ionicons name="people-outline" size={16} color={colors.bg} />
            <Text style={styles.wingmanBtnText}>Ping Cafe Wingman</Text>
          </Pressable>
        </View>
      </View>

      {/* Hardware Volume Pattern Simulator */}
      <View style={styles.card}>
        <Text style={styles.sectionEyebrow}>POCKET / UNDER-TABLE TRIGGER</Text>
        <Text style={styles.cardTitle}>Volume-Button Pattern (Vol- → Vol- → Vol+)</Text>
        <Text style={styles.helperText}>
          Test the 3-press pocket pattern here. On native Android/iOS builds, this binds to hardware volume key events while the screen stays dim.
        </Text>

        <View style={styles.patternPad}>
          <Pressable onPress={() => handleVolumeKey('DOWN')} style={styles.volKeyBtn}>
            <Ionicons name="volume-low" size={20} color={colors.crema} />
            <Text style={styles.volKeyText}>Volume Down (Vol-)</Text>
          </Pressable>
          <Pressable onPress={() => handleVolumeKey('UP')} style={styles.volKeyBtn}>
            <Ionicons name="volume-high" size={20} color={colors.crema} />
            <Text style={styles.volKeyText}>Volume Up (Vol+)</Text>
          </Pressable>
        </View>

        <View style={styles.patternStatusBox}>
          <Text style={styles.patternStatusText}>{patternFeedback}</Text>
        </View>
      </View>

      {/* Live Cafe Wingman Rescue Network */}
      <View style={styles.card}>
        <Text style={styles.sectionEyebrow}>SAME-CAFE SAFETY NETWORK</Text>
        <Text style={styles.cardTitle}>
          Wingman Pings at {currentCafe.name}
        </Text>
        <Text style={styles.helperText}>
          Verified visitors checked into the same cafe receive discreet alerts to walk over as an “old classmate”.
        </Text>

        {exitSignals.map((sig) => (
          <View key={sig.id} style={styles.signalCard}>
            <View style={styles.signalTop}>
              <View style={styles.flex1}>
                <Text style={styles.signalTitle}>
                  {sig.signalMode === 'cafe_wingman_rescue'
                    ? `🆘 Wingman Rescue • ${sig.requesterName}`
                    : `📞 Urgent Call • ${sig.callerLabel}`}
                </Text>
                <Text style={styles.signalSub}>
                  {sig.cafeName} • {sig.requesterTableHint}
                </Text>
                <Text style={styles.signalMeta}>
                  Source: {sig.triggerSource === 'volume_pattern' ? 'Volume Pattern' : 'Subtle Widget'} •{' '}
                  {sig.status === 'acknowledged'
                    ? `Responded by ${sig.responderName}`
                    : 'Waiting for nearby verified visitor'}
                </Text>
              </View>
            </View>

            {sig.signalMode === 'cafe_wingman_rescue' && sig.status === 'active' && (
              <Pressable
                onPress={() => acknowledgeWingmanSignal(sig.id)}
                style={styles.rescueAcceptBtn}
              >
                <Ionicons name="walk" size={15} color={colors.bg} />
                <Text style={styles.rescueAcceptText}>
                  I’m Here — Walk Over as Old Classmate
                </Text>
              </Pressable>
            )}
          </View>
        ))}
      </View>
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
    marginBottom: 6,
  },
  helperText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  inputLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingVertical: 10,
    borderRadius: 10,
  },
  modeBtnActive: {
    backgroundColor: colors.crema,
    borderColor: colors.crema,
  },
  modeBtnText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  modeBtnTextActive: {
    color: colors.bg,
  },
  personaWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  personaChip: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  personaChipActive: {
    borderColor: colors.crema,
    backgroundColor: '#2A2018',
  },
  personaText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  personaTextActive: {
    color: colors.crema,
  },
  triggerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: {
    flex: 1,
  },
  urgentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.stealthRed,
    paddingVertical: 12,
    borderRadius: 12,
  },
  urgentBtnText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  wingmanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.crema,
    paddingVertical: 12,
    borderRadius: 12,
  },
  wingmanBtnText: {
    color: colors.bg,
    fontSize: 13,
    fontWeight: '700',
  },
  patternPad: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  volKeyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingVertical: 14,
    borderRadius: 12,
  },
  volKeyText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  patternStatusBox: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 10,
    padding: 10,
  },
  patternStatusText: {
    color: colors.crema,
    fontSize: 12,
    fontWeight: '600',
  },
  signalCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginTop: 8,
    gap: 10,
  },
  signalTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  signalTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  signalSub: {
    color: colors.crema,
    fontSize: 12,
    marginTop: 2,
  },
  signalMeta: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  rescueAcceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.greenFlag,
    paddingVertical: 10,
    borderRadius: 10,
  },
  rescueAcceptText: {
    color: colors.bg,
    fontSize: 12,
    fontWeight: '700',
  },
});
