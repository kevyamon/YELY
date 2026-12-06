// src/components/map/MapCard.web.jsx
// COMPOSANT ORCHESTRATEUR CARTE WEB - OpenStreetMap Officiel (100% Gratuit, Zéro Filigrane)
// CSCSM Level: Bank Grade (Modularisé < 325 lignes, Sans Emojis)

import { Ionicons } from '@expo/vector-icons';
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { Animated, StyleSheet, TouchableOpacity, View } from 'react-native';

import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, useMapEvents } from 'react-leaflet';

import usePoiSocketEvents from '../../hooks/usePoiSocketEvents';
import useRouteManager from '../../hooks/useRouteManager';
import { useGetAllPOIsQuery } from '../../store/api/poiApiSlice';
import THEME from '../../theme/theme';
import { MAFERE_CENTER } from '../../utils/mafereZone';
import UniversalIcon from '../ui/UniversalIcon';
import {
  MapAutoFitter,
  createPoiIcon,
  defaultIcon,
  destinationIcon,
  driverIcon,
  pickupIcon,
  resolvePoiCollisions,
  userIcon
} from './markers/WebMarkers';

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const MapInteractionTracker = ({ onInteract, onPress, onLongPress }) => {
  useMapEvents({
    dragstart: onInteract,
    zoomstart: onInteract,
    mousedown: onInteract,
    touchstart: onInteract,
    click: (e) => {
      if (onPress && e.latlng) {
        onPress({ latitude: e.latlng.lat, longitude: e.latlng.lng });
      }
    },
    contextmenu: (e) => {
      if (onLongPress && e.latlng) {
        onLongPress({ latitude: e.latlng.lat, longitude: e.latlng.lng });
      }
    }
  });
  return null;
};

const MapEventsHandler = ({ onZoomChange }) => {
  const map = useMapEvents({
    zoomend: () => {
      onZoomChange(map.getZoom());
    }
  });
  return null;
};

const MapCard = forwardRef(({
  location,
  driverLocation,
  markers = [],
  isDriver = false,
  rideStatus = null, 
  showUserMarker = true,
  showRecenterButton = true,
  mapTopPadding = 140,
  mapBottomPadding = 240,
  onMapReady,
  onPress,
  onMarkerPress,
  onLongPress,
  hidePOIs = false,
  showAllPois = false,
  style,
}, ref) => {
  const mapInstanceRef = useRef(null);
  const [isUserInteracting, setIsUserInteracting] = useState(false);
  const interactionTimeout = useRef(null);

  const buttonOpacity = useRef(new Animated.Value(1)).current;
  const [isButtonActive, setIsButtonActive] = useState(true);
  const buttonSleepTimeout = useRef(null);
  const [currentZoom, setCurrentZoom] = useState(15);

  useEffect(() => {
    if (typeof document !== 'undefined' && !document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
  }, []);

  const wakeUpButton = () => {
    setIsButtonActive(true);
    Animated.timing(buttonOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: false, 
    }).start();

    clearTimeout(buttonSleepTimeout.current);
    buttonSleepTimeout.current = setTimeout(() => {
      Animated.timing(buttonOpacity, {
        toValue: 0,
        duration: 500,
        useNativeDriver: false, 
      }).start(() => setIsButtonActive(false));
    }, 10000); 
  };

  useEffect(() => {
    wakeUpButton();
    return () => clearTimeout(buttonSleepTimeout.current);
  }, []);

  // Synchronisation Continue : visibleRoutePoints pour le tracé et le cadrage dynamique
  const { visibleRoutePoints } = useRouteManager(location, driverLocation, markers);

  usePoiSocketEvents();
  const { data: poiResponse } = useGetAllPOIsQuery(undefined, { skip: hidePOIs });
  const mapPOIs = hidePOIs ? [] : (poiResponse?.data || []);

  const isOngoingRide = rideStatus === 'in_progress' || rideStatus === 'ongoing';
  const destMarker = markers.find((m) => m.type === 'destination');
  const isDestMode = !isOngoingRide && !isDriver && !!destMarker;

  const handleMapInteraction = () => {
    wakeUpButton();
    setIsUserInteracting(true);
    clearTimeout(interactionTimeout.current);
    interactionTimeout.current = setTimeout(() => {
      setIsUserInteracting(false);
    }, 2500); 
  };

  const handleRecenter = () => {
    wakeUpButton();
    setIsUserInteracting(false); 
    if (!mapInstanceRef.current) return;

    if (isDestMode && destMarker?.latitude && destMarker?.longitude && location?.latitude) {
      const coords = (visibleRoutePoints && visibleRoutePoints.length >= 2)
        ? visibleRoutePoints.map(p => [Number(p.latitude), Number(p.longitude)]).filter(p => !isNaN(p[0]) && !isNaN(p[1]))
        : [[Number(location.latitude), Number(location.longitude)], [Number(destMarker.latitude), Number(destMarker.longitude)]];

      if (coords.length >= 2) {
        const bounds = L.latLngBounds(coords);
        const paddedBounds = bounds.pad(0.12);
        mapInstanceRef.current.flyToBounds(paddedBounds, {
          paddingTopLeft: [35, Math.max(mapTopPadding, 130)],
          paddingBottomRight: [35, Math.max(mapBottomPadding, 370)],
          duration: 0.75,
          maxZoom: 15.6,
        });
        return;
      }
    }

    if (location && location.latitude) {
      mapInstanceRef.current.flyTo([Number(location.latitude), Number(location.longitude)], 15, { duration: 0.8 });
    }
  };

  useImperativeHandle(ref, () => ({
    animateToRegion: (region) => {
      if (mapInstanceRef.current && region?.latitude && region?.longitude) {
        mapInstanceRef.current.flyTo([Number(region.latitude), Number(region.longitude)], 15, { duration: 0.8 });
      }
    },
    fitToCoordinates: () => {}, 
    centerOnUser: handleRecenter,
  }));

  const center = [
    location?.latitude || MAFERE_CENTER.latitude,
    location?.longitude || MAFERE_CENTER.longitude,
  ];

  const polylinePositions = (visibleRoutePoints || [])
    .map(p => [p?.latitude, p?.longitude])
    .filter(p => p && p.length === 2 && typeof p[0] === 'number' && typeof p[1] === 'number' && !isNaN(p[0]) && !isNaN(p[1]))
    .reduce((acc, current) => {
       if (acc.length === 0) return [current];
       const prev = acc[acc.length - 1];
       if (prev[0] !== current[0] || prev[1] !== current[1]) {
           acc.push(current);
       }
       return acc;
    }, []);

  const isRouteValid = polylinePositions.length > 1;

  useEffect(() => {
    if (isRouteValid) {
      setIsUserInteracting(false);
    }
  }, [isRouteValid]);

  const isCinematicMode = hidePOIs || isRouteValid || rideStatus !== null;
  // Décluttering : Seules les vraies boutiques marchandes sont affichées en marqueur superposé
  const partnerShops = showAllPois
    ? mapPOIs.filter(Boolean)
    : mapPOIs.filter(poi => poi && (poi.type === 'SHOP' || poi.sellerId || poi.isShop === true));
  const visiblePOIs = isCinematicMode ? [] : resolvePoiCollisions(partnerShops, currentZoom);

  return (
    <View style={[styles.container, style]}>
      <MapContainer
        center={center}
        zoom={15}
        style={{ width: '100%', height: '100%', backgroundColor: '#F8F9FA' }}
        zoomControl={false}
        attributionControl={false}
        ref={(mapInstance) => { if (mapInstance) mapInstanceRef.current = mapInstance; }}
        whenReady={() => onMapReady?.()}
      >
        <MapEventsHandler onZoomChange={setCurrentZoom} />
        <MapInteractionTracker onInteract={handleMapInteraction} onPress={onPress} onLongPress={onLongPress} />

        <TileLayer
          url={TILE_URL}
          attribution={ATTRIBUTION}
          maxZoom={19}
        />

        {/* Cadrage instantané et synchronisé avec le tracé grâce à visibleRoutePoints */}
        <MapAutoFitter 
          location={location} 
          driverLocation={driverLocation} 
          markers={markers} 
          routePoints={visibleRoutePoints}
          isUserInteracting={isUserInteracting}
          mapTopPadding={mapTopPadding}
          mapBottomPadding={mapBottomPadding}
        />

        {visiblePOIs.map((poi) => (
          <Marker
            key={`map-poi-${poi._id || poi.id}`}
            position={[poi.latitude, poi.longitude]}
            icon={createPoiIcon(poi)}
            eventHandlers={{ click: () => onMarkerPress?.(poi) }}
          />
        ))}

        {showUserMarker && !isOngoingRide && location && !isDriver && !isNaN(Number(location.latitude)) && !isNaN(Number(location.longitude)) && (
          <Marker position={[Number(location.latitude), Number(location.longitude)]} icon={userIcon} />
        )}

        {driverLocation && !isNaN(Number(driverLocation.latitude)) && !isNaN(Number(driverLocation.longitude)) && (
          <Marker position={[Number(driverLocation.latitude), Number(driverLocation.longitude)]} icon={driverIcon} />
        )}

        {markers.map((marker, index) => {
          const mLat = Number(marker.latitude);
          const mLng = Number(marker.longitude);
          if (isNaN(mLat) || isNaN(mLng) || !marker.latitude || !marker.longitude) return null;

          let markerIcon = defaultIcon;
          
          if (marker.type === 'pickup') {
            if (isDriver) markerIcon = pickupIcon;
            else return null;
          } else if (marker.type === 'destination') {
            if (marker.icon) {
              markerIcon = createPoiIcon({
                icon: marker.icon,
                iconColor: marker.iconColor || THEME.COLORS.danger,
                name: marker.name || "Destination"
              });
            } else {
              markerIcon = destinationIcon;
            }
          } else if (marker.type === 'pickup_origin') {
            return null;
          } else if (marker.icon) {
            const mHtml = renderToString(<UniversalIcon iconString={marker.icon} size={18} color="#FFFFFF" />);
            markerIcon = L.divIcon({
              className: '',
              html: `<div style="width: 36px; height: 36px; border-radius: 50%; background: rgba(18, 20, 24, 0.92); border: 0.5px solid rgba(242, 244, 246, 0.10); display: flex; justify-content: center; align-items: center;">${mHtml}</div>`,
              iconSize: [36, 36],
              iconAnchor: [18, 18],
            });
          }

          return (
            <Marker
              key={marker.id || `marker-${index}`}
              position={[marker.latitude, marker.longitude]}
              icon={markerIcon}
              eventHandlers={{ click: () => onMarkerPress?.(marker) }}
            />
          );
        })}

        {isRouteValid && (
          <Polyline
            positions={polylinePositions}
            pathOptions={{
              color: THEME.COLORS.champagneGold,
              weight: 4,
            }}
          />
        )}
      </MapContainer>

      {showRecenterButton && (
        <Animated.View 
          style={[styles.recenterButtonWrapper, { bottom: mapBottomPadding + 16, opacity: buttonOpacity }]}
          pointerEvents={isButtonActive ? 'auto' : 'none'}
        >
          <TouchableOpacity
            style={styles.recenterButton}
            onPress={handleRecenter}
            activeOpacity={0.8}
          >
            <Ionicons name="locate-outline" size={22} color={THEME.COLORS.champagneGold} />
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
});

MapCard.displayName = 'MapCardWeb';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
    borderBottomWidth: THEME.BORDERS.width.thin,
    borderBottomColor: THEME.COLORS.glassBorder,
    backgroundColor: '#F8F9FA'
  },
  recenterButtonWrapper: { 
    position: 'absolute', 
    right: THEME.SPACING.lg, 
    zIndex: 1000 
  },
  recenterButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.COLORS.glassDark,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: THEME.BORDERS.width.thin,
    borderColor: THEME.COLORS.glassBorder,
  },
});

const arePropsEqual = (prevProps, nextProps) => {
  const isSameLocation = (loc1, loc2) => {
    if (!loc1 && !loc2) return true;
    if (!loc1 || !loc2) return false;
    return loc1.latitude?.toFixed(4) === loc2.latitude?.toFixed(4) && 
           loc1.longitude?.toFixed(4) === loc2.longitude?.toFixed(4);
  };

  const areMarkersEqual = (m1 = [], m2 = []) => {
    if (!m1 && !m2) return true;
    if (!m1 || !m2 || m1.length !== m2.length) return false;
    for (let i = 0; i < m1.length; i++) {
      if (
        m1[i]?.type !== m2[i]?.type ||
        m1[i]?.latitude?.toFixed(4) !== m2[i]?.latitude?.toFixed(4) ||
        m1[i]?.longitude?.toFixed(4) !== m2[i]?.longitude?.toFixed(4)
      ) {
        return false;
      }
    }
    return true;
  };

  return (
    isSameLocation(prevProps.location, nextProps.location) &&
    isSameLocation(prevProps.driverLocation, nextProps.driverLocation) &&
    areMarkersEqual(prevProps.markers, nextProps.markers) &&
    prevProps.mapBottomPadding === nextProps.mapBottomPadding &&
    prevProps.mapTopPadding === nextProps.mapTopPadding &&
    prevProps.showUserMarker === nextProps.showUserMarker &&
    prevProps.isDriver === nextProps.isDriver &&
    prevProps.rideStatus === nextProps.rideStatus &&
    prevProps.hidePOIs === nextProps.hidePOIs
  );
};

export default React.memo(MapCard, arePropsEqual);