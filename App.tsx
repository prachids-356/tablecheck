import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './src/theme/colors';
import { TableCheckProvider } from './src/services/tableCheckStore';
import { StealthExitBar } from './src/components/StealthExitBar';
import { FakeUrgentCallOverlay } from './src/components/FakeUrgentCallOverlay';
import { CafeHubScreen } from './src/screens/CafeHubScreen';
import { GutCheckScreen } from './src/screens/GutCheckScreen';
import { WingmanExitScreen } from './src/screens/WingmanExitScreen';
import { PrivacyTrustScreen } from './src/screens/PrivacyTrustScreen';

type TabKey = 'cafe' | 'gutcheck' | 'exit' | 'privacy';

const TABS: Array<{
  key: TabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'cafe', label: 'Cafe Hub', icon: 'cafe' },
  { key: 'gutcheck', label: 'Gut-Check', icon: 'shield-checkmark' },
  { key: 'exit', label: 'Cafe Exit', icon: 'call' },
  { key: 'privacy', label: 'Privacy', icon: 'lock-closed' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('cafe');

  return (
    <SafeAreaProvider>
      <TableCheckProvider>
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          <StatusBar style="light" />
          <View style={styles.appShell}>
            <StealthExitBar />

            <View style={styles.screenArea}>
              {activeTab === 'cafe' && <CafeHubScreen />}
              {activeTab === 'gutcheck' && <GutCheckScreen />}
              {activeTab === 'exit' && <WingmanExitScreen />}
              {activeTab === 'privacy' && <PrivacyTrustScreen />}
            </View>

            <View style={styles.tabBar}>
              {TABS.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setActiveTab(tab.key)}
                    style={styles.tabBtn}
                  >
                    <Ionicons
                      name={tab.icon}
                      size={20}
                      color={active ? colors.crema : colors.textMuted}
                    />
                    <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <FakeUrgentCallOverlay />
        </SafeAreaView>
      </TableCheckProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  appShell: {
    flex: 1,
    backgroundColor: colors.bg,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  screenArea: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  tabLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: colors.crema,
    fontWeight: '700',
  },
});
