// src/components/marketplace/OrderTrustCodeBadge.jsx
// BADGE CODE CLIENT COMPACT (Pour liste Mes Commandes client)
// CSCSM Level: Bank Grade (< 70 lignes, zéro couleur brute, zéro emoji)

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import THEME from '../../theme/theme';

const OrderTrustCodeBadge = ({ code, status }) => {
  if (!code || ['delivered', 'cancelled', 'cancelled_no_driver', 'rejected'].includes(status)) {
    return null;
  }

  return (
    <View style={styles.badge}>
      <Ionicons name="key-outline" size={14} color={THEME.COLORS.primary} />
      <Text style={styles.label}>Code livraison :</Text>
      <Text style={styles.code}>{code}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: `${THEME.COLORS.primary}15`,
    borderWidth: 1,
    borderColor: `${THEME.COLORS.primary}45`,
    borderRadius: THEME.BORDERS.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginTop: 8,
    gap: 6,
  },
  label: {
    fontSize: THEME.FONTS.sizes.caption,
    color: THEME.COLORS.textSecondary,
    fontWeight: THEME.FONTS.weights.semiBold,
  },
  code: {
    fontSize: THEME.FONTS.sizes.bodySmall,
    color: THEME.COLORS.primary,
    fontWeight: THEME.FONTS.weights.bold,
    letterSpacing: 3,
  },
});

export default OrderTrustCodeBadge;
