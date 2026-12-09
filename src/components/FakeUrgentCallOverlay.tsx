import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme/colors';
import { useTableCheck } from '../services/tableCheckStore';

export const FakeUrgentCallOverlay: React.FC = () => {
  const { activeIncomingCall, dismissIncomingCall } = useTableCheck();
  const [answered, setAnswered] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!activeIncomingCall) {
      setAnswered(false);
      setSeconds(0);
      return;
    }

    if (!answered) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      const pulse = setInterval(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      }, 1400);
      return () => clearInterval(pulse);
    }

    const timer = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeIncomingCall, answered]);

  if (!activeIncomingCall) return null;

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <Modal visible animationType="slide" transparent={false}>
      <View style={styles.screen}>
        <View style={styles.topSection}>
          <Text style={styles.callState}>
            {answered ? `${mins}:${secs} • HD Audio` : 'mobile • incoming urgent call'}
          </Text>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={44} color={colors.white} />
          </View>
          <Text style={styles.callerName}>{activeIncomingCall.callerLabel}</Text>
          <Text style={styles.callerSub}>
            {answered
              ? 'TableCheck Covert Exit Active — speak naturally while walking out'
              : `Triggered via ${activeIncomingCall.triggerSource === 'volume_pattern' ? 'Volume Pattern' : 'Subtle Widget'}`}
          </Text>
        </View>

        {answered && (
          <View style={styles.scriptBox}>
            <Text style={styles.scriptHeader}>QUICK EXIT SCRIPT (READ OUT LOUD)</Text>
            <Text style={styles.scriptText}>
              “Wait—seriously? You left the stove on and locked the keys inside? Okay, don’t panic,
              I’m literally 10 minutes away. Packing my bag right now!”
            </Text>
          </View>
        )}

        <View style={styles.actionsRow}>
          {!answered ? (
            <>
              <Pressable onPress={dismissIncomingCall} style={[styles.circleBtn, styles.declineBtn]}>
                <Ionicons name="call" size={28} color={colors.white} style={styles.hangupIcon} />
                <Text style={styles.btnLabel}>Dismiss</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setAnswered(true);
                }}
                style={[styles.circleBtn, styles.answerBtn]}
              >
                <Ionicons name="call" size={28} color={colors.white} />
                <Text style={styles.btnLabel}>Answer</Text>
              </Pressable>
            </>
          ) : (
            <Pressable onPress={dismissIncomingCall} style={[styles.circleBtn, styles.declineBtn]}>
              <Ionicons name="call" size={28} color={colors.white} style={styles.hangupIcon} />
              <Text style={styles.btnLabel}>End Call (Safe)</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0A0D14',
    justifyContent: 'space-between',
    paddingVertical: 64,
    paddingHorizontal: 28,
  },
  topSection: {
    alignItems: 'center',
    marginTop: 24,
  },
  callState: {
    color: '#94A3B8',
    fontSize: 13,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 24,
  },
  avatarCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    borderWidth: 2,
    borderColor: '#334155',
  },
  callerName: {
    color: colors.white,
    fontSize: 30,
    fontWeight: '700',
    textAlign: 'center',
  },
  callerSub: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
  },
  scriptBox: {
    backgroundColor: 'rgba(30, 41, 59, 0.85)',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
  },
  scriptHeader: {
    color: colors.crema,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  scriptText: {
    color: colors.white,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 16,
  },
  circleBtn: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineBtn: {
    backgroundColor: colors.redFlag,
  },
  answerBtn: {
    backgroundColor: colors.greenFlag,
  },
  hangupIcon: {
    transform: [{ rotate: '135deg' }],
  },
  btnLabel: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '600',
    position: 'absolute',
    bottom: -24,
    width: 110,
    textAlign: 'center',
  },
});
