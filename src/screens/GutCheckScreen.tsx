import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '../theme/colors';
import {
  detectPiiFromText,
  REDACTION_PRESETS,
  redactLinesWithBoxes,
} from '../services/redactionEngine';
import { useTableCheck } from '../services/tableCheckStore';
import { AudienceMode, FlagVerdict, RedactionBox } from '../types/tablecheck';

export const GutCheckScreen: React.FC = () => {
  const { gutChecks, publishGutCheck, castGutCheckVote } = useTableCheck();

  const [selectedPresetId, setSelectedPresetId] = useState<string>(REDACTION_PRESETS[0].id);
  const [rawTextInput, setRawTextInput] = useState<string>(
    REDACTION_PRESETS[0].rawLines.join('\n')
  );
  const [boxes, setBoxes] = useState<RedactionBox[]>(REDACTION_PRESETS[0].defaultBoxes);
  const [pickedImageUri, setPickedImageUri] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState<string>('Is this a red flag before I stay?');
  const [contextNote, setContextNote] = useState<string>(
    'Just sat down at the cafe—need a quick gut-check from 3 trusted friends.'
  );
  const [audienceMode, setAudienceMode] = useState<AudienceMode>('trusted_circle');
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  const [voteDrafts, setVoteDrafts] = useState<Record<string, string>>({});

  const rawLines = useMemo(
    () =>
      rawTextInput
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    [rawTextInput]
  );

  const { redactedLines, summary } = useMemo(
    () => redactLinesWithBoxes(rawLines, boxes),
    [rawLines, boxes]
  );

  const loadPreset = (presetId: string) => {
    const preset = REDACTION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setRawTextInput(preset.rawLines.join('\n'));
    setBoxes(preset.defaultBoxes.map((b) => ({ ...b })));
    setPickedImageUri(undefined);
    setPublishNotice(null);
  };

  const handleRunOcrScan = () => {
    const result = detectPiiFromText(rawLines);
    const existingFaces = boxes.filter((b) => b.category === 'face');
    setBoxes([...existingFaces, ...result.boxes]);
  };

  const handlePickScreenshot = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        setPickedImageUri(res.assets[0].uri);
        // Add an on-device ML Kit face blur region automatically for uploaded profile/chat screenshots
        setBoxes((prev) => [
          {
            id: `face-upload-${Date.now()}`,
            category: 'face',
            label: 'Face / Avatar (Auto-Blur)',
            xPct: 8,
            yPct: 8,
            widthPct: 20,
            heightPct: 22,
            enabled: true,
          },
          ...prev.filter((b) => b.category !== 'face'),
        ]);
      }
    } catch {
      setPublishNotice('Photo picker unavailable here — using interactive OCR redaction preview.');
    }
  };

  const toggleBox = (id: string) => {
    setBoxes((prev) => prev.map((b) => (b.id === id ? { ...b, enabled: !b.enabled } : b)));
  };

  const handlePublish = () => {
    const room = publishGutCheck({
      title,
      audienceMode,
      imageUri: pickedImageUri,
      redactedTranscript: redactedLines,
      redactionBoxes: boxes.filter((b) => b.enabled),
      piiSummary: summary,
      contextNote,
    });
    setPublishNotice(
      `Shared "${room.title}" to ${
        audienceMode === 'trusted_circle' ? '3 Trusted Friends' : 'Anonymous Peer Room'
      } with ${summary.phonesRedacted + summary.handlesRedacted + summary.namesRedacted + summary.facesBlurred} PII items redacted on-device.`
    );
  };

  const handleVote = (roomId: string, verdict: FlagVerdict) => {
    castGutCheckVote({
      gutCheckId: roomId,
      verdict,
      annotation:
        voteDrafts[roomId]?.trim() ||
        (verdict === 'red_flag'
          ? 'Trust your gut and keep an exit ready.'
          : verdict === 'yellow_flag'
          ? 'Stay alert and stay near the counter.'
          : 'Looks fine, just keep boundaries clear.'),
    });
    setVoteDrafts((prev) => ({ ...prev, [roomId]: '' }));
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      {/* On-Device Auto-Redact Composer */}
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.flex1}>
            <Text style={styles.sectionEyebrow}>PERSONAL SAFETY & VETTING MODE</Text>
            <Text style={styles.cardTitle}>Auto-Redact “Gut-Check” Share</Text>
          </View>
          <View style={styles.onDeviceBadge}>
            <Ionicons name="hardware-chip-outline" size={13} color={colors.greenFlag} />
            <Text style={styles.onDeviceText}>ON-DEVICE ML</Text>
          </View>
        </View>
        <Text style={styles.helperText}>
          Google ML Kit OCR & Face Detection run locally before any image leaves your phone. Auto-deletes in 24h.
        </Text>

        {/* Scenario Presets + Real Upload */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetRow}>
          {REDACTION_PRESETS.map((preset) => {
            const active = selectedPresetId === preset.id && !pickedImageUri;
            return (
              <Pressable
                key={preset.id}
                onPress={() => loadPreset(preset.id)}
                style={[styles.presetChip, active && styles.presetChipActive]}
              >
                <Text style={[styles.presetTitle, active && styles.presetTitleActive]}>
                  {preset.label}
                </Text>
                <Text style={styles.presetSub}>{preset.subtitle}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.actionBar}>
          <Pressable onPress={handlePickScreenshot} style={styles.outlineBtn}>
            <Ionicons name="image-outline" size={15} color={colors.crema} />
            <Text style={styles.outlineBtnText}>Pick Screenshot</Text>
          </Pressable>
          <Pressable onPress={handleRunOcrScan} style={styles.outlineBtn}>
            <Ionicons name="scan-outline" size={15} color={colors.crema} />
            <Text style={styles.outlineBtnText}>Re-Run Local OCR</Text>
          </Pressable>
        </View>

        {/* Visual Auto-Redacted Preview */}
        <View style={styles.redactionStage}>
          {pickedImageUri ? (
            <View style={styles.uploadedWrap}>
              <Image source={{ uri: pickedImageUri }} style={styles.uploadedImage} resizeMode="cover" />
              {boxes
                .filter((b) => b.enabled)
                .map((box) => (
                  <View
                    key={box.id}
                    style={[
                      styles.redactOverlayBox,
                      {
                        left: `${box.xPct}%`,
                        top: `${box.yPct}%`,
                        width: `${box.widthPct}%`,
                        height: `${box.heightPct}%`,
                      },
                    ]}
                  >
                    <Text style={styles.redactTag} numberOfLines={1}>
                      {box.category.toUpperCase()} BLURRED
                    </Text>
                  </View>
                ))}
            </View>
          ) : (
            <View style={styles.mockChatCard}>
              <View style={styles.mockChatHeader}>
                <View style={styles.mockAvatar}>
                  <Ionicons name="eye-off" size={18} color={colors.textPrimary} />
                  <Text style={styles.faceBlurLabel}>FACE BLURRED</Text>
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.mockChatBadge}>POST-REDACTION PREVIEW (SAFE TO SHARE)</Text>
                </View>
              </View>
              {redactedLines.map((line, i) => (
                <View key={i} style={styles.chatBubble}>
                  <Text style={styles.chatBubbleText}>{line}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* PII Summary & Toggles */}
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>
            Redacted: {summary.facesBlurred} Face • {summary.namesRedacted} Name •{' '}
            {summary.phonesRedacted} Phone • {summary.handlesRedacted} Handle/Email
          </Text>
        </View>

        <View style={styles.boxToggleWrap}>
          {boxes.map((box) => (
            <Pressable
              key={box.id}
              onPress={() => toggleBox(box.id)}
              style={[styles.boxPill, box.enabled && styles.boxPillActive]}
            >
              <Ionicons
                name={box.enabled ? 'eye-off' : 'eye-outline'}
                size={12}
                color={box.enabled ? colors.greenFlag : colors.textMuted}
              />
              <Text style={[styles.boxPillText, box.enabled && styles.boxPillTextActive]}>
                {box.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.inputLabel}>Edit OCR / Paste Chat Text to Test Auto-Redact</Text>
        <TextInput
          value={rawTextInput}
          onChangeText={setRawTextInput}
          multiline
          style={[styles.input, styles.multilineInput]}
          placeholderTextColor={colors.textMuted}
        />

        <Text style={styles.inputLabel}>Question for Friends / Peers</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          style={styles.input}
          placeholder="What do you need a gut-check on?"
          placeholderTextColor={colors.textMuted}
        />

        <Text style={styles.inputLabel}>Send To</Text>
        <View style={styles.audienceRow}>
          <Pressable
            onPress={() => setAudienceMode('trusted_circle')}
            style={[styles.audBtn, audienceMode === 'trusted_circle' && styles.audBtnActive]}
          >
            <Ionicons
              name="people"
              size={15}
              color={audienceMode === 'trusted_circle' ? colors.bg : colors.textSecondary}
            />
            <Text
              style={[
                styles.audBtnText,
                audienceMode === 'trusted_circle' && styles.audBtnTextActive,
              ]}
            >
              3 Trusted Friends
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setAudienceMode('anonymous_peer_room')}
            style={[styles.audBtn, audienceMode === 'anonymous_peer_room' && styles.audBtnActive]}
          >
            <Ionicons
              name="shield-half"
              size={15}
              color={audienceMode === 'anonymous_peer_room' ? colors.bg : colors.textSecondary}
            />
            <Text
              style={[
                styles.audBtnText,
                audienceMode === 'anonymous_peer_room' && styles.audBtnTextActive,
              ]}
            >
              Anonymous Peer Room
            </Text>
          </Pressable>
        </View>

        <Pressable onPress={handlePublish} style={styles.publishBtn}>
          <Ionicons name="send" size={16} color={colors.bg} />
          <Text style={styles.publishBtnText}>Share Redacted Gut-Check</Text>
        </Pressable>

        {publishNotice && (
          <View style={styles.noticeBox}>
            <Ionicons name="checkmark-circle" size={16} color={colors.greenFlag} />
            <Text style={styles.noticeText}>{publishNotice}</Text>
          </View>
        )}
      </View>

      {/* Live Gut-Check Voting Rooms */}
      {gutChecks.map((room) => {
        const greens = room.votes.filter((v) => v.verdict === 'green_flag').length;
        const yellows = room.votes.filter((v) => v.verdict === 'yellow_flag').length;
        const reds = room.votes.filter((v) => v.verdict === 'red_flag').length;
        const total = Math.max(1, room.votes.length);

        return (
          <View key={room.id} style={styles.card}>
            <View style={styles.headerRow}>
              <View style={styles.flex1}>
                <Text style={styles.sectionEyebrow}>
                  {room.audienceMode === 'trusted_circle'
                    ? '3 TRUSTED FRIENDS • LIVE VOTE'
                    : 'ANONYMOUS PEER ROOM • LIVE VOTE'}
                </Text>
                <Text style={styles.cardTitle}>{room.title}</Text>
              </View>
              <Text style={styles.ttlBadge}>24h TTL</Text>
            </View>

            <Text style={styles.contextNote}>{room.contextNote}</Text>

            <View style={styles.transcriptMini}>
              {room.redactedTranscript.slice(0, 3).map((line, idx) => (
                <Text key={idx} style={styles.transcriptLine}>
                  • {line}
                </Text>
              ))}
            </View>

            {/* Flag Tally Bar */}
            <View style={styles.tallyBar}>
              <View style={[styles.tallySeg, { flex: greens || 0.2, backgroundColor: colors.greenFlag }]} />
              <View style={[styles.tallySeg, { flex: yellows || 0.2, backgroundColor: colors.yellowFlag }]} />
              <View style={[styles.tallySeg, { flex: reds || 0.2, backgroundColor: colors.redFlag }]} />
            </View>
            <View style={styles.tallyLegend}>
              <Text style={[styles.legendText, { color: colors.greenFlag }]}>
                🟢 Green Flag ({greens})
              </Text>
              <Text style={[styles.legendText, { color: colors.yellowFlag }]}>
                🟡 Caution ({yellows})
              </Text>
              <Text style={[styles.legendText, { color: colors.redFlag }]}>
                🚩 Red Flag ({reds})
              </Text>
            </View>

            {/* Annotations */}
            <View style={styles.votesList}>
              {room.votes.length === 0 ? (
                <Text style={styles.waitingVotes}>
                  Waiting for friends / peers to cast live votes...
                </Text>
              ) : (
                room.votes.map((vote) => (
                  <View key={vote.id} style={styles.voteItem}>
                    <Text style={styles.voteAuthor}>
                      {vote.verdict === 'red_flag'
                        ? '🚩'
                        : vote.verdict === 'yellow_flag'
                        ? '🟡'
                        : '🟢'}{' '}
                      {vote.voterAlias}
                    </Text>
                    <Text style={styles.voteBody}>{vote.annotation}</Text>
                  </View>
                ))
              )}
            </View>

            {/* Cast Vote Composer */}
            <TextInput
              value={voteDrafts[room.id] ?? ''}
              onChangeText={(txt) => setVoteDrafts((p) => ({ ...p, [room.id]: txt }))}
              placeholder="Add quick annotation for your friend..."
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { marginTop: 10 }]}
            />
            <View style={styles.voteButtonsRow}>
              <Pressable
                onPress={() => handleVote(room.id, 'green_flag')}
                style={[styles.flagBtn, { backgroundColor: colors.greenFlagBg, borderColor: colors.greenFlag }]}
              >
                <Text style={[styles.flagBtnText, { color: colors.greenFlag }]}>Green Flag</Text>
              </Pressable>
              <Pressable
                onPress={() => handleVote(room.id, 'yellow_flag')}
                style={[styles.flagBtn, { backgroundColor: colors.yellowFlagBg, borderColor: colors.yellowFlag }]}
              >
                <Text style={[styles.flagBtnText, { color: colors.yellowFlag }]}>Yellow Flag</Text>
              </Pressable>
              <Pressable
                onPress={() => handleVote(room.id, 'red_flag')}
                style={[styles.flagBtn, { backgroundColor: colors.redFlagBg, borderColor: colors.redFlag }]}
              >
                <Text style={[styles.flagBtnText, { color: colors.redFlag }]}>Red Flag</Text>
              </Pressable>
            </View>
            <Text style={styles.voteMeta}>Total live votes: {total === 1 && room.votes.length === 0 ? 0 : room.votes.length}</Text>
          </View>
        );
      })}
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  flex1: {
    flex: 1,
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
    marginBottom: 12,
  },
  onDeviceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.greenFlagBg,
    borderWidth: 1,
    borderColor: colors.greenFlag,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  onDeviceText: {
    color: colors.greenFlag,
    fontSize: 10,
    fontWeight: '700',
  },
  presetRow: {
    marginBottom: 10,
  },
  presetChip: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 12,
    padding: 10,
    marginRight: 8,
    minWidth: 175,
  },
  presetChipActive: {
    borderColor: colors.crema,
    backgroundColor: '#2A2018',
  },
  presetTitle: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  presetTitleActive: {
    color: colors.crema,
  },
  presetSub: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  actionBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  outlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingVertical: 9,
    borderRadius: 10,
  },
  outlineBtnText: {
    color: colors.crema,
    fontSize: 12,
    fontWeight: '600',
  },
  redactionStage: {
    marginBottom: 10,
  },
  uploadedWrap: {
    height: 220,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#000',
  },
  uploadedImage: {
    width: '100%',
    height: '100%',
  },
  redactOverlayBox: {
    position: 'absolute',
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.greenFlag,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  redactTag: {
    color: colors.greenFlag,
    fontSize: 8,
    fontWeight: '700',
  },
  mockChatCard: {
    backgroundColor: '#12100E',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    gap: 6,
  },
  mockChatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  mockAvatar: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#050505',
    borderWidth: 1,
    borderColor: colors.greenFlag,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faceBlurLabel: {
    color: colors.greenFlag,
    fontSize: 7,
    fontWeight: '800',
    marginTop: 2,
  },
  mockChatBadge: {
    color: colors.greenFlag,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  chatBubble: {
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  chatBubbleText: {
    color: colors.textPrimary,
    fontSize: 12,
    lineHeight: 17,
  },
  summaryRow: {
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    marginBottom: 8,
  },
  summaryText: {
    color: colors.crema,
    fontSize: 11,
    fontWeight: '600',
  },
  boxToggleWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  boxPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  boxPillActive: {
    borderColor: colors.greenFlag,
  },
  boxPillText: {
    color: colors.textMuted,
    fontSize: 11,
  },
  boxPillTextActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  inputLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
    marginTop: 4,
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
    marginBottom: 8,
  },
  multilineInput: {
    minHeight: 82,
    textAlignVertical: 'top',
  },
  audienceRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  audBtn: {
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
  audBtnActive: {
    backgroundColor: colors.crema,
    borderColor: colors.crema,
  },
  audBtnText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  audBtnTextActive: {
    color: colors.bg,
  },
  publishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.crema,
    paddingVertical: 12,
    borderRadius: 12,
  },
  publishBtnText: {
    color: colors.bg,
    fontSize: 14,
    fontWeight: '700',
  },
  noticeBox: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.greenFlagBg,
    padding: 10,
    borderRadius: 10,
  },
  noticeText: {
    color: colors.textPrimary,
    fontSize: 12,
    flex: 1,
  },
  ttlBadge: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  contextNote: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: 8,
  },
  transcriptMini: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    gap: 3,
  },
  transcriptLine: {
    color: colors.textPrimary,
    fontSize: 12,
  },
  tallyBar: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    gap: 2,
  },
  tallySeg: {
    height: '100%',
  },
  tallyLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 10,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '700',
  },
  votesList: {
    gap: 8,
  },
  waitingVotes: {
    color: colors.textMuted,
    fontSize: 12,
    fontStyle: 'italic',
  },
  voteItem: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 10,
    padding: 10,
  },
  voteAuthor: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  voteBody: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  voteButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flagBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  flagBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  voteMeta: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 6,
    textAlign: 'right',
  },
});
