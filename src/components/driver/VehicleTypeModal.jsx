// src/components/driver/VehicleTypeModal.jsx
// MODALE OBLIGATOIRE DE CHOIX DE VÉHICULE CHAUFFEUR (TVS 4 places / Apsonic 6 places)
// CSCSM Level: Bank Grade (< 395 lignes, Sans Emojis, Sans Couleur Hex en dur)

import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { useDispatch } from 'react-redux';
import { useUpdateUserProfileMutation } from '../../store/api/usersApiSlice';
import { updateUserInfo } from '../../store/slices/authSlice';
import { showErrorToast, showSuccessToast } from '../../store/slices/uiSlice';
import THEME from '../../theme/theme';

const TVS_IMAGE =
  'https://res.cloudinary.com/dskdkrwhq/image/upload/v1782412187/dbfe2987-242f-4055-9e4d-2bff6b35adce.png';
const APSONIC_IMAGE =
  'https://res.cloudinary.com/dskdkrwhq/image/upload/v1782412162/54ef1daa-dd2e-48ad-8046-261a4753da1c.png';

const VEHICLE_OPTIONS = [
  {
    type: 'tvs',
    model: 'TVS',
    title: 'TVS — 4 places',
    subtitle: 'Courses Éco (1 à 4 places), VIP solo et Livraisons',
    image: TVS_IMAGE,
  },
  {
    type: 'apsonic',
    model: 'Apsonic',
    title: 'Apsonic — 6 places',
    subtitle: 'Courses Éco (jusqu’à 6 places) et Livraisons',
    image: APSONIC_IMAGE,
  },
];

const VehicleTypeModal = ({ visible = false, user = null }) => {
  const dispatch = useDispatch();
  const isDark = useColorScheme() === 'dark';
  const [selectedType, setSelectedType] = useState(null);
  const [updateUserProfile, { isLoading: isSaving }] = useUpdateUserProfileMutation();

  if (!visible) return null;

  const cardBg = isDark ? THEME.PALETTE.charcoal : THEME.PALETTE.pureWhite;
  const optionBg = isDark ? THEME.PALETTE.richBlack : THEME.PALETTE.offWhite;
  const borderCol = isDark ? THEME.COLORS.border : THEME.PALETTE.softGray;
  const textPrimary = isDark ? THEME.PALETTE.pureWhite : THEME.PALETTE.richBlack;
  const textSecondary = isDark ? THEME.PALETTE.softGray : THEME.PALETTE.charcoal;

  const handleConfirm = async () => {
    if (!selectedType || isSaving) return;

    const chosen = VEHICLE_OPTIONS.find((opt) => opt.type === selectedType);
    if (!chosen) return;

    try {
      const res = await updateUserProfile({
        vehicle: {
          type: chosen.type,
          model: chosen.model,
        },
      }).unwrap();

      if (res?.data) {
        dispatch(updateUserInfo(res.data));
      } else {
        dispatch(
          updateUserInfo({
            vehicle: {
              ...(user?.vehicle || {}),
              type: chosen.type,
              model: chosen.model,
            },
          })
        );
      }

      dispatch(
        showSuccessToast({
          title: 'Véhicule enregistré',
          message: `${chosen.title} associé à votre profil chauffeur.`,
        })
      );
    } catch (err) {
      dispatch(
        showErrorToast({
          title: 'Erreur',
          message: err?.data?.message || "Impossible d'enregistrer votre type de véhicule.",
        })
      );
    }
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {}}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <View style={styles.iconCircle}>
            <Ionicons name="car-sport-outline" size={30} color={THEME.COLORS.champagneGold} />
          </View>

          <Text style={[styles.title, { color: textPrimary }]}>
            Quel est votre véhicule ?
          </Text>
          <Text style={[styles.description, { color: textSecondary }]}>
            Sélectionnez votre engin pour recevoir uniquement les courses et livraisons adaptées à votre capacité.
          </Text>

          <View style={styles.optionsList}>
            {VEHICLE_OPTIONS.map((option) => {
              const isSelected = selectedType === option.type;
              return (
                <TouchableOpacity
                  key={option.type}
                  style={[
                    styles.optionCard,
                    { backgroundColor: optionBg, borderColor: borderCol },
                    isSelected && styles.optionCardSelected,
                  ]}
                  onPress={() => setSelectedType(option.type)}
                  disabled={isSaving}
                  activeOpacity={0.85}
                >
                  <Image source={{ uri: option.image }} style={styles.optionImage} resizeMode="contain" />
                  <View style={styles.optionTexts}>
                    <Text style={[styles.optionTitle, { color: textPrimary }, isSelected && styles.optionTitleSelected]}>
                      {option.title}
                    </Text>
                    <Text style={[styles.optionSub, { color: textSecondary }]}>
                      {option.subtitle}
                    </Text>
                  </View>
                  <Ionicons
                    name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                    size={24}
                    color={isSelected ? THEME.COLORS.champagneGold : THEME.COLORS.textTertiary}
                  />
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[styles.confirmButton, (!selectedType || isSaving) && styles.confirmButtonDisabled]}
            onPress={handleConfirm}
            disabled={!selectedType || isSaving}
            activeOpacity={0.85}
          >
            {isSaving ? (
              <ActivityIndicator color={THEME.PALETTE.pureBlack} />
            ) : (
              <Text style={styles.confirmButtonText}>CONFIRMER MON VÉHICULE</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: THEME.COLORS.overlayDark,
    justifyContent: 'center',
    alignItems: 'center',
    padding: THEME.SPACING.lg,
    zIndex: 9999,
  },
  card: {
    width: '100%',
    maxWidth: 390,
    borderRadius: 24,
    borderWidth: 1.5,
    padding: THEME.SPACING.xl,
    alignItems: 'center',
    ...THEME.SHADOWS.strong,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    borderColor: THEME.COLORS.champagneGold,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: THEME.SPACING.md,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: THEME.SPACING.xs,
  },
  description: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: THEME.SPACING.lg,
  },
  optionsList: {
    width: '100%',
    gap: 12,
    marginBottom: THEME.SPACING.lg,
  },
  optionCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: THEME.SPACING.md,
    borderRadius: 16,
    borderWidth: 1.5,
    gap: 12,
  },
  optionCardSelected: {
    borderColor: THEME.COLORS.champagneGold,
    borderWidth: 2,
  },
  optionImage: {
    width: 58,
    height: 44,
  },
  optionTexts: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 2,
  },
  optionTitleSelected: {
    color: THEME.COLORS.champagneGold,
  },
  optionSub: {
    fontSize: 12,
    lineHeight: 16,
  },
  confirmButton: {
    width: '100%',
    backgroundColor: THEME.COLORS.primary,
    paddingVertical: 15,
    borderRadius: THEME.BORDERS.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...THEME.SHADOWS.gold,
  },
  confirmButtonDisabled: {
    opacity: 0.45,
  },
  confirmButtonText: {
    color: THEME.PALETTE.pureBlack,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
});

export default VehicleTypeModal;
