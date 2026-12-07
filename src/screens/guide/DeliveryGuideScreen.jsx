// src/screens/guide/DeliveryGuideScreen.jsx
// PAGE GUIDE LIVRAISON & CODES DE CONFIANCE - Adaptée par rôle (Client, Vendeur, Livreur)
// CSCSM Level: Bank Grade (< 395 lignes, zéro couleur brute, zéro emoji)

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import ScreenWrapper from '../../components/ui/ScreenWrapper';
import MarketplaceDetailsHeader from '../../components/marketplace/MarketplaceDetailsHeader';
import GlassCard from '../../components/ui/GlassCard';
import { selectCurrentUser } from '../../store/slices/authSlice';
import THEME from '../../theme/theme';

const ROLE_TABS = [
  { key: 'client', label: 'Client', icon: 'person-outline' },
  { key: 'seller', label: 'Vendeur', icon: 'storefront-outline' },
  { key: 'driver', label: 'Livreur', icon: 'bicycle-outline' },
];

const GUIDE_CONTENT = {
  client: {
    subtitle: 'Comment payer et recevoir votre colis en toute sécurité',
    steps: [
      {
        icon: 'cart-outline',
        title: '1. Passez votre commande',
        text: 'Choisissez vos articles dans le marché. Le tarif de livraison est fixe à 300 FCFA partout à Maféré.',
      },
      {
        icon: 'key-outline',
        title: '2. Repérez votre Code Client (4 chiffres)',
        text: 'Un code secret à 4 chiffres apparaît directement dans le suivi de votre commande. Gardez-le pour vous.',
      },
      {
        icon: 'cash-outline',
        title: '3. Vérifiez le colis et payez en espèces',
        text: 'À l’arrivée du livreur, vérifiez vos articles puis remettez-lui le montant total affiché (articles + 300 FCFA).',
      },
      {
        icon: 'shield-checkmark-outline',
        title: '4. Donnez votre Code Client',
        text: 'Dictez votre code à 4 chiffres au livreur uniquement après avoir reçu le colis et payé. Cela confirme la livraison.',
      },
    ],
    tip: 'Si votre téléphone n’a plus de connexion internet devant la porte, notez simplement votre code à 4 chiffres : le livreur le saisit sur son téléphone.',
  },
  seller: {
    subtitle: 'Comment remettre le colis, suivre votre argent et valider le paiement',
    steps: [
      {
        icon: 'checkmark-done-outline',
        title: '1. Préparez et appelez un livreur',
        text: 'Confirmez la commande puis appuyez sur « Prêt pour livraison ». Chaque commande possède deux codes uniques bien visibles dans sa fiche.',
      },
      {
        icon: 'cube-outline',
        title: '2. Remettez le colis avec le Code de prise en charge',
        text: 'Lorsque le livreur arrive en boutique, donnez-lui le colis puis communiquez-lui le Code de prise en charge (4 chiffres) affiché sur la commande.',
      },
      {
        icon: 'notifications-outline',
        title: '3. Suivez l’argent encaissé en direct',
        text: 'Dès que le livreur livre le client avec le Code Client, vous recevez une alerte et la commande affiche quel livreur a votre argent et combien il vous doit.',
      },
      {
        icon: 'wallet-outline',
        title: '4. Encaissez votre argent avec le Code de reversement',
        text: 'Quand le livreur vient vous payer, comptez votre argent puis donnez-lui le Code de reversement (4 chiffres) de la commande. La commande passe alors à Réglé.',
      },
    ],
    tip: 'Ne donnez jamais le Code de reversement tant que le livreur ne vous a pas remis la somme exacte en main propre.',
  },
  driver: {
    subtitle: 'Les 3 codes simples pour travailler en toute confiance',
    steps: [
      {
        icon: 'storefront-outline',
        title: '1. Chez le vendeur : Code de prise en charge',
        text: 'Récupérez le colis et demandez au vendeur son Code de prise en charge (4 chiffres). Saisissez-le dans votre course pour démarrer le trajet.',
      },
      {
        icon: 'person-outline',
        title: '2. Chez le client : Paiement + Code Client',
        text: 'Remettez le colis, encaissez le montant total en espèces (articles + vos 300 FCFA), puis demandez au client son Code Client (4 chiffres) pour clôturer la livraison.',
      },
      {
        icon: 'cash-outline',
        title: '3. Votre gain et votre ardoise',
        text: 'Vous gardez directement vos 300 FCFA de livraison. Le prix des articles est enregistré dans « Mes Reversements ».',
      },
      {
        icon: 'lock-open-outline',
        title: '4. Retour chez le vendeur : Code de reversement',
        text: 'Ouvrez « Mes Reversements », remettez l’argent au vendeur, puis saisissez le Code de reversement (4 chiffres) qu’il vous donne pour effacer votre dette et rester débloqué.',
      },
    ],
    tip: 'Si vous atteignez le plafond de dette autorisé, réglez un vendeur dans « Mes Reversements » : votre compte est débloqué immédiatement après saisie du code.',
  },
};

const DeliveryGuideScreen = ({ route }) => {
  const user = useSelector(selectCurrentUser);
  const defaultRole =
    route?.params?.initialRole ||
    (['driver', 'courier'].includes(user?.role) ? 'driver' : user?.role === 'seller' ? 'seller' : 'client');

  const [selectedRole, setSelectedRole] = useState(defaultRole);
  const content = GUIDE_CONTENT[selectedRole] || GUIDE_CONTENT.client;

  return (
    <ScreenWrapper style={styles.container}>
      <MarketplaceDetailsHeader title="Guide de livraison" showCart={false} isOverlay={false} />

      <View style={styles.tabsBar}>
        {ROLE_TABS.map((tab) => {
          const isActive = selectedRole === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabButton, isActive && styles.tabButtonActive]}
              onPress={() => setSelectedRole(tab.key)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={tab.icon}
                size={16}
                color={isActive ? THEME.COLORS.textInverse : THEME.COLORS.textSecondary}
              />
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.introCard}>
          <View style={styles.introBadge}>
            <MaterialCommunityIcons name="shield-check-outline" size={24} color={THEME.COLORS.primary} />
          </View>
          <Text style={styles.introTitle}>Système de codes sécurisés</Text>
          <Text style={styles.introSubtitle}>{content.subtitle}</Text>
        </GlassCard>

        {content.steps.map((step, idx) => (
          <GlassCard key={idx} style={styles.stepCard}>
            <View style={styles.stepIconWrap}>
              <Ionicons name={step.icon} size={22} color={THEME.COLORS.primary} />
            </View>
            <View style={styles.stepBody}>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepText}>{step.text}</Text>
            </View>
          </GlassCard>
        ))}

        <View style={styles.tipBox}>
          <Ionicons name="information-circle-outline" size={22} color={THEME.COLORS.info} />
          <Text style={styles.tipText}>{content.tip}</Text>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.COLORS.background },
  tabsBar: {
    flexDirection: 'row',
    marginHorizontal: THEME.SPACING.lg,
    marginTop: THEME.SPACING.md,
    marginBottom: THEME.SPACING.sm,
    padding: 4,
    borderRadius: THEME.BORDERS.radius.lg,
    backgroundColor: THEME.COLORS.overlay,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: THEME.BORDERS.radius.md,
    gap: 6,
  },
  tabButtonActive: {
    backgroundColor: THEME.COLORS.primary,
  },
  tabText: {
    fontSize: THEME.FONTS.sizes.bodySmall,
    fontWeight: THEME.FONTS.weights.semiBold,
    color: THEME.COLORS.textSecondary,
  },
  tabTextActive: {
    color: THEME.COLORS.textInverse,
    fontWeight: THEME.FONTS.weights.bold,
  },
  scrollContent: {
    padding: THEME.SPACING.lg,
    paddingBottom: THEME.SPACING.huge,
    gap: THEME.SPACING.md,
  },
  introCard: {
    padding: THEME.SPACING.lg,
    alignItems: 'center',
  },
  introBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: THEME.COLORS.overlay,
    borderWidth: 1,
    borderColor: THEME.COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: THEME.SPACING.sm,
  },
  introTitle: {
    fontSize: THEME.FONTS.sizes.h4,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.textPrimary,
    textAlign: 'center',
  },
  introSubtitle: {
    fontSize: THEME.FONTS.sizes.bodySmall,
    color: THEME.COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 20,
  },
  stepCard: {
    flexDirection: 'row',
    padding: THEME.SPACING.lg,
    alignItems: 'flex-start',
    gap: THEME.SPACING.md,
  },
  stepIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: THEME.COLORS.overlay,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepBody: {
    flex: 1,
  },
  stepTitle: {
    fontSize: THEME.FONTS.sizes.body,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.textPrimary,
    marginBottom: 4,
  },
  stepText: {
    fontSize: THEME.FONTS.sizes.bodySmall,
    color: THEME.COLORS.textSecondary,
    lineHeight: 20,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: THEME.SPACING.lg,
    borderRadius: THEME.BORDERS.radius.lg,
    backgroundColor: `${THEME.COLORS.info}18`,
    borderWidth: 1,
    borderColor: `${THEME.COLORS.info}45`,
    gap: THEME.SPACING.sm,
  },
  tipText: {
    flex: 1,
    fontSize: THEME.FONTS.sizes.bodySmall,
    color: THEME.COLORS.textPrimary,
    lineHeight: 20,
  },
});

export default DeliveryGuideScreen;
