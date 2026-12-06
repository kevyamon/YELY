// src/components/seller/ShopScheduleModal.jsx
// MODALE HORAIRES D'OUVERTURE VENDEUR (Style WhatsApp Business - 7 jours)
// CSCSM Level: Bank Grade (< 360 lignes, zéro couleur brute, zéro emoji)

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { useUpdateShopStatusMutation } from '../../store/api/usersApiSlice';
import { updateUserInfo } from '../../store/slices/authSlice';
import { showToast } from '../../store/slices/uiSlice';
import THEME from '../../theme/theme';

const ORDERED_DAYS = [
  { day: 1, label: 'Lundi' },
  { day: 2, label: 'Mardi' },
  { day: 3, label: 'Mercredi' },
  { day: 4, label: 'Jeudi' },
  { day: 5, label: 'Vendredi' },
  { day: 6, label: 'Samedi' },
  { day: 0, label: 'Dimanche' },
];

const DEFAULT_HOURS = ORDERED_DAYS.map((d) => ({
  day: d.day,
  isOpen: true,
  openTime: d.day === 0 ? '09:00' : '08:00',
  closeTime: d.day === 0 ? '19:00' : '21:00',
}));

const stepTime = (timeStr, deltaMinutes) => {
  const [hStr, mStr] = (timeStr || '08:00').split(':');
  let total = (parseInt(hStr, 10) || 0) * 60 + (parseInt(mStr, 10) || 0) + deltaMinutes;
  total = ((total % 1440) + 1440) % 1440;
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
};

const normalizeInitialHours = (weeklyHours) => {
  const map = new Map();
  DEFAULT_HOURS.forEach((d) => map.set(d.day, { ...d }));
  if (Array.isArray(weeklyHours)) {
    weeklyHours.forEach((item) => {
      if (map.has(item.day)) {
        map.set(item.day, {
          day: item.day,
          isOpen: item.isOpen !== false,
          openTime: item.openTime || '08:00',
          closeTime: item.closeTime || '21:00',
        });
      }
    });
  }
  return ORDERED_DAYS.map((d) => map.get(d.day));
};

const ShopScheduleModal = ({ visible, user, onClose }) => {
  const dispatch = useDispatch();
  const [updateShopStatus, { isLoading }] = useUpdateShopStatusMutation();

  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [hours, setHours] = useState(DEFAULT_HOURS);

  useEffect(() => {
    if (visible) {
      setScheduleEnabled(Boolean(user?.shopStatus?.scheduleEnabled));
      setHours(normalizeInitialHours(user?.shopStatus?.weeklyHours));
    }
  }, [visible, user?.shopStatus]);

  const updateDay = (dayNumber, patch) => {
    setHours((prev) => prev.map((item) => (item.day === dayNumber ? { ...item, ...patch } : item)));
  };

  const applyPresetAllWeek = (includeSunday) => {
    setScheduleEnabled(true);
    setHours(
      ORDERED_DAYS.map((d) => ({
        day: d.day,
        isOpen: includeSunday ? true : d.day !== 0,
        openTime: '08:00',
        closeTime: '21:00',
      }))
    );
  };

  const applyMondayToOpenDays = () => {
    const monday = hours.find((h) => h.day === 1);
    if (!monday) return;
    setHours((prev) =>
      prev.map((item) =>
        item.isOpen ? { ...item, openTime: monday.openTime, closeTime: monday.closeTime } : item
      )
    );
  };

  const handleSave = async () => {
    try {
      const currentMode = user?.shopStatus?.mode || 'manual_open';
      const nextMode = scheduleEnabled
        ? 'auto'
        : (currentMode === 'manual_closed' ? 'manual_closed' : 'manual_open');

      const res = await updateShopStatus({
        mode: nextMode,
        scheduleEnabled,
        weeklyHours: hours,
      }).unwrap();

      const data = res?.data || res;
      if (data?.user) {
        dispatch(updateUserInfo(data.user));
      } else {
        dispatch(
          updateUserInfo({
            shopStatus: data?.shopStatus,
            shopLiveStatus: data?.shopLiveStatus,
          })
        );
      }

      dispatch(
        showToast({
          type: 'success',
          title: 'Horaires enregistrés',
          message: scheduleEnabled
            ? 'Votre boutique ouvrira et fermera automatiquement selon vos horaires.'
            : 'Les horaires automatiques ont été désactivés.',
        })
      );
      onClose();
    } catch (err) {
      dispatch(
        showToast({
          type: 'error',
          title: 'Erreur',
          message: err?.data?.message || 'Impossible de sauvegarder vos horaires.',
        })
      );
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Horaires de la boutique</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={THEME.COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.masterSwitchCard}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.masterTitle}>Horaires automatiques</Text>
                <Text style={styles.masterSub}>
                  Ouvre et ferme automatiquement votre boutique chaque jour selon vos plages horaires.
                </Text>
              </View>
              <Switch
                value={scheduleEnabled}
                onValueChange={setScheduleEnabled}
                trackColor={{ false: THEME.COLORS.border, true: `${THEME.COLORS.primary}60` }}
                thumbColor={scheduleEnabled ? THEME.COLORS.primary : THEME.COLORS.textTertiary}
              />
            </View>

            <View style={styles.presetsRow}>
              <TouchableOpacity style={styles.presetChip} onPress={() => applyPresetAllWeek(false)}>
                <Text style={styles.presetText}>Lun-Sam 08h-21h</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.presetChip} onPress={() => applyPresetAllWeek(true)}>
                <Text style={styles.presetText}>7j/7 08h-21h</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.presetChip} onPress={applyMondayToOpenDays}>
                <Text style={styles.presetText}>Copier Lundi</Text>
              </TouchableOpacity>
            </View>

            {ORDERED_DAYS.map((dayMeta) => {
              const entry = hours.find((h) => h.day === dayMeta.day) || DEFAULT_HOURS[0];
              return (
                <View key={dayMeta.day} style={styles.dayCard}>
                  <View style={styles.dayTopRow}>
                    <Text style={styles.dayLabel}>{dayMeta.label}</Text>
                    <View style={styles.daySwitchGroup}>
                      <Text
                        style={[
                          styles.dayStateText,
                          { color: entry.isOpen ? THEME.COLORS.success : THEME.COLORS.danger },
                        ]}
                      >
                        {entry.isOpen ? 'Ouvert' : 'Fermé'}
                      </Text>
                      <Switch
                        value={entry.isOpen}
                        onValueChange={(val) => updateDay(dayMeta.day, { isOpen: val })}
                        trackColor={{ false: `${THEME.COLORS.danger}50`, true: `${THEME.COLORS.success}55` }}
                        thumbColor={entry.isOpen ? THEME.COLORS.success : THEME.COLORS.danger}
                      />
                    </View>
                  </View>

                  {entry.isOpen ? (
                    <View style={styles.timesRow}>
                      <View style={styles.timeControl}>
                        <Text style={styles.timeLabel}>Ouverture</Text>
                        <View style={styles.stepper}>
                          <TouchableOpacity
                            style={styles.stepBtn}
                            onPress={() => updateDay(dayMeta.day, { openTime: stepTime(entry.openTime, -30) })}
                          >
                            <Ionicons name="remove" size={14} color={THEME.COLORS.textPrimary} />
                          </TouchableOpacity>
                          <Text style={styles.timeValue}>{entry.openTime}</Text>
                          <TouchableOpacity
                            style={styles.stepBtn}
                            onPress={() => updateDay(dayMeta.day, { openTime: stepTime(entry.openTime, 30) })}
                          >
                            <Ionicons name="add" size={14} color={THEME.COLORS.textPrimary} />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={styles.timeControl}>
                        <Text style={styles.timeLabel}>Fermeture</Text>
                        <View style={styles.stepper}>
                          <TouchableOpacity
                            style={styles.stepBtn}
                            onPress={() => updateDay(dayMeta.day, { closeTime: stepTime(entry.closeTime, -30) })}
                          >
                            <Ionicons name="remove" size={14} color={THEME.COLORS.textPrimary} />
                          </TouchableOpacity>
                          <Text style={styles.timeValue}>{entry.closeTime}</Text>
                          <TouchableOpacity
                            style={styles.stepBtn}
                            onPress={() => updateDay(dayMeta.day, { closeTime: stepTime(entry.closeTime, 30) })}
                          >
                            <Ionicons name="add" size={14} color={THEME.COLORS.textPrimary} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={isLoading}>
              {isLoading ? (
                <ActivityIndicator color={THEME.COLORS.textInverse} />
              ) : (
                <Text style={styles.saveBtnText}>Enregistrer les horaires</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: THEME.COLORS.overlayDark, justifyContent: 'flex-end' },
  sheet: {
    height: '86%',
    backgroundColor: THEME.COLORS.glassModal,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: THEME.SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: THEME.COLORS.border,
  },
  headerTitle: { fontSize: THEME.FONTS.sizes.h3, fontWeight: THEME.FONTS.weights.bold, color: THEME.COLORS.textPrimary },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: { padding: THEME.SPACING.lg, gap: THEME.SPACING.md, paddingBottom: 30 },
  masterSwitchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: THEME.SPACING.md,
    borderRadius: THEME.BORDERS.radius.lg,
    backgroundColor: `${THEME.COLORS.primary}15`,
    borderWidth: 1,
    borderColor: `${THEME.COLORS.primary}45`,
  },
  masterTitle: { fontSize: THEME.FONTS.sizes.body, fontWeight: THEME.FONTS.weights.bold, color: THEME.COLORS.textPrimary },
  masterSub: { fontSize: THEME.FONTS.sizes.caption, color: THEME.COLORS.textSecondary, marginTop: 3, lineHeight: 16 },
  presetsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: THEME.BORDERS.radius.pill,
    backgroundColor: THEME.COLORS.overlay,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
  },
  presetText: { fontSize: THEME.FONTS.sizes.caption, fontWeight: THEME.FONTS.weights.semiBold, color: THEME.COLORS.primary },
  dayCard: {
    padding: THEME.SPACING.md,
    borderRadius: THEME.BORDERS.radius.md,
    backgroundColor: THEME.COLORS.glassSurface,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
  },
  dayTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dayLabel: { fontSize: THEME.FONTS.sizes.body, fontWeight: THEME.FONTS.weights.bold, color: THEME.COLORS.textPrimary },
  daySwitchGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dayStateText: { fontSize: THEME.FONTS.sizes.caption, fontWeight: THEME.FONTS.weights.bold },
  timesRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 10 },
  timeControl: { flex: 1 },
  timeLabel: { fontSize: THEME.FONTS.sizes.micro, color: THEME.COLORS.textSecondary, marginBottom: 4, textTransform: 'uppercase' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.COLORS.overlay,
    borderRadius: THEME.BORDERS.radius.sm,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
    padding: 4,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: THEME.COLORS.glassSurface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeValue: { fontSize: THEME.FONTS.sizes.bodySmall, fontWeight: THEME.FONTS.weights.bold, color: THEME.COLORS.textPrimary },
  footer: {
    padding: THEME.SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: THEME.COLORS.border,
  },
  saveBtn: {
    backgroundColor: THEME.COLORS.primary,
    borderRadius: THEME.BORDERS.radius.lg,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveBtnText: { color: THEME.COLORS.textInverse, fontSize: THEME.FONTS.sizes.body, fontWeight: THEME.FONTS.weights.bold },
});

export default ShopScheduleModal;
