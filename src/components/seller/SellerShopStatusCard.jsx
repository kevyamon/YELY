// src/components/seller/SellerShopStatusCard.jsx
// CARTE STATUT BOUTIQUE VENDEUR - Interrupteur Ouvert/Fermé & Accès Horaires
// CSCSM Level: Bank Grade (< 220 lignes, zéro couleur brute, zéro emoji)

import React from 'react';
import { ActivityIndicator, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { useUpdateShopStatusMutation } from '../../store/api/usersApiSlice';
import { updateUserInfo } from '../../store/slices/authSlice';
import { showToast } from '../../store/slices/uiSlice';
import THEME from '../../theme/theme';

const SellerShopStatusCard = ({ user, onOpenScheduleModal }) => {
  const dispatch = useDispatch();
  const [updateShopStatus, { isLoading }] = useUpdateShopStatusMutation();

  if (!user || user.role !== 'seller') return null;

  const shopStatus = user.shopStatus || {};
  const liveStatus = user.shopLiveStatus || {};
  const isScheduleEnabled = Boolean(shopStatus.scheduleEnabled);
  const currentMode = shopStatus.mode || 'manual_open';
  const isShopOpen =
    liveStatus.isShopOpen !== undefined
      ? liveStatus.isShopOpen
      : currentMode !== 'manual_closed';

  const statusSubtitle =
    liveStatus.statusLabel ||
    (isShopOpen ? 'Votre boutique reçoit des commandes.' : 'Fermée pour le moment.');

  const applyMode = async (nextMode) => {
    try {
      const res = await updateShopStatus({ mode: nextMode }).unwrap();
      const data = res?.data || res;
      if (data?.user) {
        dispatch(updateUserInfo(data.user));
      } else {
        dispatch(
          updateUserInfo({
            shopStatus: data?.shopStatus || { ...shopStatus, mode: nextMode },
            shopLiveStatus: data?.shopLiveStatus,
          })
        );
      }
      dispatch(
        showToast({
          type: 'success',
          title: data?.shopLiveStatus?.isShopOpen ? 'Boutique ouverte' : 'Boutique fermée',
          message:
            res?.message ||
            (data?.shopLiveStatus?.isShopOpen
              ? 'Les clients peuvent désormais commander.'
              : 'Les commandes sont suspendues jusqu’à la réouverture.'),
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          type: 'error',
          title: 'Erreur',
          message: err?.data?.message || 'Impossible de modifier le statut de la boutique.',
        })
      );
    }
  };

  const handleToggleSwitch = (nextOpen) => {
    if (nextOpen) {
      applyMode('manual_open');
    } else {
      applyMode('manual_closed');
    }
  };

  return (
    <View style={[styles.card, isShopOpen ? styles.cardOpen : styles.cardClosed]}>
      <View style={styles.topRow}>
        <View style={[styles.iconBox, isShopOpen ? styles.iconOpen : styles.iconClosed]}>
          <MaterialCommunityIcons
            name={isShopOpen ? 'store-check-outline' : 'store-off-outline'}
            size={24}
            color={isShopOpen ? THEME.COLORS.success : THEME.COLORS.danger}
          />
        </View>

        <View style={styles.infoCol}>
          <Text style={styles.title}>
            {isShopOpen ? 'Ma boutique est ouverte' : 'Ma boutique est fermée'}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            {statusSubtitle}
          </Text>
        </View>

        {isLoading ? (
          <ActivityIndicator size="small" color={THEME.COLORS.primary} />
        ) : (
          <Switch
            value={isShopOpen}
            onValueChange={handleToggleSwitch}
            trackColor={{ false: `${THEME.COLORS.danger}55`, true: `${THEME.COLORS.success}55` }}
            thumbColor={isShopOpen ? THEME.COLORS.success : THEME.COLORS.danger}
          />
        )}
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.scheduleBtn}
          onPress={onOpenScheduleModal}
          activeOpacity={0.8}
        >
          <Ionicons name="time-outline" size={16} color={THEME.COLORS.primary} />
          <Text style={styles.scheduleBtnText}>
            {isScheduleEnabled ? 'Horaires automatiques actifs' : "Définir horaires & jours d'ouverture"}
          </Text>
          <Ionicons name="chevron-forward" size={15} color={THEME.COLORS.primary} />
        </TouchableOpacity>

        {isScheduleEnabled && currentMode !== 'auto' ? (
          <TouchableOpacity
            style={styles.autoBackBtn}
            onPress={() => applyMode('auto')}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            <Ionicons name="refresh-outline" size={14} color={THEME.COLORS.textPrimary} />
            <Text style={styles.autoBackText}>Revenir aux horaires automatiques</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: THEME.BORDERS.radius.xl,
    padding: THEME.SPACING.lg,
    marginBottom: THEME.SPACING.md,
    borderWidth: 1,
    backgroundColor: THEME.COLORS.glassSurface,
  },
  cardOpen: {
    borderColor: `${THEME.COLORS.success}50`,
  },
  cardClosed: {
    borderColor: `${THEME.COLORS.danger}60`,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.SPACING.md,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconOpen: {
    backgroundColor: `${THEME.COLORS.success}18`,
  },
  iconClosed: {
    backgroundColor: `${THEME.COLORS.danger}18`,
  },
  infoCol: {
    flex: 1,
  },
  title: {
    fontSize: THEME.FONTS.sizes.body,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.textPrimary,
  },
  subtitle: {
    fontSize: THEME.FONTS.sizes.caption,
    color: THEME.COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  actionsRow: {
    marginTop: THEME.SPACING.md,
    gap: 8,
  },
  scheduleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: THEME.BORDERS.radius.md,
    backgroundColor: `${THEME.COLORS.primary}15`,
    borderWidth: 1,
    borderColor: `${THEME.COLORS.primary}40`,
    gap: 8,
  },
  scheduleBtnText: {
    flex: 1,
    fontSize: THEME.FONTS.sizes.bodySmall,
    fontWeight: THEME.FONTS.weights.semiBold,
    color: THEME.COLORS.primary,
  },
  autoBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: THEME.BORDERS.radius.md,
    backgroundColor: THEME.COLORS.overlay,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
  },
  autoBackText: {
    fontSize: THEME.FONTS.sizes.caption,
    fontWeight: THEME.FONTS.weights.semiBold,
    color: THEME.COLORS.textPrimary,
  },
});

export default SellerShopStatusCard;
