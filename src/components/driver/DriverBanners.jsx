// src/components/driver/DriverBanners.jsx
import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import THEME from '../../theme/theme';

export const VerificationBanner = ({ user, navigation }) => {
  const status = user?.verificationStatus || 'none';
  const totalRides = Number(user?.totalRides || 0);

  if (status === 'approved') return null;
  if (totalRides < 2 && status !== 'pending') return null;

  let bannerStyle = styles.bannerPending;
  let iconName = 'shield-checkmark-outline';
  let text = 'Obtenez le badge Profil vérifié en complétant votre dossier. [Compléter]';
  const textColor = THEME.COLORS.textInverse;

  if (status === 'rejected') {
    iconName = 'information-circle-outline';
    text = `Dossier à mettre à jour pour le badge vérifié (${user?.rejectionReason || 'pièces à revoir'}). [Mettre à jour]`;
  } else if (status === 'pending') {
    iconName = 'time-outline';
    text = 'Vérification en cours de traitement par Yély...';
  }

  return (
    <TouchableOpacity
      style={[styles.bannerContainer, bannerStyle, { marginTop: 5 }]}
      onPress={() => navigation.navigate('Profile')}
      activeOpacity={0.9}
    >
      <Ionicons name={iconName} size={20} color={textColor} />
      <Text style={[styles.bannerText, { color: textColor }]} numberOfLines={1}>
        {text}
      </Text>
      <Ionicons name="chevron-forward" size={16} color={textColor} />
    </TouchableOpacity>
  );
};

export const SubscriptionBanner = ({ isActive, promoMode, isPending, subStatusRedux, navigation, dispatch }) => {
  if (isActive || promoMode?.isActive) return null;

  const textColor = isPending ? THEME.COLORS.textInverse : THEME.COLORS.moonlightWhite;

  return (
    <TouchableOpacity
      style={[
        styles.bannerContainer,
        isPending ? styles.bannerPending : styles.bannerBlocked
      ]}
      onPress={() => {
        const { setSubscriptionModalDismissed } = require('../../store/slices/authSlice');
        dispatch(setSubscriptionModalDismissed(false));
        if (isPending) {
          navigation.navigate('WaitSubscription');
        } else if (subStatusRedux?.isRejected) {
          navigation.navigate('PaymentFailure');
        } else {
          navigation.navigate('Subscription');
        }
      }}
      activeOpacity={0.9}
    >
      <Ionicons
        name={isPending ? 'time-outline' : 'warning-outline'}
        size={20}
        color={textColor}
      />
      <Text style={[styles.bannerText, { color: textColor }]} numberOfLines={1}>
        {isPending
          ? 'Paiement en attente de validation... [Détails]'
          : "Abonnement expiré. Vos fonctions de conduite sont désactivées. [S'abonner]"}
      </Text>
      <Ionicons
        name="chevron-forward"
        size={16}
        color={textColor}
      />
    </TouchableOpacity>
  );
};

export const LedgerBanner = ({ user, navigation }) => {
  const debt = user?.ledger?.currentCashDebt || 0;
  const isBlocked = !!user?.ledger?.isBlocked;

  if (!isBlocked && debt <= 0) return null;

  const textColor = isBlocked ? THEME.COLORS.moonlightWhite : THEME.COLORS.textInverse;

  return (
    <TouchableOpacity
      style={[
        styles.bannerContainer,
        isBlocked ? styles.bannerBlocked : styles.bannerPending,
        { marginTop: 5 }
      ]}
      onPress={() => navigation.navigate('DriverDebts')}
      activeOpacity={0.9}
    >
      <Ionicons
        name={isBlocked ? 'lock-closed-outline' : 'wallet-outline'}
        size={20}
        color={textColor}
      />
      <Text style={[styles.bannerText, { color: textColor }]} numberOfLines={1}>
        {isBlocked
          ? `Compte bloqué (Dette vendeurs : ${debt.toLocaleString()} F) — [Régler]`
          : `Reversement vendeurs en attente : ${debt.toLocaleString()} F — [Régler]`}
      </Text>
      <Ionicons name="chevron-forward" size={16} color={textColor} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 15,
    marginTop: 10,
    borderRadius: 12,
    elevation: 4,
    shadowColor: THEME.COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
  },
  bannerPending: {
    backgroundColor: THEME.COLORS.warning,
  },
  bannerBlocked: {
    backgroundColor: THEME.COLORS.danger,
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: 'bold',
    marginHorizontal: 10,
  }
});
