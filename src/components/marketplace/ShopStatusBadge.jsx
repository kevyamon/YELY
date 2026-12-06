// src/components/marketplace/ShopStatusBadge.jsx
// BADGE STATUT BOUTIQUE (Ouverte / Fermée pour le moment + prochaine ouverture)
// CSCSM Level: Bank Grade (< 90 lignes, zéro couleur brute, zéro emoji)

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import THEME from '../../theme/theme';

const ShopStatusBadge = ({ shopLiveStatus, compact = false, showNextOpening = true }) => {
  if (!shopLiveStatus) return null;

  const isOpen = shopLiveStatus.isShopOpen !== false;
  const label = isOpen
    ? (compact ? 'Ouverte' : (shopLiveStatus.statusLabel || 'Boutique ouverte'))
    : 'Fermée pour le moment';

  return (
    <View style={styles.wrapper}>
      <View style={[styles.badge, isOpen ? styles.openBadge : styles.closedBadge, compact && styles.compactBadge]}>
        <Ionicons
          name={isOpen ? 'checkmark-circle-outline' : 'time-outline'}
          size={compact ? 12 : 14}
          color={isOpen ? THEME.COLORS.success : THEME.COLORS.danger}
        />
        <Text
          style={[
            styles.badgeText,
            { color: isOpen ? THEME.COLORS.success : THEME.COLORS.danger },
            compact && styles.compactText,
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>

      {!isOpen && showNextOpening && shopLiveStatus.nextOpeningLabel ? (
        <Text style={styles.nextOpeningText} numberOfLines={1}>
          {shopLiveStatus.nextOpeningLabel}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'flex-start',
    gap: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.BORDERS.radius.pill,
    borderWidth: 1,
  },
  compactBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  openBadge: {
    backgroundColor: `${THEME.COLORS.success}16`,
    borderColor: `${THEME.COLORS.success}45`,
  },
  closedBadge: {
    backgroundColor: `${THEME.COLORS.danger}16`,
    borderColor: `${THEME.COLORS.danger}50`,
  },
  badgeText: {
    fontSize: THEME.FONTS.sizes.caption,
    fontWeight: THEME.FONTS.weights.bold,
  },
  compactText: {
    fontSize: THEME.FONTS.sizes.micro,
  },
  nextOpeningText: {
    fontSize: THEME.FONTS.sizes.caption,
    color: THEME.COLORS.textSecondary,
    fontWeight: THEME.FONTS.weights.medium,
  },
});

export default ShopStatusBadge;
