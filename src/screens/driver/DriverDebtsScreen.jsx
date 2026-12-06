// src/screens/driver/DriverDebtsScreen.jsx
// ECRAN REVERSEMENTS LIVREUR - Dettes vendeurs & Saisie du code de confirmation
// CSCSM Level: Bank Grade (< 395 lignes, zéro couleur brute, zéro emoji)

import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import ScreenWrapper from '../../components/ui/ScreenWrapper';
import MarketplaceDetailsHeader from '../../components/marketplace/MarketplaceDetailsHeader';
import GlassCard from '../../components/ui/GlassCard';
import {
  useGetMyLedgerQuery,
  useSettleLedgerWithCodeMutation,
} from '../../store/api/marketplaceApiSlice';
import { selectCurrentUser, updateUserInfo } from '../../store/slices/authSlice';
import { showErrorToast, showSuccessToast } from '../../store/slices/uiSlice';
import THEME from '../../theme/theme';

const DriverDebtsScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);

  const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'cleared'
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [settlementCode, setSettlementCode] = useState('');
  const [modalError, setModalError] = useState('');

  const { data, isLoading, isFetching, refetch } = useGetMyLedgerQuery(activeTab);
  const [settleWithCode, { isLoading: isSettling }] = useSettleLedgerWithCodeMutation();

  const entries = data?.data || [];
  const driverLedger = data?.driverLedger || user?.ledger || {};
  const currentDebt = driverLedger.currentCashDebt || 0;
  const maxDebt = driverLedger.maxCashDebt || 50000;
  const isBlocked = !!driverLedger.isBlocked;

  const openSettleModal = (entry) => {
    setSelectedEntry(entry);
    setSettlementCode('');
    setModalError('');
  };

  const handleConfirmSettlement = async () => {
    const clean = settlementCode.replace(/\D/g, '').trim();
    if (clean.length !== 4) {
      setModalError('Saisissez les 4 chiffres donnés par le vendeur.');
      return;
    }

    try {
      const res = await settleWithCode({
        id: selectedEntry._id,
        settlementCode: clean,
      }).unwrap();

      if (res?.driverLedger) {
        dispatch(updateUserInfo({ ledger: res.driverLedger }));
      }
      setSelectedEntry(null);
      dispatch(
        showSuccessToast({
          title: 'Reversement validé',
          message: 'Votre ardoise a été mise à jour avec succès.',
        })
      );
      refetch();
    } catch (err) {
      setModalError(err?.data?.message || 'Code de reversement incorrect.');
    }
  };

  const renderEntry = ({ item }) => {
    const sellerName = item.seller?.name || 'Vendeur Yély';
    const sellerPhone = item.seller?.phone;
    const shortOrderId = item.order?._id ? item.order._id.toString().slice(-6).toUpperCase() : '---';
    const isCleared = item.status === 'cleared';

    return (
      <GlassCard style={styles.entryCard}>
        <View style={styles.entryTop}>
          <View style={styles.sellerInfo}>
            <View style={styles.sellerAvatar}>
              <Ionicons name="storefront-outline" size={20} color={THEME.COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sellerName} numberOfLines={1}>{sellerName}</Text>
              <Text style={styles.orderMeta}>
                Commande #{shortOrderId} • {new Date(item.createdAt).toLocaleDateString('fr-FR')}
              </Text>
            </View>
          </View>
          <Text style={styles.amountText}>{item.amount.toLocaleString()} FCFA</Text>
        </View>

        {sellerPhone ? (
          <TouchableOpacity
            style={styles.phoneRow}
            onPress={() => Linking.openURL(`tel:${sellerPhone}`).catch(() => {})}
          >
            <Ionicons name="call-outline" size={14} color={THEME.COLORS.info} />
            <Text style={styles.phoneText}>{sellerPhone}</Text>
          </TouchableOpacity>
        ) : null}

        {isCleared ? (
          <View style={styles.clearedRow}>
            <Ionicons name="checkmark-circle-outline" size={16} color={THEME.COLORS.success} />
            <Text style={styles.clearedText}>
              Réglé {item.clearedAt ? `le ${new Date(item.clearedAt).toLocaleDateString('fr-FR')}` : ''}
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.settleBtn}
            onPress={() => openSettleModal(item)}
            activeOpacity={0.85}
          >
            <Ionicons name="key-outline" size={18} color={THEME.COLORS.textInverse} />
            <Text style={styles.settleBtnText}>Saisir le code vendeur</Text>
          </TouchableOpacity>
        )}
      </GlassCard>
    );
  };

  return (
    <ScreenWrapper style={styles.container}>
      <MarketplaceDetailsHeader title="Mes Reversements" showCart={false} isOverlay={false} />

      <View style={styles.summaryWrapper}>
        <GlassCard style={[styles.summaryCard, isBlocked && styles.summaryBlocked]}>
          <View style={styles.summaryHeader}>
            <View>
              <Text style={styles.summaryLabel}>Montant total dû aux vendeurs</Text>
              <Text style={[styles.summaryAmount, isBlocked && { color: THEME.COLORS.danger }]}>
                {currentDebt.toLocaleString()} FCFA
              </Text>
            </View>
            <TouchableOpacity
              style={styles.guidePill}
              onPress={() => navigation.navigate('DeliveryGuide', { initialRole: 'driver' })}
            >
              <Ionicons name="help-circle-outline" size={16} color={THEME.COLORS.primary} />
              <Text style={styles.guidePillText}>Guide</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.limitText}>
            Plafond maximum : {maxDebt.toLocaleString()} FCFA
            {isBlocked ? ' — Compte bloqué, réglez un vendeur pour reprendre.' : ' — Compte actif'}
          </Text>
        </GlassCard>

        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'pending' && styles.tabBtnActive]}
            onPress={() => setActiveTab('pending')}
          >
            <Text style={[styles.tabText, activeTab === 'pending' && styles.tabTextActive]}>
              À régler
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'cleared' && styles.tabBtnActive]}
            onPress={() => setActiveTab('cleared')}
          >
            <Text style={[styles.tabText, activeTab === 'cleared' && styles.tabTextActive]}>
              Historique réglé
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item._id}
          renderItem={renderEntry}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isFetching}
              onRefresh={refetch}
              tintColor={THEME.COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <MaterialCommunityIcons
                name="wallet-outline"
                size={64}
                color={THEME.COLORS.textTertiary}
              />
              <Text style={styles.emptyText}>
                {activeTab === 'pending'
                  ? 'Aucun reversement en attente.'
                  : 'Aucun versement archivé.'}
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={!!selectedEntry}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedEntry(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Confirmer le versement</Text>
            <Text style={styles.modalSubtitle}>
              Remettez {selectedEntry?.amount?.toLocaleString()} FCFA en espèces à{' '}
              {selectedEntry?.seller?.name || 'ce vendeur'}, puis saisissez le Code de reversement à 4 chiffres affiché dans sa commande.
            </Text>

            <TextInput
              style={styles.codeInput}
              value={settlementCode}
              onChangeText={(t) => {
                setSettlementCode(t.replace(/\D/g, '').slice(0, 4));
                if (modalError) setModalError('');
              }}
              keyboardType="number-pad"
              maxLength={4}
              placeholder="0000"
              placeholderTextColor={THEME.COLORS.textTertiary}
              autoFocus
            />

            {modalError ? <Text style={styles.modalError}>{modalError}</Text> : null}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setSelectedEntry(null)}
                disabled={isSettling}
              >
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={handleConfirmSettlement}
                disabled={isSettling}
              >
                {isSettling ? (
                  <ActivityIndicator color={THEME.COLORS.textInverse} />
                ) : (
                  <Text style={styles.confirmBtnText}>Valider</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.COLORS.background },
  summaryWrapper: { paddingHorizontal: THEME.SPACING.lg, paddingTop: THEME.SPACING.md },
  summaryCard: { padding: THEME.SPACING.lg, marginBottom: THEME.SPACING.md },
  summaryBlocked: { borderColor: THEME.COLORS.danger, borderWidth: 1.5 },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  summaryLabel: { fontSize: THEME.FONTS.sizes.caption, color: THEME.COLORS.textSecondary, textTransform: 'uppercase' },
  summaryAmount: { fontSize: THEME.FONTS.sizes.h1, fontWeight: THEME.FONTS.weights.bold, color: THEME.COLORS.primary, marginTop: 4 },
  limitText: { fontSize: THEME.FONTS.sizes.caption, color: THEME.COLORS.textSecondary, marginTop: 8 },
  guidePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.BORDERS.radius.pill,
    backgroundColor: `${THEME.COLORS.primary}18`,
    borderWidth: 1,
    borderColor: `${THEME.COLORS.primary}45`,
  },
  guidePillText: { fontSize: THEME.FONTS.sizes.caption, color: THEME.COLORS.primary, fontWeight: THEME.FONTS.weights.bold },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: THEME.COLORS.overlay,
    borderRadius: THEME.BORDERS.radius.md,
    padding: 4,
    marginBottom: THEME.SPACING.sm,
  },
  tabBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: THEME.BORDERS.radius.sm },
  tabBtnActive: { backgroundColor: THEME.COLORS.primary },
  tabText: { fontSize: THEME.FONTS.sizes.bodySmall, color: THEME.COLORS.textSecondary, fontWeight: THEME.FONTS.weights.semiBold },
  tabTextActive: { color: THEME.COLORS.textInverse, fontWeight: THEME.FONTS.weights.bold },
  listContent: { padding: THEME.SPACING.lg, paddingBottom: THEME.SPACING.huge, gap: THEME.SPACING.md },
  entryCard: { padding: THEME.SPACING.lg },
  entryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sellerInfo: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10, gap: 10 },
  sellerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${THEME.COLORS.primary}18`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sellerName: { fontSize: THEME.FONTS.sizes.body, fontWeight: THEME.FONTS.weights.bold, color: THEME.COLORS.textPrimary },
  orderMeta: { fontSize: THEME.FONTS.sizes.caption, color: THEME.COLORS.textTertiary, marginTop: 2 },
  amountText: { fontSize: THEME.FONTS.sizes.h4, fontWeight: THEME.FONTS.weights.bold, color: THEME.COLORS.primary },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  phoneText: { fontSize: THEME.FONTS.sizes.bodySmall, color: THEME.COLORS.info, fontWeight: THEME.FONTS.weights.semiBold },
  clearedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  clearedText: { fontSize: THEME.FONTS.sizes.bodySmall, color: THEME.COLORS.success, fontWeight: THEME.FONTS.weights.semiBold },
  settleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.COLORS.primary,
    borderRadius: THEME.BORDERS.radius.md,
    paddingVertical: 12,
    marginTop: 14,
  },
  settleBtnText: { color: THEME.COLORS.textInverse, fontWeight: THEME.FONTS.weights.bold, fontSize: THEME.FONTS.sizes.bodySmall },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { alignItems: 'center', marginTop: 60 },
  emptyText: { color: THEME.COLORS.textTertiary, marginTop: THEME.SPACING.md },
  modalBackdrop: { flex: 1, backgroundColor: THEME.COLORS.overlayDark, justifyContent: 'center', padding: THEME.SPACING.lg },
  modalCard: { backgroundColor: THEME.COLORS.glassModal, borderRadius: THEME.BORDERS.radius.xl, padding: THEME.SPACING.xl, borderWidth: 1, borderColor: THEME.COLORS.primary },
  modalTitle: { fontSize: THEME.FONTS.sizes.h3, fontWeight: THEME.FONTS.weights.bold, color: THEME.COLORS.textPrimary, marginBottom: 8 },
  modalSubtitle: { fontSize: THEME.FONTS.sizes.bodySmall, color: THEME.COLORS.textSecondary, lineHeight: 20, marginBottom: THEME.SPACING.lg },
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
  modalError: { color: THEME.COLORS.danger, fontSize: THEME.FONTS.sizes.caption, textAlign: 'center', marginBottom: THEME.SPACING.md },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: THEME.BORDERS.radius.md, backgroundColor: THEME.COLORS.overlay, alignItems: 'center' },
  cancelBtnText: { color: THEME.COLORS.textSecondary, fontWeight: THEME.FONTS.weights.bold },
  confirmBtn: { flex: 1, paddingVertical: 14, borderRadius: THEME.BORDERS.radius.md, backgroundColor: THEME.COLORS.primary, alignItems: 'center' },
  confirmBtnText: { color: THEME.COLORS.textInverse, fontWeight: THEME.FONTS.weights.bold },
});

export default DriverDebtsScreen;
