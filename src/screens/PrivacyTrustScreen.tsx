import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useTableCheck } from '../services/tableCheckStore';

export const PrivacyTrustScreen: React.FC = () => {
  const { backendMode, activeCheckin, gutChecks, visitorsInSelectedCafe, runPrivacyPurgeNow } =
    useTableCheck();
  const [purgeLog, setPurgeLog] = useState<string | null>(null);

  const handlePurge = () => {
    const res = runPrivacyPurgeNow();
    setPurgeLog(
      `TTL Sweep Complete: ${res.purgedCheckins} expired check-ins & ${res.purgedGutChecks} expired gut-checks purged.`
    );
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.sectionEyebrow}>ARCHITECTURE & PRIVACY GUARDRAILS</Text>
        <Text style={styles.cardTitle}>Zero-Leak & Auto-Expiry Blueprint</Text>
        <Text style={styles.helperText}>
          TableCheck is built dual-mode: interactive local simulation out of the box, and ready for live Supabase (PostGIS + Realtime + pg_cron) with zero code changes.
        </Text>

        <View style={styles.specRow}>
          <Ionicons name="server-outline" size={18} color={colors.crema} />
          <View style={styles.flex1}>
            <Text style={styles.specTitle}>
              Backend Mode: {backendMode === 'supabase' ? 'Supabase Live' : 'Local Interactive Demo'}
            </Text>
            <Text style={styles.specSub}>
              Set EXPO_PUBLIC_SUPABASE_URL & EXPO_PUBLIC_SUPABASE_ANON_KEY in .env and run supabase/migrations/001_init_tablecheck.sql.
            </Text>
          </View>
        </View>

        <View style={styles.specRow}>
          <Ionicons name="hardware-chip-outline" size={18} color={colors.greenFlag} />
          <View style={styles.flex1}>
            <Text style={styles.specTitle}>On-Device Auto-Redact (ML Kit Ready)</Text>
            <Text style={styles.specSub}>
              Phone numbers, @handles, emails, names, and faces are blurred locally before any screenshot is shared or uploaded.
            </Text>
          </View>
        </View>

        <View style={styles.specRow}>
          <Ionicons name="location-outline" size={18} color={colors.info} />
          <View style={styles.flex1}>
            <Text style={styles.specTitle}>PostGIS 100m Geofence & Mutual Table Reveal</Text>
            <Text style={styles.specSub}>
              find_nearby_cafes() scopes rooms to 100m. Exact table_label stays masked in public_cafe_visitors until accept_table_invite().
            </Text>
          </View>
        </View>

        <View style={styles.specRow}>
          <Ionicons name="timer-outline" size={18} color={colors.yellowFlag} />
          <View style={styles.flex1}>
            <Text style={styles.specTitle}>pg_cron Auto-Expiry</Text>
            <Text style={styles.specSub}>
              Cafe check-ins wipe every 4 hours; shared gut-checks wipe every 24 hours; covert exit signals wipe in 1 hour.
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionEyebrow}>LIVE PRIVACY TELEMETRY</Text>
        <Text style={styles.cardTitle}>Active Ephemeral Records</Text>

        <View style={styles.statGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{visitorsInSelectedCafe.length}</Text>
            <Text style={styles.statLabel}>4h Check-Ins</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{gutChecks.length}</Text>
            <Text style={styles.statLabel}>24h Gut-Checks</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{activeCheckin ? 'Hidden' : 'None'}</Text>
            <Text style={styles.statLabel}>Your Table #</Text>
          </View>
        </View>

        <Pressable onPress={handlePurge} style={styles.purgeBtn}>
          <Ionicons name="trash-outline" size={16} color={colors.bg} />
          <Text style={styles.purgeBtnText}>Run TTL Privacy Purge Now</Text>
        </Pressable>

        {purgeLog && <Text style={styles.purgeLog}>{purgeLog}</Text>}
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
    marginBottom: 8,
  },
  helperText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  specRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
  },
  flex1: {
    flex: 1,
  },
  specTitle: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  specSub: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  statGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  statVal: {
    color: colors.crema,
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  purgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.crema,
    paddingVertical: 12,
    borderRadius: 12,
  },
  purgeBtnText: {
    color: colors.bg,
    fontSize: 13,
    fontWeight: '700',
  },
  purgeLog: {
    color: colors.greenFlag,
    fontSize: 12,
    marginTop: 10,
    fontWeight: '600',
  },
});
