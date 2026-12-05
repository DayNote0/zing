import { useMutation } from 'convex/react';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AzaraModal, AzaraSheet } from '@/components/AzaraModal';
import { Chip } from '@/components/ui';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { colors, fonts, radii, spacing } from '@/constants/theme';

export const REPORT_REASONS = [
  'Inappropriate content',
  'Harassment / bullying',
  'Spam or scam',
  'Underage / age concern',
  'Hate speech',
  'Other safety issue',
] as const;

export function ReportUserSheet({
  visible,
  onClose,
  userId,
  displayName,
  sessionId,
  onReportedAndBlocked,
}: {
  visible: boolean;
  onClose: () => void;
  userId?: Id<'users'> | null;
  displayName?: string | null;
  sessionId?: string;
  /** Called after a successful report that also blocks (e.g. leave call). */
  onReportedAndBlocked?: () => void | Promise<void>;
}) {
  const reportUser = useMutation(api.profiles.reportUser);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ title: string; message: string } | null>(null);

  const reset = () => {
    setReason(REPORT_REASONS[0]);
    setAlsoBlock(true);
    setBusy(false);
  };

  const close = () => {
    reset();
    onClose();
  };

  const submit = async () => {
    if (!userId) return;
    setBusy(true);
    try {
      await reportUser({
        userId,
        reason,
        sessionId,
        alsoBlock,
      });
      setDone({
        title: 'Report sent',
        message: alsoBlock
          ? `${displayName ?? 'This user'} was reported and blocked.`
          : 'Thanks — our safety team will review this.',
      });
      if (alsoBlock && onReportedAndBlocked) {
        await onReportedAndBlocked();
      }
    } catch (e: unknown) {
      setDone({
        title: 'Could not report',
        message: e instanceof Error ? e.message : 'Try again',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AzaraSheet
        visible={visible && !done}
        title="Report user"
        subtitle={
          displayName
            ? `Report ${displayName}. False reports may limit your account.`
            : 'Help keep Zing safe.'
        }
        onClose={close}
        footer={
          <Pressable
            disabled={busy || !userId}
            onPress={() => void submit()}
            style={({ pressed }) => [
              styles.submit,
              { opacity: busy || !userId ? 0.5 : pressed ? 0.9 : 1 },
            ]}
          >
            <Text style={styles.submitText}>
              {busy ? 'Sending…' : alsoBlock ? 'Report & block' : 'Submit report'}
            </Text>
          </Pressable>
        }
      >
        <Text style={styles.label}>Reason</Text>
        <View style={styles.chips}>
          {REPORT_REASONS.map((r) => (
            <Chip key={r} label={r} selected={reason === r} onPress={() => setReason(r)} />
          ))}
        </View>

        <Pressable
          onPress={() => setAlsoBlock((v) => !v)}
          style={styles.blockRow}
        >
          <View style={[styles.check, alsoBlock && styles.checkOn]}>
            {alsoBlock ? <Text style={styles.checkMark}>✓</Text> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.blockTitle}>Also block this user</Text>
            <Text style={styles.blockSub}>They won’t match or message you again.</Text>
          </View>
        </Pressable>
      </AzaraSheet>

      <AzaraModal
        visible={!!done}
        title={done?.title ?? ''}
        message={done?.message}
        onClose={() => {
          setDone(null);
          close();
        }}
        actions={[
          {
            label: 'OK',
            onPress: () => {
              setDone(null);
              close();
            },
          },
        ]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.muted,
    marginBottom: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  blockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  checkOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkMark: {
    color: colors.onPrimary,
    fontSize: 13,
    fontFamily: fonts.label,
  },
  blockTitle: {
    fontFamily: fonts.title,
    fontSize: 14,
    color: colors.text,
  },
  blockSub: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  submit: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: colors.onPrimary,
    fontFamily: fonts.label,
    fontSize: 15,
  },
});
