// src/components/ride/DriverDeliveryActionBox.jsx
// PANNEAU EXPLICITE LIVREUR - Montant à encaisser & Bouton Code Client
// CSCSM Level: Bank Grade (< 140 lignes, zéro couleur brute, zéro emoji)

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import THEME from '../../theme/theme';

const DriverDeliveryActionBox = ({
  orderSummary,
  deliveryPriceFallback = 300,
  isOngoing = false,
  onOpenDeliveryCode,
  onOpenGuide,
}) => {
  const itemsPrice = orderSummary?.itemsPrice || 0;
  const deliveryPrice = orderSummary?.deliveryPrice || deliveryPriceFallback || 300;
  const totalPrice = orderSummary?.totalPrice || (itemsPrice + deliveryPrice);

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.stepPill}>
          <Ionicons name="shield-checkmark-outline" size={14} color={THEME.COLORS.primary} />
          <Text style={styles.stepPillText}>
            {isOngoing ? 'Étape 2/2 : Livraison chez le client' : 'Étape 1/2 : Collecte chez le vendeur'}
          </Text>
        </View>
        <TouchableOpacity style={styles.guideBtn} onPress={onOpenGuide} activeOpacity={0.8}>
          <Ionicons name="help-circle-outline" size={15} color={THEME.COLORS.primary} />
          <Text style={styles.guideBtnText}>Guide</Text>
        </TouchableOpacity>
      </View>

      {isOngoing ? (
        <>
          <View style={styles.cashBox}>
            <Text style={styles.cashLabel}>À encaisser chez le client (Espèces)</Text>
            <Text style={styles.cashValue}>{totalPrice.toLocaleString()} FCFA</Text>
            <Text style={styles.cashBreakdown}>
              Articles (vendeur) : {itemsPrice.toLocaleString()} F | Votre course : {deliveryPrice.toLocaleString()} F
            </Text>
          </View>

          <TouchableOpacity
            style={styles.confirmDeliveryBtn}
            onPress={onOpenDeliveryCode}
            activeOpacity={0.85}
          >
            <Ionicons name="key-outline" size={18} color={THEME.COLORS.textInverse} />
            <Text style={styles.confirmDeliveryText}>
              Saisir Code Client & Encaisser ({totalPrice.toLocaleString()} F)
            </Text>
          </TouchableOpacity>
        </>
      ) : (
        <Text style={styles.pickupHint}>
          Récupérez le colis en boutique puis entrez le Code de prise en charge à 4 chiffres du vendeur.
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: `${THEME.COLORS.primary}12`,
    borderWidth: 1,
    borderColor: `${THEME.COLORS.primary}45`,
    borderRadius: THEME.BORDERS.radius.lg,
    padding: THEME.SPACING.md,
    marginBottom: THEME.SPACING.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepPillText: {
    fontSize: THEME.FONTS.sizes.caption,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.primary,
    textTransform: 'uppercase',
  },
  guideBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.BORDERS.radius.pill,
    backgroundColor: THEME.COLORS.glassSurface,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
  },
  guideBtnText: {
    fontSize: THEME.FONTS.sizes.micro,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.primary,
  },
  pickupHint: {
    fontSize: THEME.FONTS.sizes.caption,
    color: THEME.COLORS.textSecondary,
    lineHeight: 17,
  },
  cashBox: {
    backgroundColor: THEME.COLORS.glassSurface,
    borderRadius: THEME.BORDERS.radius.md,
    padding: THEME.SPACING.sm,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
    marginBottom: THEME.SPACING.sm,
  },
  cashLabel: {
    fontSize: THEME.FONTS.sizes.caption,
    color: THEME.COLORS.textSecondary,
  },
  cashValue: {
    fontSize: THEME.FONTS.sizes.h3,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.primary,
    marginVertical: 2,
  },
  cashBreakdown: {
    fontSize: THEME.FONTS.sizes.micro,
    color: THEME.COLORS.textTertiary,
  },
  confirmDeliveryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.COLORS.primary,
    borderRadius: THEME.BORDERS.radius.md,
    paddingVertical: 13,
  },
  confirmDeliveryText: {
    color: THEME.COLORS.textInverse,
    fontSize: THEME.FONTS.sizes.bodySmall,
    fontWeight: THEME.FONTS.weights.bold,
  },
});

export default DriverDeliveryActionBox;
