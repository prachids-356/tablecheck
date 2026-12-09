import React, { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme/colors';
import { useTableCheck } from '../services/tableCheckStore';

export const StealthExitBar: React.FC = () => {
  const { backendMode, activeCheckin, cafes, selectedCafeId, triggerExitSignal } = useTableCheck();
  const lastTapRef = useRef<number>(0);

  const selectedCafe = cafes.find((c) => c.id === selectedCafeId);

  const handleStealthTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 450) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      triggerExitSignal({
        mode: 'fake_urgent_call',
        triggerSource: 'widget_tap',
        callerLabel: 'Mom (Urgent)',
      });
      lastTapRef.current = 0;
      return;
    }
    lastTapRef.current = now;
  };

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    triggerExitSignal({
      mode: 'cafe_wingman_rescue',
      triggerSource: 'widget_tap',
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <View style={styles.logoBadge}>
          <Ionicons name="cafe" size={16} color={colors.bg} />
        </View>
        <View>
          <View style={styles.titleLine}>
            <Text style={styles.brandTitle}>TableCheck</Text>
            <View style={[styles.modePill, backendMode === 'supabase' && styles.modePillLive]}>
              <Text style={styles.modeText}>
                {backendMode === 'supabase' ? 'SUPABASE LIVE' : 'DEMO MODE'}
              </Text>
            </View>
          </View>
          <Text style={styles.subTitle} numberOfLines={1}>
            {activeCheckin
              ? `Checked in • ${selectedCafe?.name ?? 'Cafe'} (4h TTL)`
              : `Near ${selectedCafe?.name ?? 'Knowledge Park'} • ${selectedCafe?.distanceM ?? 24}m`}
          </Text>
        </View>
      </View>

      {/* Discreet Covert Exit Widget: looks like a harmless coffee cup status pill */}
      <Pressable
        onPress={handleStealthTap}
        onLongPress={handleLongPress}
        delayLongPress={500}
        style={({ pressed }) => [styles.stealthWidget, pressed && styles.stealthWidgetPressed]}
        accessibilityLabel="Discreet Cafe Exit Widget. Double tap for urgent call, long press for cafe wingman."
      >
        <View style={styles.stealthDot} />
        <Ionicons name="shield-checkmark" size={14} color={colors.crema} />
        <Text style={styles.stealthLabel}>2× Tap</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.crema,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  modePill: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  modePillLive: {
    borderColor: colors.greenFlag,
    backgroundColor: colors.greenFlagBg,
  },
  modeText: {
    color: colors.crema,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  subTitle: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  stealthWidget: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },
  stealthWidgetPressed: {
    borderColor: colors.redFlag,
    backgroundColor: colors.redFlagBg,
  },
  stealthDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.greenFlag,
  },
  stealthLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
});
