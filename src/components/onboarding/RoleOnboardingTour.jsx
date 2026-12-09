// src/components/onboarding/RoleOnboardingTour.jsx
// TUTORIEL INTERACTIF PAR BULLES POST-INSCRIPTION (Passager, Chauffeur, Livreur, Vendeur)
// CSCSM Level: Bank Grade (< 280 lignes, Zero Couleur Brute, Zero Emoji)

import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import THEME from '../../theme/theme';

const PENDING_TOUR_KEY = '@yely_onboarding_tour_user';

export const markOnboardingTourPending = async (userId) => {
  if (!userId) return;
  try {
    await AsyncStorage.setItem(PENDING_TOUR_KEY, String(userId));
  } catch (_) {}
};

const TOUR_STEPS_BY_ROLE = {
  rider: [
    {
      title: 'Commander une course',
      body: 'Utilisez les boutons du haut pour choisir votre destination et obtenir un tarif instantané.',
      icon: 'car-sport-outline',
      position: 'top',
    },
    {
      title: 'Explorer le marché local',
      body: 'Accédez au marché depuis le haut de l’écran pour commander vos articles et repas à Maféré.',
      icon: 'bag-handle-outline',
      position: 'top',
    },
    {
      title: 'Codes et suivi en direct',
      body: 'Vos codes de validation et l’historique de vos commandes restent accessibles dans le menu latéral.',
      icon: 'key-outline',
      position: 'center',
    },
  ],
  driver: [
    {
      title: 'Passer en ligne',
      body: 'Activez votre disponibilité en bas de l’écran pour recevoir les demandes de courses et livraisons.',
      icon: 'radio-outline',
      position: 'bottom',
    },
    {
      title: 'Courses & Livraisons',
      body: 'Les trajets passagers utilisent un code d’embarquement puis de fin de course pour vous débloquer.',
      icon: 'shield-checkmark-outline',
      position: 'center',
    },
    {
      title: 'Menu & Reversements',
      body: 'Retrouvez votre abonnement, votre suivi cash vendeurs et votre profil depuis le menu en haut à droite.',
      icon: 'wallet-outline',
      position: 'top',
    },
  ],
  courier: [
    {
      title: 'Activer le radar livreur',
      body: 'Passez en ligne en bas de l’écran pour recevoir les demandes de livraisons prioritaires.',
      icon: 'bicycle-outline',
      position: 'bottom',
    },
    {
      title: 'Validation par codes',
      body: 'Saisissez le code du vendeur au retrait du colis, puis le code du client à la remise.',
      icon: 'key-outline',
      position: 'center',
    },
    {
      title: 'Suivre vos reversements',
      body: 'Ouvrez le menu en haut à droite pour consulter votre ardoise vendeurs et votre abonnement.',
      icon: 'wallet-outline',
      position: 'top',
    },
  ],
  seller: [
    {
      title: 'Positionner votre boutique',
      body: 'Vérifiez la position GPS de votre boutique pour que les livreurs arrivent directement chez vous.',
      icon: 'location-outline',
      position: 'top',
    },
    {
      title: 'Publier vos articles',
      body: 'Ajoutez vos produits avec prix et photos depuis votre tableau de bord pour commencer à vendre.',
      icon: 'storefront-outline',
      position: 'center',
    },
    {
      title: 'Remettre le code au livreur',
      body: 'Chaque commande affiche un code de prise en charge et un code de reversement à garder précieusement.',
      icon: 'shield-checkmark-outline',
      position: 'bottom',
    },
  ],
};

const triggerStepHaptic = () => {
  if (Platform.OS === 'web') return;
  try {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch (_) {}
};

const RoleOnboardingTour = ({ userId, role, blockedByModal = false }) => {
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  const steps = TOUR_STEPS_BY_ROLE[role] || TOUR_STEPS_BY_ROLE.rider;

  useEffect(() => {
    let active = true;
    const checkPendingTour = async () => {
      if (!userId || blockedByModal) return;
      try {
        const pendingId = await AsyncStorage.getItem(PENDING_TOUR_KEY);
        if (active && pendingId && String(pendingId) === String(userId)) {
          setStepIndex(0);
          setVisible(true);
          triggerStepHaptic();
        }
      } catch (_) {}
    };
    checkPendingTour();
    return () => {
      active = false;
    };
  }, [userId, blockedByModal]);

  const finishTour = async () => {
    triggerStepHaptic();
    setVisible(false);
    try {
      await AsyncStorage.removeItem(PENDING_TOUR_KEY);
    } catch (_) {}
  };

  const handleNext = () => {
    triggerStepHaptic();
    if (stepIndex < steps.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      finishTour();
    }
  };

  if (!visible || blockedByModal) return null;

  const currentStep = steps[stepIndex] || steps[0];
  const isLast = stepIndex === steps.length - 1;
  const justifyStyle =
    currentStep.position === 'top'
      ? { justifyContent: 'flex-start', paddingTop: insets.top + 96 }
      : currentStep.position === 'bottom'
      ? { justifyContent: 'flex-end', paddingBottom: insets.bottom + 115 }
      : { justifyContent: 'center' };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={[styles.backdrop, justifyStyle]}>
        <Animated.View
          key={stepIndex}
          entering={FadeIn.duration(220)}
          exiting={FadeOut.duration(150)}
          style={styles.bubbleCard}
        >
          <View style={styles.topMetaRow}>
            <View style={styles.stepPill}>
              <Text style={styles.stepPillText}>
                Étape {stepIndex + 1} sur {steps.length}
              </Text>
            </View>
            <TouchableOpacity onPress={finishTour} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={styles.skipText}>Passer</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.titleRow}>
            <View style={styles.iconCircle}>
              <Ionicons name={currentStep.icon} size={22} color={THEME.COLORS.primary} />
            </View>
            <Text style={styles.title}>{currentStep.title}</Text>
          </View>

          <Text style={styles.body}>{currentStep.body}</Text>

          <View style={styles.footerRow}>
            <View style={styles.dotsRow}>
              {steps.map((_, idx) => (
                <View
                  key={idx}
                  style={[styles.dot, idx === stepIndex && styles.dotActive]}
                />
              ))}
            </View>

            <TouchableOpacity style={styles.nextButton} onPress={handleNext} activeOpacity={0.85}>
              <Text style={styles.nextButtonText}>{isLast ? 'Terminer' : 'Suivant'}</Text>
              <Ionicons
                name={isLast ? 'checkmark' : 'arrow-forward'}
                size={16}
                color={THEME.COLORS.textInverse}
              />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: THEME.COLORS.overlayDark,
    paddingHorizontal: THEME.SPACING.lg,
  },
  bubbleCard: {
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
    backgroundColor: THEME.COLORS.glassSurface,
    borderRadius: 38,
    borderWidth: 1.5,
    borderColor: THEME.COLORS.primary,
    paddingHorizontal: 26,
    paddingVertical: 24,
    shadowColor: THEME.PALETTE.pureBlack,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 14,
  },
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: THEME.SPACING.sm,
  },
  stepPill: {
    backgroundColor: THEME.COLORS.overlay,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
    borderRadius: THEME.BORDERS.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  stepPillText: {
    color: THEME.COLORS.primary,
    fontSize: 11,
    fontWeight: THEME.FONTS.weights.bold,
  },
  skipText: {
    color: THEME.COLORS.textSecondary,
    fontSize: THEME.FONTS.sizes.caption,
    fontWeight: THEME.FONTS.weights.semiBold,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: THEME.SPACING.sm,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.COLORS.overlay,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    color: THEME.COLORS.textPrimary,
    fontSize: THEME.FONTS.sizes.h4,
    fontWeight: THEME.FONTS.weights.bold,
  },
  body: {
    color: THEME.COLORS.textSecondary,
    fontSize: THEME.FONTS.sizes.bodySmall,
    lineHeight: 20,
    marginBottom: THEME.SPACING.md,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: THEME.COLORS.glassBorder,
  },
  dotActive: {
    width: 18,
    backgroundColor: THEME.COLORS.primary,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.COLORS.primary,
    borderRadius: THEME.BORDERS.radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 6,
  },
  nextButtonText: {
    color: THEME.COLORS.textInverse,
    fontSize: THEME.FONTS.sizes.bodySmall,
    fontWeight: THEME.FONTS.weights.bold,
  },
});

export default RoleOnboardingTour;
