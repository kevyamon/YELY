// src/hooks/useDriverLifecycle.js
// HOOK METIER - Cycle de vie chauffeur (Validation par codes de confiance & multi-courses ECO)
// CSCSM Level: Bank Grade

import { useEffect, useRef, useState } from 'react';
import { AppState, Vibration } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';

import MapService from '../services/mapService';
import socketService from '../services/socketService';
import { useCompleteRideMutation, useGetCurrentRideQuery } from '../store/api/ridesApiSlice';
import { useUpdateAvailabilityMutation } from '../store/api/usersApiSlice';
import { selectIsRefreshing, updateUserInfo } from '../store/slices/authSlice';
import { clearCurrentRide, removeActiveRide, setActiveRides, setEffectiveLocation, updateRideStatus } from '../store/slices/rideSlice';
import { showErrorToast, showSuccessToast } from '../store/slices/uiSlice';

const AUTO_COMPLETE_RADIUS_METERS = 30;
const AUTO_COMPLETE_SPEED_MS = 1.38;
const SNOOZE_DELAY_MS = 120000;

const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3;
  const p1 = lat1 * (Math.PI / 180);
  const p2 = lat2 * (Math.PI / 180);
  const dp = (lat2 - lat1) * (Math.PI / 180);
  const dl = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const useDriverLifecycle = ({
  user,
  currentRide,
  location,
  simulatedLocation,
  setSimulatedLocation,
  isDriverInZone,
  mapRef,
  errorMsg,
  isRideActive,
  isDisabled,
}) => {
  const dispatch = useDispatch();
  const isRefreshing = useSelector(selectIsRefreshing);

  const snoozeTimerRef = useRef(null);
  const isSubmittingRef = useRef(false);
  const appState = useRef(AppState.currentState);
  const previousFetchDataRef = useRef(undefined);
  const updateAvailabilityRef = useRef(null);
  const isAutoOfflineInProgressRef = useRef(false);
  const mountTimeRef = useRef(Date.now());
  const lastCompleteAttemptTimeRef = useRef(0);
  const lastOfflineAttemptTimeRef = useRef(0);

  const [currentAddress, setCurrentAddress] = useState('Recherche GPS...');
  const [isArrivalModalVisible, setIsArrivalModalVisible] = useState(false);
  const [deliveryCodeError, setDeliveryCodeError] = useState('');
  const hasAutoPromptedDeliveryRef = useRef(false);

  const [updateAvailability] = useUpdateAvailabilityMutation();
  updateAvailabilityRef.current = updateAvailability;
  const [completeRide, { isLoading: isCompletingRide }] = useCompleteRideMutation();

  const { data: fetchedRideData, isSuccess: isFetchSuccess, refetch: refetchCurrentRide } = useGetCurrentRideQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  useEffect(() => {
    if (isFetchSuccess && previousFetchDataRef.current !== fetchedRideData) {
      previousFetchDataRef.current = fetchedRideData;

      const ride = fetchedRideData?.data !== undefined ? fetchedRideData.data : fetchedRideData;
      const fetchedList =
        Array.isArray(ride?.activeRides) && ride.activeRides.length > 0
          ? ride.activeRides
          : ride && (ride._id || ride.id || ride.rideId)
          ? [{ ...ride, rideId: ride._id || ride.id || ride.rideId }]
          : [];

      if (fetchedList.length > 0) {
        dispatch(setActiveRides(fetchedList));
      } else if (currentRide) {
        dispatch(clearCurrentRide());
        setIsArrivalModalVisible(false);
      }
    }
  }, [fetchedRideData, isFetchSuccess, dispatch, currentRide]);

  useEffect(() => {
    const handleAppStateChange = (nextAppState) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        refetchCurrentRide();
      }
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, [refetchCurrentRide]);

  useEffect(() => {
    if (location) {
      dispatch(
        setEffectiveLocation({
          latitude: location.latitude,
          longitude: location.longitude,
          heading: location.heading || 0,
          speed: location.speed || 0,
        })
      );
    }
  }, [location, dispatch]);

  const [isToggling, setIsToggling] = useState(false);

  const handleToggleAvailability = async () => {
    if (isToggling || isRefreshing) return;
    setIsToggling(true);
    try {
      const nextState = !user?.isAvailable;
      await updateAvailability({ isAvailable: nextState }).unwrap();
      dispatch(updateUserInfo({ isAvailable: nextState }));
      dispatch(
        showSuccessToast({
          title: nextState ? 'En ligne' : 'Hors ligne',
          message: nextState
            ? 'Vous êtes maintenant visible pour recevoir des courses.'
            : 'Vous ne recevrez plus de demandes.',
        })
      );
    } catch (err) {
      dispatch(
        showErrorToast({
          title: 'Erreur',
          message: err?.data?.message || 'Impossible de modifier votre statut de disponibilité.',
        })
      );
    } finally {
      setIsToggling(false);
    }
  };

  useEffect(() => {
    if (location && user?.isAvailable && !isDisabled && isDriverInZone) {
      socketService.emitLocation(location);
    }
  }, [location, user?.isAvailable, isDisabled, isDriverInZone]);

  useEffect(() => {
    if (isRefreshing) return;
    if (!user?.isAvailable) return;
    if (!(isDisabled || !isDriverInZone)) return;
    if (isAutoOfflineInProgressRef.current) return;

    if (Date.now() - mountTimeRef.current < 10000) return;

    const now = Date.now();
    if (now - lastOfflineAttemptTimeRef.current < 5000) return;
    lastOfflineAttemptTimeRef.current = now;

    isAutoOfflineInProgressRef.current = true;

    const triggerAutoOffline = async () => {
      dispatch(updateUserInfo({ isAvailable: false }));

      try {
        await updateAvailabilityRef.current({ isAvailable: false }).unwrap();
        dispatch(
          showErrorToast({
            title: 'Hors zone / Hors service',
            message: !isDriverInZone
              ? 'Vous êtes sorti de la zone de service (Maféré).'
              : 'Votre accès partenaire a été désactivé.',
          })
        );
      } catch (err) {
        console.warn('[DriverLifecycle] Echec de mise hors ligne automatique', err);
      } finally {
        isAutoOfflineInProgressRef.current = false;
      }
    };

    triggerAutoOffline();
  }, [isDisabled, isDriverInZone, user?.isAvailable, dispatch, isRefreshing]);

  const lastGeocodedLocationRef = useRef(null);
  const debounceTimeoutRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    if (location) {
      let shouldFetch = false;

      if (!lastGeocodedLocationRef.current) {
        shouldFetch = true;
      } else {
        const distance = getDistance(
          location.latitude,
          location.longitude,
          lastGeocodedLocationRef.current.latitude,
          lastGeocodedLocationRef.current.longitude
        );
        if (distance > 50) {
          shouldFetch = true;
        }
      }

      if (shouldFetch) {
        if (debounceTimeoutRef.current) clearTimeout(debounceTimeoutRef.current);

        debounceTimeoutRef.current = setTimeout(async () => {
          try {
            const addr = await MapService.getAddressFromCoordinates(location.latitude, location.longitude);
            if (isMounted) {
              setCurrentAddress(addr);
              lastGeocodedLocationRef.current = location;
            }
          } catch (error) {
            if (isMounted) {
              setCurrentAddress(MapService.getFastBaseAddress(location.latitude, location.longitude));
            }
          }
        }, 1500);
      }
    } else if (errorMsg) {
      if (isMounted) {
        setCurrentAddress('Erreur de signal GPS');
      }
    }

    return () => {
      isMounted = false;
      if (debounceTimeoutRef.current) clearTimeout(debounceTimeoutRef.current);
    };
  }, [location, errorMsg]);

  const handleRefreshLocation = async () => {
    if (!location) {
      dispatch(showErrorToast({ title: 'GPS', message: 'Signal GPS introuvable.' }));
      return;
    }
    setCurrentAddress('Recherche...');
    try {
      const addr = await MapService.getAddressFromCoordinates(location.latitude, location.longitude);
      setCurrentAddress(addr);
      lastGeocodedLocationRef.current = location;
    } catch (error) {
      setCurrentAddress(MapService.getFastBaseAddress(location.latitude, location.longitude));
    }
  };

  useEffect(() => {
    if (!currentRide && !fetchedRideData) {
      isSubmittingRef.current = false;
      hasAutoPromptedDeliveryRef.current = false;
      setDeliveryCodeError('');
      setIsArrivalModalVisible(false);
      if (snoozeTimerRef.current) {
        clearTimeout(snoozeTimerRef.current);
        snoozeTimerRef.current = null;
      }
    }
  }, [currentRide, fetchedRideData]);

  useEffect(() => {
    const handlePromptArrival = ({ rideId }) => {
      const currentId = currentRide?._id || currentRide?.id || currentRide?.rideId;
      if (
        currentRide?.type === 'DELIVERY' &&
        currentId === rideId &&
        !snoozeTimerRef.current &&
        currentRide?.status === 'in_progress'
      ) {
        setIsArrivalModalVisible(true);
      }
    };

    socketService.on('prompt_arrival_confirm', handlePromptArrival);
    return () => socketService.off('prompt_arrival_confirm', handlePromptArrival);
  }, [currentRide]);

  useEffect(() => {
    if (!currentRide && !fetchedRideData) {
      if (simulatedLocation && setSimulatedLocation) {
        setSimulatedLocation(null);
      }
      setTimeout(() => {
        if (mapRef.current) mapRef.current.centerOnUser();
      }, 300);
    }
  }, [currentRide, fetchedRideData, simulatedLocation, setSimulatedLocation, mapRef]);

  const handleConfirmArrival = async (extraPayload = {}) => {
    if (isSubmittingRef.current) return;

    const now = Date.now();
    if (now - lastCompleteAttemptTimeRef.current < 5000) {
      return;
    }
    lastCompleteAttemptTimeRef.current = now;
    isSubmittingRef.current = true;

    if (!currentRide) {
      isSubmittingRef.current = false;
      return;
    }

    const rideId = currentRide._id || currentRide.id || currentRide.rideId;
    if (!rideId) {
      isSubmittingRef.current = false;
      return;
    }

    try {
      const res = await completeRide(
        currentRide.type === 'DELIVERY'
          ? {
              rideId,
              deliveryCode: extraPayload.deliveryCode,
              cashConfirmed: !!extraPayload.cashConfirmed,
            }
          : {
              rideId,
              completionCode: extraPayload.completionCode,
              cashConfirmed: !!extraPayload.cashConfirmed,
            }
      ).unwrap();

      if (currentRide.type === 'DELIVERY') {
        setDeliveryCodeError('');
        setIsArrivalModalVisible(false);
      }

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

      dispatch(
        showSuccessToast({
          title: 'Course terminée',
          message: 'Vos gains ont été crédités avec succès.',
        })
      );
    } catch (err) {
      dispatch(updateRideStatus({ rideId, status: 'in_progress' }));
      if (currentRide.type === 'DELIVERY') {
        setDeliveryCodeError(err?.data?.message || 'Code client invalide. Vérifiez les 4 chiffres.');
        setIsArrivalModalVisible(true);
      }
      isSubmittingRef.current = false;
      dispatch(
        showErrorToast({
          title: 'Erreur de clôture',
          message: err?.data?.message || 'Impossible de terminer la course. Veuillez réessayer.',
        })
      );
    }
  };

  // Invite visuelle non-bloquante à l'arrivée d'une livraison uniquement (les trajets VTC utilisent les codes explicites)
  useEffect(() => {
    if (!location || !currentRide || currentRide.type !== 'DELIVERY') return;

    const status = currentRide.status;
    const speed = location.speed || 0;

    if (status === 'in_progress' && !isSubmittingRef.current) {
      const target = currentRide.destination;
      const lat = target?.coordinates?.[1] || target?.latitude;
      const lng = target?.coordinates?.[0] || target?.longitude;

      if (lat !== undefined && lng !== undefined) {
        const distance = MapService.calculateDistance(location, {
          latitude: Number(lat),
          longitude: Number(lng),
        });

        if (distance <= AUTO_COMPLETE_RADIUS_METERS && speed <= AUTO_COMPLETE_SPEED_MS) {
          Vibration.vibrate(200);
          if (!hasAutoPromptedDeliveryRef.current && !isArrivalModalVisible) {
            hasAutoPromptedDeliveryRef.current = true;
            setIsArrivalModalVisible(true);
          }
        }
      }
    }
  }, [location, currentRide, isArrivalModalVisible]);

  const handleSnoozeArrival = () => {
    setIsArrivalModalVisible(false);
    snoozeTimerRef.current = setTimeout(() => {
      snoozeTimerRef.current = null;
      if (currentRide && currentRide.status === 'in_progress') {
        setIsArrivalModalVisible(true);
      }
    }, SNOOZE_DELAY_MS);
  };

  return {
    isAvailable: user?.isAvailable || false,
    currentAddress,
    isToggling,
    handleToggleAvailability,
    handleRefreshLocation,
    isArrivalModalVisible,
    setIsArrivalModalVisible,
    deliveryCodeError,
    setDeliveryCodeError,
    isCompletingRide,
    handleConfirmArrival,
    handleSnoozeArrival,
  };
};

export default useDriverLifecycle;
