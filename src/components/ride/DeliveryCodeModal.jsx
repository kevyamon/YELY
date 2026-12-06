// src/components/ride/DeliveryCodeModal.jsx
// MODALE DE SAISIE EXPLICITE DES CODES LIVREUR (Prise en charge vendeur & Remise client)
// CSCSM Level: Bank Grade (< 395 lignes, zéro couleur brute, zéro emoji)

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
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import THEME from '../../theme/theme';

const DeliveryCodeModal = ({
  visible,
  mode = 'pickup', // 'pickup' | 'delivery'
  targetName = '',
  orderSummary = null,
  deliveryPriceFallback = 300,
  isLoading = false,
  externalError = '',
  onClose,
  onSubmit,
}) => {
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

  const isPickup = mode === 'pickup';
  const itemsPrice = orderSummary?.itemsPrice || 0;
  const deliveryPrice = orderSummary?.deliveryPrice || deliveryPriceFallback || 300;
  const totalPrice = orderSummary?.totalPrice || (itemsPrice + deliveryPrice);

  const handleConfirm = () => {
    const cleanCode = code.replace(/\D/g, '').trim();
    if (cleanCode.length !== 4) {
      setLocalError('Veuillez saisir les 4 chiffres du code.');
      return;
    }

    if (!isPickup && !cashConfirmed) {
      setLocalError(`Veuillez cocher la confirmation d'encaissement des ${totalPrice.toLocaleString()} FCFA.`);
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
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View style={styles.iconCircle}>
              <Ionicons
                name={isPickup ? 'cube-outline' : 'shield-checkmark-outline'}
                size={26}
                color={THEME.COLORS.primary}
              />
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} disabled={isLoading}>
              <Ionicons name="close" size={20} color={THEME.COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>
            {isPickup ? 'Code de prise en charge (Vendeur)' : 'Code de livraison (Client)'}
          </Text>

          <Text style={styles.subtitle}>
            {isPickup
              ? `Demandez au vendeur${targetName ? ` (${targetName})` : ''} le code à 4 chiffres affiché dans sa commande avant de prendre le colis.`
              : 'Encaissez le montant total en espèces, puis demandez au client son code à 4 chiffres.'}
          </Text>

          {!isPickup && (
            <View style={styles.financeCard}>
              <View style={styles.financeHeader}>
                <Text style={styles.financeLabel}>Total à encaisser du client</Text>
                <Text style={styles.financeTotal}>{totalPrice.toLocaleString()} FCFA</Text>
              </View>
              <Text style={styles.financeDetail}>
                Articles (à reverser au vendeur) : {itemsPrice.toLocaleString()} FCFA | Votre course : {deliveryPrice.toLocaleString()} FCFA
              </Text>
            </View>
          )}

          {!isPickup && (
            <TouchableOpacity
              style={[styles.checkboxRow, cashConfirmed && styles.checkboxRowActive]}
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
              <Text style={styles.checkboxText}>
                Je confirme avoir encaissé {totalPrice.toLocaleString()} FCFA du client
              </Text>
            </TouchableOpacity>
          )}

          <Text style={styles.inputLabel}>
            {isPickup ? 'Saisir le code donné par le vendeur' : 'Saisir le code donné par le client'}
          </Text>
          <TextInput
            style={styles.codeInput}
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
              <ActivityIndicator color={THEME.COLORS.textInverse} />
            ) : (
              <Text style={styles.submitBtnText}>
                {isPickup ? 'Valider et prendre la route' : 'Confirmer la livraison'}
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
    backgroundColor: THEME.COLORS.glassModal,
    borderRadius: THEME.BORDERS.radius.xxl,
    padding: THEME.SPACING.xl,
    borderWidth: 1,
    borderColor: THEME.COLORS.primary,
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
    backgroundColor: THEME.COLORS.overlay,
    borderWidth: 1,
    borderColor: THEME.COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: THEME.FONTS.sizes.h3,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.textPrimary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: THEME.FONTS.sizes.bodySmall,
    color: THEME.COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: THEME.SPACING.md,
  },
  financeCard: {
    backgroundColor: `${THEME.COLORS.primary}15`,
    borderRadius: THEME.BORDERS.radius.md,
    borderWidth: 1,
    borderColor: `${THEME.COLORS.primary}50`,
    padding: THEME.SPACING.md,
    marginBottom: THEME.SPACING.md,
  },
  financeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  financeLabel: {
    fontSize: THEME.FONTS.sizes.bodySmall,
    fontWeight: THEME.FONTS.weights.semiBold,
    color: THEME.COLORS.textPrimary,
  },
  financeTotal: {
    fontSize: THEME.FONTS.sizes.h4,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.primary,
  },
  financeDetail: {
    fontSize: THEME.FONTS.sizes.caption,
    color: THEME.COLORS.textSecondary,
    marginTop: 4,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: THEME.SPACING.md,
    borderRadius: THEME.BORDERS.radius.md,
    backgroundColor: THEME.COLORS.overlay,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
    marginBottom: THEME.SPACING.md,
    gap: 10,
  },
  checkboxRowActive: {
    borderColor: THEME.COLORS.success,
    backgroundColor: `${THEME.COLORS.success}15`,
  },
  checkboxText: {
    flex: 1,
    fontSize: THEME.FONTS.sizes.bodySmall,
    fontWeight: THEME.FONTS.weights.semiBold,
    color: THEME.COLORS.textPrimary,
  },
  inputLabel: {
    fontSize: THEME.FONTS.sizes.caption,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  codeInput: {
    backgroundColor: THEME.COLORS.glassSurface,
    borderWidth: 1.5,
    borderColor: THEME.COLORS.primary,
    borderRadius: THEME.BORDERS.radius.md,
    paddingVertical: 14,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: THEME.FONTS.weights.bold,
    letterSpacing: 12,
    color: THEME.COLORS.textPrimary,
    marginBottom: THEME.SPACING.md,
  },
  errorText: {
    color: THEME.COLORS.danger,
    fontSize: THEME.FONTS.sizes.caption,
    fontWeight: THEME.FONTS.weights.semiBold,
    marginBottom: THEME.SPACING.md,
    textAlign: 'center',
  },
  submitBtn: {
    backgroundColor: THEME.COLORS.primary,
    borderRadius: THEME.BORDERS.radius.lg,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    opacity: 0.7,
  },
  submitBtnText: {
    color: THEME.COLORS.textInverse,
    fontSize: THEME.FONTS.sizes.body,
    fontWeight: THEME.FONTS.weights.bold,
  },
});

export default DeliveryCodeModal;
