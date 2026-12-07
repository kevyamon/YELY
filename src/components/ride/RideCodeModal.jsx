// src/components/ride/RideCodeModal.jsx
// MODALE DE SAISIE DES CODES TRAJET CHAUFFEUR (Montée passager & Fin de course)
// CSCSM Level: Bank Grade (< 395 lignes, Sans Emojis, Sans Couleur Hex en dur)

import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import THEME from '../../theme/theme';

const RideCodeModal = ({
  visible = false,
  mode = 'boarding', // 'boarding' | 'completion'
  riderName = '',
  ridePrice = 0,
  isLoading = false,
  externalError = '',
  onClose,
  onSubmit,
}) => {
  const isDark = useColorScheme() === 'dark';
  const [code, setCode] = useState('');
  const [cashConfirmed, setCashConfirmed] = useState(false);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (visible) {
      setCode('');
      setCashConfirmed(false);
      setLocalError('');
    }
  }, [visible, mode]);

  const isBoarding = mode === 'boarding';
  const formattedPrice = Number(ridePrice || 0).toLocaleString();

  const cardBg = isDark ? THEME.PALETTE.charcoal : THEME.PALETTE.pureWhite;
  const surfaceBg = isDark ? THEME.PALETTE.richBlack : THEME.PALETTE.offWhite;
  const borderCol = isDark ? THEME.COLORS.border : THEME.PALETTE.softGray;
  const textPrimary = isDark ? THEME.PALETTE.pureWhite : THEME.PALETTE.richBlack;
  const textSecondary = isDark ? THEME.PALETTE.softGray : THEME.PALETTE.charcoal;

  const handleConfirm = () => {
    const cleanCode = code.replace(/\D/g, '').trim();
    if (cleanCode.length !== 4) {
      setLocalError('Veuillez saisir les 4 chiffres du code passager.');
      return;
    }

    if (!isBoarding && !cashConfirmed) {
      setLocalError(`Confirmez avoir encaissé ${formattedPrice} FCFA du passager.`);
      return;
    }

    setLocalError('');
    onSubmit({ code: cleanCode, cashConfirmed });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: THEME.COLORS.primary }]}>
          <View style={styles.headerRow}>
            <View style={[styles.iconCircle, { backgroundColor: surfaceBg }]}>
              <Ionicons
                name={isBoarding ? 'key-outline' : 'shield-checkmark-outline'}
                size={24}
                color={THEME.COLORS.primary}
              />
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: surfaceBg }]}
              disabled={isLoading}
            >
              <Ionicons name="close" size={20} color={textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.title, { color: textPrimary }]}>
            {isBoarding ? 'Code de montée (Passager)' : 'Code de fin de course'}
          </Text>

          <Text style={[styles.subtitle, { color: textSecondary }]}>
            {isBoarding
              ? `Demandez à ${riderName || 'votre passager'} le code à 4 chiffres affiché sur son téléphone pour confirmer qu'il est à bord et afficher la destination.`
              : `Une fois arrivé à destination, encaissez la course puis saisissez le code à 4 chiffres affiché chez ${riderName || 'le passager'}.`}
          </Text>

          {!isBoarding && (
            <>
              <View style={[styles.amountBox, { backgroundColor: surfaceBg, borderColor: borderCol }]}>
                <Text style={[styles.amountLabel, { color: textSecondary }]}>Montant à encaisser</Text>
                <Text style={styles.amountValue}>{formattedPrice} FCFA</Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.checkboxRow,
                  { backgroundColor: surfaceBg, borderColor: cashConfirmed ? THEME.COLORS.success : borderCol },
                ]}
                onPress={() => {
                  setCashConfirmed(!cashConfirmed);
                  if (localError) setLocalError('');
                }}
                activeOpacity={0.85}
              >
                <Ionicons
                  name={cashConfirmed ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={cashConfirmed ? THEME.COLORS.success : THEME.COLORS.primary}
                />
                <Text style={[styles.checkboxText, { color: textPrimary }]}>
                  Je confirme avoir reçu {formattedPrice} FCFA en espèces
                </Text>
              </TouchableOpacity>
            </>
          )}

          <Text style={[styles.inputLabel, { color: textSecondary }]}>
            {isBoarding ? 'Saisir le code de montée (4 chiffres)' : 'Saisir le code de fin de course (4 chiffres)'}
          </Text>
          <TextInput
            style={[
              styles.codeInput,
              {
                backgroundColor: surfaceBg,
                borderColor: THEME.COLORS.primary,
                color: textPrimary,
              },
            ]}
            value={code}
            onChangeText={(txt) => {
              setCode(txt.replace(/\D/g, '').slice(0, 4));
              if (localError) setLocalError('');
            }}
            keyboardType="number-pad"
            maxLength={4}
            placeholder="0000"
            placeholderTextColor={THEME.COLORS.textTertiary}
            autoFocus={true}
          />

          {localError || externalError ? (
            <Text style={styles.errorText}>{localError || externalError}</Text>
          ) : null}

          <TouchableOpacity
            style={[styles.submitBtn, isLoading && styles.disabledBtn]}
            onPress={handleConfirm}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator color={THEME.PALETTE.pureBlack} />
            ) : (
              <Text style={styles.submitBtnText}>
                {isBoarding ? "Valider et voir l'itinéraire" : 'Confirmer et terminer la course'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: THEME.COLORS.overlayDark,
    justifyContent: 'center',
    alignItems: 'center',
    padding: THEME.SPACING.lg,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: THEME.BORDERS.radius.xxl,
    padding: THEME.SPACING.xl,
    borderWidth: 1.5,
    ...THEME.SHADOWS.strong,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: THEME.SPACING.md,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: THEME.COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 19,
    fontWeight: '900',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    marginBottom: THEME.SPACING.md,
  },
  amountBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: THEME.SPACING.md,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: THEME.SPACING.sm,
  },
  amountLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  amountValue: {
    fontSize: 18,
    fontWeight: '900',
    color: THEME.COLORS.primary,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: THEME.SPACING.md,
    gap: 10,
  },
  checkboxText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 8,
  },
  codeInput: {
    borderRadius: 14,
    borderWidth: 1.5,
    paddingVertical: 14,
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 10,
    marginBottom: THEME.SPACING.md,
  },
  errorText: {
    color: THEME.COLORS.danger,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: THEME.SPACING.sm,
  },
  submitBtn: {
    backgroundColor: THEME.COLORS.primary,
    paddingVertical: 15,
    borderRadius: THEME.BORDERS.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...THEME.SHADOWS.gold,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: THEME.PALETTE.pureBlack,
    fontSize: 14,
    fontWeight: '900',
  },
});

export default RideCodeModal;
