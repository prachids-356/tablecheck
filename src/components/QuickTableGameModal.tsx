import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

interface Props {
  visible: boolean;
  opponentName: string;
  tableLabel?: string;
  onClose: () => void;
}

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkWinner(board: Array<'X' | 'O' | null>): 'X' | 'O' | 'draw' | null {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return board.every(Boolean) ? 'draw' : null;
}

export const QuickTableGameModal: React.FC<Props> = ({
  visible,
  opponentName,
  tableLabel,
  onClose,
}) => {
  const [board, setBoard] = useState<Array<'X' | 'O' | null>>(Array(9).fill(null));
  const winner = checkWinner(board);

  const handleCellPress = (idx: number) => {
    if (board[idx] || winner) return;
    const next = [...board];
    next[idx] = 'X';

    if (!checkWinner(next)) {
      const empties = next.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
      if (empties.length > 0) {
        const pick = empties[Math.floor(Math.random() * empties.length)];
        next[pick] = 'O';
      }
    }
    setBoard(next);
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Quick Table Game ☕♟️</Text>
              <Text style={styles.subtitle}>
                Matched with {opponentName} {tableLabel ? `• ${tableLabel}` : ''}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.grid}>
            {board.map((cell, idx) => (
              <Pressable key={idx} onPress={() => handleCellPress(idx)} style={styles.cell}>
                <Text style={[styles.cellText, cell === 'O' && styles.cellO]}>{cell ?? ''}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.statusText}>
            {winner === 'X'
              ? 'You win! First sip of espresso on them.'
              : winner === 'O'
              ? `${opponentName} wins! Say hi across the cafe.`
              : winner === 'draw'
              ? 'Draw! Great icebreaker—ready to chat?'
              : 'Your move (X) • Tap any square'}
          </Text>

          <Pressable onPress={() => setBoard(Array(9).fill(null))} style={styles.resetBtn}>
            <Text style={styles.resetText}>New Round</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.crema,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 240,
    alignSelf: 'center',
    gap: 8,
    marginVertical: 8,
  },
  cell: {
    width: 74,
    height: 74,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: {
    color: colors.crema,
    fontSize: 30,
    fontWeight: '800',
  },
  cellO: {
    color: colors.info,
  },
  statusText: {
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 14,
    fontSize: 13,
  },
  resetBtn: {
    marginTop: 14,
    backgroundColor: colors.crema,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  resetText: {
    color: colors.bg,
    fontWeight: '700',
    fontSize: 14,
  },
});
