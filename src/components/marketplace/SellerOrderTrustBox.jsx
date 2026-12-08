// src/components/marketplace/SellerOrderTrustBox.jsx
// BLOC CONFIANCE & SUIVI PAIEMENT PAR COMMANDE (Côté Vendeur)
// CSCSM Level: Bank Grade (< 220 lignes, zéro couleur brute, zéro emoji)

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import THEME from '../../theme/theme';

const SellerOrderTrustBox = ({ item }) => {
  if (!item || ['cancelled', 'cancelled_no_driver', 'rejected'].includes(item.status)) {
    return null;
  }

  const showPickupCode =
    Boolean(item.pickupCode) &&
    !item.pickupVerifiedAt &&
    !['delivered', 'cancelled', 'cancelled_no_driver', 'rejected'].includes(item.status);

  const isPickedUpInTransit = item.status === 'picked_up';
  const isDeliveredPendingSettlement =
    item.status === 'delivered' && item.settlementStatus !== 'cleared';
  const isSettled = item.settlementStatus === 'cleared';
  const driverName = item.driver?.name || 'le livreur';
  const itemsAmount = (item.itemsPrice || (item.totalPrice - item.deliveryPrice)).toLocaleString();

  return (
    <View style={styles.wrapper}>
      {showPickupCode && (
        <View style={styles.codeCard}>
          <View style={styles.rowHeader}>
            <Ionicons name="cube-outline" size={18} color={THEME.COLORS.primary} />
            <Text style={styles.codeHeading}>Code de prise en charge (Colis)</Text>
          </View>
          <Text style={styles.codeDigits}>{item.pickupCode}</Text>
          <Text style={styles.codeHint}>
            À communiquer au livreur uniquement au moment où vous lui remettez le colis.
          </Text>
        </View>
      )}

      {isPickedUpInTransit && (
        <View style={[styles.statusCard, styles.transitCard]}>
          <View style={styles.rowHeader}>
            <Ionicons name="bicycle-outline" size={18} color={THEME.COLORS.info} />
            <Text style={[styles.statusTitle, { color: THEME.COLORS.info }]}>
              Colis remis à {driverName}
            </Text>
          </View>
          <Text style={styles.statusSubtext}>
            En route vers le client. Le client doit payer {item.totalPrice.toLocaleString()} FCFA à la réception.
          </Text>
        </View>
      )}

      {isDeliveredPendingSettlement && (
        <View style={[styles.statusCard, styles.debtCard]}>
          <View style={styles.rowHeader}>
            <Ionicons name="cash-outline" size={18} color={THEME.COLORS.warning} />
            <Text style={[styles.statusTitle, { color: THEME.COLORS.warning }]}>
              Argent encaissé par le livreur
            </Text>
          </View>
          <Text style={styles.debtAmountText}>
            {driverName} a reçu le paiement du client et vous doit {itemsAmount} FCFA.
          </Text>

          {item.settlementCode ? (
            <View style={styles.settlementCodeBox}>
              <Text style={styles.settlementLabel}>Code de reversement (à garder jusqu’au paiement)</Text>
              <Text style={styles.codeDigits}>{item.settlementCode}</Text>
              <Text style={styles.codeHint}>
                Donnez ce code au livreur uniquement lorsqu’il vous remet les {itemsAmount} FCFA en main propre.
              </Text>
            </View>
          ) : null}
        </View>
      )}

      {isSettled && (
        <View style={[styles.statusCard, styles.clearedCard]}>
          <View style={styles.rowHeader}>
            <Ionicons name="checkmark-circle-outline" size={18} color={THEME.COLORS.success} />
            <Text style={[styles.statusTitle, { color: THEME.COLORS.success }]}>
              Paiement vendeur réglé ({itemsAmount} FCFA)
            </Text>
          </View>
          <Text style={styles.statusSubtext}>
            Reversé par {driverName}
            {item.settledAt
              ? ` le ${new Date(item.settledAt).toLocaleDateString('fr-FR', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}`
              : ''}.
          </Text>
        </View>
      )}

      {!isDeliveredPendingSettlement && !isSettled && !isPickedUpInTransit && (
        <View style={styles.pendingInfoRow}>
          <Ionicons name="time-outline" size={15} color={THEME.COLORS.textSecondary} />
          <Text style={styles.pendingInfoText}>
            Suivi argent : En attente d’encaissement client ({itemsAmount} FCFA à recevoir)
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: THEME.SPACING.md,
    gap: THEME.SPACING.sm,
  },
  codeCard: {
    backgroundColor: `${THEME.COLORS.primary}15`,
    borderWidth: 1,
    borderColor: `${THEME.COLORS.primary}60`,
    borderRadius: THEME.BORDERS.radius.md,
    padding: THEME.SPACING.md,
    alignItems: 'center',
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  codeHeading: {
    fontSize: THEME.FONTS.sizes.caption,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  codeDigits: {
    fontSize: 26,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.textPrimary,
    letterSpacing: 8,
    marginVertical: 4,
  },
  codeHint: {
    fontSize: THEME.FONTS.sizes.caption,
    color: THEME.COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
  },
  statusCard: {
    borderRadius: THEME.BORDERS.radius.md,
    padding: THEME.SPACING.md,
    borderWidth: 1,
  },
  transitCard: {
    backgroundColor: `${THEME.COLORS.info}14`,
    borderColor: `${THEME.COLORS.info}45`,
  },
  debtCard: {
    backgroundColor: `${THEME.COLORS.warning}16`,
    borderColor: `${THEME.COLORS.warning}60`,
  },
  clearedCard: {
    backgroundColor: `${THEME.COLORS.success}14`,
    borderColor: `${THEME.COLORS.success}45`,
  },
  statusTitle: {
    fontSize: THEME.FONTS.sizes.bodySmall,
    fontWeight: THEME.FONTS.weights.bold,
  },
  statusSubtext: {
    fontSize: THEME.FONTS.sizes.caption,
    color: THEME.COLORS.textSecondary,
    lineHeight: 17,
  },
  debtAmountText: {
    fontSize: THEME.FONTS.sizes.bodySmall,
    fontWeight: THEME.FONTS.weights.semiBold,
    color: THEME.COLORS.textPrimary,
    marginBottom: THEME.SPACING.sm,
    lineHeight: 19,
  },
  settlementCodeBox: {
    backgroundColor: THEME.COLORS.glassSurface,
    borderRadius: THEME.BORDERS.radius.sm,
    padding: THEME.SPACING.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
  },
  settlementLabel: {
    fontSize: THEME.FONTS.sizes.micro,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.primary,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  pendingInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  pendingInfoText: {
    flex: 1,
    fontSize: THEME.FONTS.sizes.caption,
    color: THEME.COLORS.textSecondary,
  },
});

export default SellerOrderTrustBox;
