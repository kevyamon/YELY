// src/components/ride/DriverRideOverlay.jsx
// PANNEAU CHAUFFEUR - Validation par codes de confiance & Support multi-passagers ECO
// CSCSM Level: Bank Grade

import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Image,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';

import {
  useCollectPointMutation,
  useCompleteRideMutation,
  useStartRideMutation,
} from '../../store/api/ridesApiSlice';
import { selectCurrentUser, updateUserInfo } from '../../store/slices/authSlice';
import {
  removeActiveRide,
  selectActiveRide,
  selectActiveRides,
  selectCurrentRide,
  selectEffectiveLocation,
  updateRideStatus,
} from '../../store/slices/rideSlice';
import { startCall } from '../../store/slices/callSlice';
import { showErrorToast, showSuccessToast } from '../../store/slices/uiSlice';
import socketService from '../../services/socketService';
import THEME from '../../theme/theme';
import { calculateDistanceInMeters } from '../../utils/distanceUtils';
import DeliveryCheckpointsCarousel from './DeliveryCheckpointsCarousel';
import DeliveryCodeModal from './DeliveryCodeModal';
import DriverDeliveryActionBox from './DriverDeliveryActionBox';
import RideCodeModal from './RideCodeModal';
import RideRouteDisplay from './RideRouteDisplay';

const { width } = Dimensions.get('window');

const DRIVER_STATUS = {
  APPROACHING: 'approaching',
  IN_PROGRESS: 'in_progress',
};

const DriverRideOverlay = () => {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const navigation = useNavigation();

  const currentRide = useSelector(selectCurrentRide);
  const activeRides = useSelector(selectActiveRides);
  const effectiveLocation = useSelector(selectEffectiveLocation);
  const currentUser = useSelector(selectCurrentUser);

  const [localStatus, setLocalStatus] = useState(currentRide?.status);
  const [showNavModal, setShowNavModal] = useState(currentRide?.status === 'accepted');
  const [isLocked, setIsLocked] = useState(false);

  // Etat modales livraison
  const [codeModalState, setCodeModalState] = useState({
    visible: false,
    mode: 'pickup',
    sellerId: null,
    sellerName: '',
    error: '',
  });

  // Etat modale VTC (code de montee & code de fin de course)
  const [rideCodeState, setRideCodeState] = useState({
    visible: false,
    mode: 'boarding',
    error: '',
  });

  const [startRide, { isLoading: isStartingRide }] = useStartRideMutation();
  const [completeRide, { isLoading: isCompleting }] = useCompleteRideMutation();
  const [collectPoint, { isLoading: isCollectingPoint }] = useCollectPointMutation();

  const translateY = useSharedValue(300);
  const [isMinimized, setIsMinimized] = useState(false);
  const hideTimerRef = useRef(null);

  const startMinimizeTimer = () => {
    if (isLocked) return;
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setIsMinimized(true);
      translateY.value = withTiming(800, {
        duration: 600,
        easing: Easing.inOut(Easing.ease),
      });
    }, 5000);
  };

  const cancelMinimizeTimer = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const toggleMinimize = () => {
    if (isMinimized) {
      setIsMinimized(false);
      translateY.value = withTiming(0, {
        duration: 500,
        easing: Easing.out(Easing.exp),
      });
      startMinimizeTimer();
    } else {
      setIsMinimized(true);
      translateY.value = withTiming(800, {
        duration: 500,
        easing: Easing.inOut(Easing.ease),
      });
      cancelMinimizeTimer();
    }
  };

  useEffect(() => {
    translateY.value = withTiming(0, {
      duration: 500,
      easing: Easing.out(Easing.exp),
    });
    startMinimizeTimer();
    return () => cancelMinimizeTimer();
  }, [translateY]);

  useEffect(() => {
    if (currentRide?.status && currentRide.status !== localStatus) {
      setLocalStatus(currentRide.status);
      setIsMinimized(false);
      translateY.value = withTiming(0, {
        duration: 500,
        easing: Easing.out(Easing.exp),
      });
      startMinimizeTimer();
    }
  }, [currentRide?.status, localStatus, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const isOngoing = localStatus === 'in_progress';
  const isDelivery = currentRide?.type === 'DELIVERY';

  const target = isOngoing ? currentRide?.destination : currentRide?.origin;
  const targetLat = target?.coordinates?.[1] || target?.latitude;
  const targetLng = target?.coordinates?.[0] || target?.longitude;

  const distanceToTarget = useMemo(() => {
    if (!currentRide) return Infinity;
    return calculateDistanceInMeters(
      effectiveLocation?.latitude,
      effectiveLocation?.longitude,
      targetLat,
      targetLng
    );
  }, [currentRide, effectiveLocation, targetLat, targetLng]);

  const activeCollectionPoint = useMemo(() => {
    if (!isDelivery || isOngoing) return null;
    return currentRide?.collectionPoints?.find((p) => !p.isCollected) || null;
  }, [isDelivery, isOngoing, currentRide?.collectionPoints]);

  const contactTarget = useMemo(() => {
    if (activeCollectionPoint && activeCollectionPoint.seller) {
      const sellerObj = activeCollectionPoint.seller;
      return {
        id: sellerObj._id || sellerObj.id || sellerObj,
        name: sellerObj.name || 'Vendeur Yely',
        avatar: sellerObj.profilePicture || '',
        phone: sellerObj.phone || 'Masqué',
        subtitle: 'Vendeur (Point de collecte)',
        isSeller: true,
      };
    }
    return {
      id: currentRide?.rider?._id || currentRide?.rider || currentRide?.riderId,
      name: currentRide?.riderName || 'Client Yely',
      avatar: currentRide?.riderProfilePicture || '',
      phone: currentRide?.riderPhone || 'Masqué',
      subtitle: isDelivery ? 'Client destinataire' : 'Passager',
      isSeller: false,
    };
  }, [activeCollectionPoint, currentRide, isDelivery]);

  if (!currentRide) return null;

  const rideId = currentRide._id || currentRide.id || currentRide.rideId;
  const driverStage = isOngoing ? DRIVER_STATUS.IN_PROGRESS : DRIVER_STATUS.APPROACHING;
  const distanceLabel =
    distanceToTarget !== Infinity
      ? isOngoing
        ? `Destination à ~${Math.round(distanceToTarget)} m`
        : `Point de rencontre à ~${Math.round(distanceToTarget)} m`
      : null;

  const handleCallTarget = () => {
    if (!contactTarget.id) {
      dispatch(showErrorToast({ title: 'Erreur', message: "Contact introuvable pour l'appel." }));
      return;
    }

    const payload = {
      targetUserId: contactTarget.id.toString(),
      targetName: contactTarget.name,
      targetAvatar: contactTarget.avatar,
      targetPhone: contactTarget.phone,
    };

    socketService.emit('voice_call_request', {
      targetUserId: payload.targetUserId,
      callerName: currentUser?.name || (isDelivery ? 'Livreur Yely' : 'Chauffeur Yely'),
      callerAvatar: currentUser?.profilePicture || '',
      callerPhone: currentUser?.phone || 'Masqué',
      rideId,
    });

    dispatch(startCall(payload));
  };

  const handleOpenGPS = (forcedCoords = null) => {
    const lat = forcedCoords ? forcedCoords.lat : targetLat;
    const lng = forcedCoords ? forcedCoords.lng : targetLng;

    if (!lat || !lng) {
      dispatch(showErrorToast({ title: 'Erreur', message: 'Destination introuvable.' }));
      return;
    }

    const url = Platform.select({
      ios: `http://maps.apple.com/?daddr=${lat},${lng}&dirflg=d`,
      android: `google.navigation:q=${lat},${lng}&mode=d`,
    });

    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`);
    });
  };

  // Soumission des codes VTC (Montee & Fin de course)
  const handleRideCodeSubmit = async ({ code, cashConfirmed }) => {
    if (rideCodeState.mode === 'boarding') {
      if (isStartingRide) return;
      try {
        await startRide({ rideId, pickupCode: code }).unwrap();
        setRideCodeState({ visible: false, mode: 'boarding', error: '' });
        dispatch(updateRideStatus({ rideId, status: 'in_progress', startedAt: Date.now() }));
        dispatch(
          showSuccessToast({
            title: 'Passager à bord',
            message: "Code validé ! L'itinéraire vers la destination est affiché.",
          })
        );
      } catch (err) {
        setRideCodeState((prev) => ({
          ...prev,
          error: err?.data?.message || 'Code de montée invalide. Vérifiez les 4 chiffres.',
        }));
      }
      return;
    }

    if (isCompleting) return;
    try {
      const res = await completeRide({ rideId, completionCode: code, cashConfirmed }).unwrap();
      setRideCodeState({ visible: false, mode: 'completion', error: '' });
      dispatch(removeActiveRide(rideId));
      if (res.data && res.data.stats) {
        dispatch(
          updateUserInfo({
            totalRides: res.data.stats.totalRides,
            totalEarnings: res.data.stats.totalEarnings,
            rating: res.data.stats.rating,
          })
        );
      }
      dispatch(showSuccessToast({ title: 'Course terminée', message: 'Code validé et gains crédités.' }));
    } catch (err) {
      setRideCodeState((prev) => ({
        ...prev,
        error: err?.data?.message || 'Code de fin de course invalide. Vérifiez les 4 chiffres.',
      }));
    }
  };

  const handleCollectPoint = (sellerId, sellerName = '') => {
    setCodeModalState({
      visible: true,
      mode: 'pickup',
      sellerId,
      sellerName,
      error: '',
    });
  };

  const handleCodeModalSubmit = async ({ code, cashConfirmed }) => {
    if (codeModalState.mode === 'pickup') {
      try {
        await collectPoint({
          rideId,
          sellerId: codeModalState.sellerId,
          pickupCode: code,
        }).unwrap();
        setCodeModalState({ visible: false, mode: 'pickup', sellerId: null, sellerName: '', error: '' });
        dispatch(showSuccessToast({ title: 'Colis récupéré', message: 'Code validé ! En route vers le client.' }));
      } catch (err) {
        setCodeModalState((prev) => ({
          ...prev,
          error: err?.data?.message || 'Code de prise en charge invalide.',
        }));
      }
      return;
    }

    if (isCompleting) return;
    try {
      const res = await completeRide({ rideId, deliveryCode: code, cashConfirmed }).unwrap();
      setCodeModalState({ visible: false, mode: 'delivery', sellerId: null, sellerName: '', error: '' });
      dispatch(removeActiveRide(rideId));
      if (res.data && res.data.stats) {
        dispatch(
          updateUserInfo({
            totalRides: res.data.stats.totalRides,
            totalEarnings: res.data.stats.totalEarnings,
            rating: res.data.stats.rating,
          })
        );
      }
      dispatch(showSuccessToast({ title: 'Livraison confirmée', message: 'Code client validé et gains crédités.' }));
    } catch (err) {
      setCodeModalState((prev) => ({
        ...prev,
        error: err?.data?.message || 'Code client invalide. Vérifiez les 4 chiffres.',
      }));
    }
  };

  return (
    <>
      <Modal visible={showNavModal} transparent={true} animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconContainer}>
              <Ionicons name="checkmark-circle" size={50} color={THEME.COLORS.success} />
            </View>

            <Text style={styles.modalTitle}>Course acceptée</Text>
            <Text style={styles.modalSubtitle}>
              Le client vous attend au point de rendez-vous. Voulez-vous lancer le GPS externe ?
            </Text>

            <TouchableOpacity style={styles.modalGpsButton} onPress={() => setShowNavModal(false)}>
              <Text style={styles.modalGpsButtonText}>Continuer</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalDismissButton}
              onPress={() => {
                setShowNavModal(false);
                handleOpenGPS();
              }}
            >
              <Ionicons name="navigate" size={16} color={THEME.COLORS.champagneGold} style={{ marginRight: 6 }} />
              <Text style={styles.modalDismissText}>Lancer le GPS externe</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <DeliveryCodeModal
        visible={codeModalState.visible}
        mode={codeModalState.mode}
        targetName={codeModalState.sellerName || contactTarget?.name}
        orderSummary={currentRide?.orderSummary}
        deliveryPriceFallback={currentRide?.deliveryPrice || currentRide?.price}
        isLoading={isCollectingPoint || isCompleting}
        externalError={codeModalState.error}
        onClose={() => setCodeModalState((prev) => ({ ...prev, visible: false, error: '' }))}
        onSubmit={handleCodeModalSubmit}
      />

      <RideCodeModal
        visible={rideCodeState.visible}
        mode={rideCodeState.mode}
        riderName={contactTarget?.name}
        ridePrice={currentRide?.proposedPrice || currentRide?.price}
        isLoading={isStartingRide || isCompleting}
        externalError={rideCodeState.error}
        onClose={() => setRideCodeState((prev) => ({ ...prev, visible: false, error: '' }))}
        onSubmit={handleRideCodeSubmit}
      />

      <Animated.View style={[styles.container, { paddingBottom: insets.bottom + 10 }, animatedStyle]} onTouchStart={startMinimizeTimer}>
        <View style={styles.dragHandleWrapper}>
          <TouchableOpacity style={styles.dragHandleContainer} onPress={toggleMinimize} activeOpacity={0.7}>
            <View style={styles.dragHandle} />
            <Ionicons name="chevron-down" size={16} color={THEME.COLORS.textSecondary} style={styles.dragIcon} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.lockButton, isLocked && styles.lockButtonActive]}
            onPress={() => {
              const nextLocked = !isLocked;
              setIsLocked(nextLocked);
              if (nextLocked) cancelMinimizeTimer();
              else startMinimizeTimer();
            }}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isLocked ? 'lock-closed' : 'lock-open-outline'}
              size={12}
              color={isLocked ? THEME.PALETTE.pureBlack : THEME.COLORS.champagneGold}
            />
            <Text style={[styles.lockButtonText, isLocked && styles.lockButtonTextActive]}>
              {isLocked ? 'Verrouillé' : 'Épingler'}
            </Text>
          </TouchableOpacity>
        </View>

        {activeRides.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.poolingBar}
          >
            {activeRides.map((r, idx) => {
              const rId = String(r._id || r.id || r.rideId || idx);
              const isSelected = rId === String(rideId);
              const firstName = (r.riderName || `Passager ${idx + 1}`).split(' ')[0];
              const stageTag = r.status === 'in_progress' ? 'À bord' : 'Code montée';
              return (
                <TouchableOpacity
                  key={rId}
                  style={[styles.poolingPill, isSelected && styles.poolingPillActive]}
                  onPress={() => dispatch(selectActiveRide(rId))}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.poolingPillTitle, isSelected && styles.poolingPillTextActive]}>
                    {firstName} • {r.proposedPrice || r.price} F
                  </Text>
                  <Text style={[styles.poolingPillSub, isSelected && styles.poolingPillTextActive]}>
                    {stageTag}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.statusHeaderContainer}>
          <View style={styles.statusBanner}>
            <View style={styles.statusIndicator}>
              <View style={[styles.dot, driverStage === DRIVER_STATUS.IN_PROGRESS && styles.dotOngoing]} />
            </View>
            <Text style={styles.statusText}>
              {isOngoing
                ? isDelivery
                  ? 'Livraison Client'
                  : 'Direction Destination'
                : isDelivery
                ? 'Récupérez le colis'
                : 'Rejoignez le passager'}
            </Text>
          </View>
          {distanceLabel ? <Text style={styles.statusSubtitle}>{distanceLabel}</Text> : null}
        </View>

        <View style={styles.riderInfoCard}>
          <View style={styles.avatarPlaceholder}>
            {contactTarget.avatar ? (
              <Image source={{ uri: contactTarget.avatar }} style={styles.avatarImage} />
            ) : (
              <Ionicons
                name={contactTarget.isSeller ? 'storefront' : 'person'}
                size={30}
                color={THEME.COLORS.champagneGold}
              />
            )}
          </View>

          <View style={styles.riderDetails}>
            <Text style={styles.riderName}>{contactTarget.name}</Text>
            <View style={styles.ratingBadge}>
              <Ionicons
                name={contactTarget.isSeller ? 'cube' : 'person-circle-outline'}
                size={13}
                color={THEME.COLORS.champagneGold}
              />
              <Text style={styles.ratingText}>{contactTarget.subtitle}</Text>
            </View>
          </View>

          <View style={styles.topActionsGroup}>
            <TouchableOpacity style={styles.callButton} onPress={handleCallTarget}>
              <Ionicons name="call" size={22} color={THEME.PALETTE.pureWhite} />
            </TouchableOpacity>
          </View>
        </View>

        {isDelivery && (
          <DriverDeliveryActionBox
            orderSummary={currentRide.orderSummary}
            deliveryPriceFallback={currentRide.deliveryPrice || currentRide.price}
            isOngoing={isOngoing}
            onOpenDeliveryCode={() =>
              setCodeModalState({ visible: true, mode: 'delivery', sellerId: null, sellerName: '', error: '' })
            }
            onOpenGuide={() => navigation.navigate('DeliveryGuide', { initialRole: 'driver' })}
          />
        )}

        {isDelivery && !isOngoing && (
          <DeliveryCheckpointsCarousel
            collectionPoints={currentRide.collectionPoints}
            onCollectPoint={handleCollectPoint}
            isCollectingPoint={isCollectingPoint}
            onOpenGPS={handleOpenGPS}
          />
        )}

        <RideRouteDisplay
          originAddress={currentRide.origin?.address}
          destinationAddress={currentRide.destination?.address}
          showDestination={isOngoing}
          variant="driver"
        />

        <View style={styles.actionsWrapper}>
          {!isDelivery && (
            <TouchableOpacity
              style={styles.primaryCodeButton}
              onPress={() =>
                setRideCodeState({
                  visible: true,
                  mode: isOngoing ? 'completion' : 'boarding',
                  error: '',
                })
              }
              activeOpacity={0.85}
            >
              <Ionicons
                name={isOngoing ? 'shield-checkmark-outline' : 'key-outline'}
                size={20}
                color={THEME.PALETTE.pureBlack}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.primaryCodeButtonText}>
                {isOngoing
                  ? 'Terminer — Saisir le code passager'
                  : 'Passager à bord — Saisir le code'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.secondaryGpsButton} onPress={() => handleOpenGPS(null)}>
            <Ionicons name="map" size={18} color={THEME.COLORS.textSecondary} />
            <Text style={styles.secondaryGpsText}>Ouvrir GPS Externe</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.priceDisplayWrapper}>
          <View style={styles.priceLeftCol}>
            <Text style={styles.priceLabel}>
              {isDelivery ? 'Gain Total Livraison' : 'Montant de la course'}
            </Text>
            {isDelivery && (
              <Text style={styles.priceSubLabel}>Tous points de collecte inclus</Text>
            )}
          </View>
          <Text style={styles.priceValue}>
            {currentRide.deliveryPrice || currentRide.proposedPrice || currentRide.price} FCFA
          </Text>
        </View>
      </Animated.View>

      {isMinimized && (
        <View style={styles.floatingArrowContainer} pointerEvents="box-none">
          <TouchableOpacity style={styles.floatingArrowButton} onPress={toggleMinimize} activeOpacity={0.85}>
            <Ionicons name="chevron-up" size={24} color={THEME.PALETTE.pureBlack} />
          </TouchableOpacity>
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: { flex: 1, backgroundColor: THEME.COLORS.overlayDark, justifyContent: 'center', alignItems: 'center', padding: THEME.SPACING.lg },
  modalCard: { width: '100%', backgroundColor: THEME.COLORS.background, borderRadius: 24, padding: THEME.SPACING.xl, alignItems: 'center', elevation: 15 },
  modalIconContainer: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(46, 204, 113, 0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: THEME.SPACING.md },
  modalTitle: { fontSize: 22, fontWeight: '900', color: THEME.COLORS.textPrimary, marginBottom: 8 },
  modalSubtitle: { fontSize: 14, color: THEME.COLORS.textSecondary, textAlign: 'center', marginBottom: THEME.SPACING.xl, lineHeight: 20 },
  modalGpsButton: { flexDirection: 'row', backgroundColor: THEME.COLORS.champagneGold, width: '100%', paddingVertical: 16, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginBottom: THEME.SPACING.md, elevation: 4 },
  modalGpsButtonText: { color: THEME.PALETTE.pureBlack, fontWeight: '900', fontSize: 16 },
  modalDismissButton: { flexDirection: 'row', paddingVertical: 12, width: '100%', alignItems: 'center', justifyContent: 'center' },
  modalDismissText: { color: THEME.COLORS.champagneGold, fontWeight: 'bold', fontSize: 15 },
  container: { position: 'absolute', bottom: 0, width: width, backgroundColor: THEME.COLORS.background, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: THEME.SPACING.lg, paddingTop: THEME.SPACING.md, borderWidth: 1, borderColor: THEME.COLORS.border, elevation: 20, zIndex: 10 },
  poolingBar: { gap: 8, paddingBottom: 10 },
  poolingPill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: THEME.COLORS.glassSurface, borderWidth: 1, borderColor: THEME.COLORS.border },
  poolingPillActive: { backgroundColor: THEME.COLORS.champagneGold, borderColor: THEME.COLORS.champagneGold },
  poolingPillTitle: { fontSize: 12, fontWeight: '800', color: THEME.COLORS.textPrimary },
  poolingPillSub: { fontSize: 10, fontWeight: '700', color: THEME.COLORS.textSecondary },
  poolingPillTextActive: { color: THEME.PALETTE.pureBlack },
  statusBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  statusHeaderContainer: { alignItems: 'center', marginBottom: THEME.SPACING.md },
  statusSubtitle: { fontSize: 12, color: THEME.COLORS.champagneGold, fontWeight: 'bold', marginTop: 2, textAlign: 'center' },
  statusIndicator: { width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(212, 175, 55, 0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: THEME.COLORS.champagneGold },
  dotOngoing: { backgroundColor: THEME.COLORS.success },
  statusText: { fontSize: 16, fontWeight: '800', color: THEME.COLORS.textPrimary },
  riderInfoCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: THEME.COLORS.glassSurface, padding: THEME.SPACING.md, borderRadius: 20, borderWidth: 1, borderColor: THEME.COLORS.border, marginBottom: THEME.SPACING.md },
  avatarPlaceholder: { width: 56, height: 56, borderRadius: 28, backgroundColor: THEME.COLORS.glassDark, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: THEME.COLORS.champagneGold, overflow: 'hidden' },
  avatarImage: { width: '100%', height: '100%', borderRadius: 28 },
  riderDetails: { flex: 1, marginLeft: THEME.SPACING.md },
  riderName: { fontSize: 17, fontWeight: 'bold', color: THEME.COLORS.textPrimary, marginBottom: 4 },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 12, color: THEME.COLORS.textSecondary, fontWeight: '600' },
  topActionsGroup: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  callButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: THEME.COLORS.success, justifyContent: 'center', alignItems: 'center' },
  actionsWrapper: { gap: THEME.SPACING.sm, marginTop: THEME.SPACING.xs },
  primaryCodeButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: THEME.COLORS.champagneGold, paddingVertical: 14, borderRadius: 24, ...THEME.SHADOWS.gold },
  primaryCodeButtonText: { color: THEME.PALETTE.pureBlack, fontWeight: '900', fontSize: 14 },
  secondaryGpsButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: 20, backgroundColor: THEME.COLORS.glassSurface, borderWidth: 1, borderColor: THEME.COLORS.border },
  secondaryGpsText: { color: THEME.COLORS.textSecondary, fontWeight: 'bold', marginLeft: 8, fontSize: 13 },
  dragHandleWrapper: { width: '100%', height: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', position: 'relative', marginTop: -4, marginBottom: THEME.SPACING.xs },
  dragHandleContainer: { width: '70%', height: 28, alignItems: 'center', justifyContent: 'center' },
  lockButton: { position: 'absolute', right: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(212, 175, 55, 0.1)', borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.3)', borderRadius: 12, paddingVertical: 4, paddingHorizontal: 8, gap: 4 },
  lockButtonActive: { backgroundColor: THEME.COLORS.champagneGold, borderColor: THEME.COLORS.champagneGold },
  lockButtonText: { fontSize: 10, fontWeight: '800', color: THEME.COLORS.champagneGold, textTransform: 'uppercase' },
  lockButtonTextActive: { color: THEME.PALETTE.pureBlack },
  dragHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: THEME.COLORS.border, marginBottom: 4 },
  dragIcon: { marginTop: -2 },
  floatingArrowContainer: { position: 'absolute', bottom: 24, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', zIndex: 99 },
  floatingArrowButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: THEME.COLORS.champagneGold, justifyContent: 'center', alignItems: 'center', elevation: 10, shadowColor: THEME.COLORS.champagneGold, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6, borderWidth: 1, borderColor: THEME.COLORS.border },
  priceDisplayWrapper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: THEME.SPACING.md, borderTopWidth: 1, borderTopColor: THEME.COLORS.border, marginTop: THEME.SPACING.sm },
  priceLeftCol: { flex: 1 },
  priceLabel: { fontSize: 13, color: THEME.COLORS.textPrimary, fontWeight: '800', textTransform: 'uppercase' },
  priceSubLabel: { fontSize: 11, color: THEME.COLORS.textSecondary, fontWeight: '600', marginTop: 2 },
  priceValue: { fontSize: 26, fontWeight: '950', color: THEME.COLORS.champagneGold },
});

export default DriverRideOverlay;
