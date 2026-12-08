// src/components/auth/PhoneInputGroup.jsx
// COMPOSANT MODULAIRE - Saisie Téléphonique avec Sélecteur de Pays
// STANDARD: Industriel / Bank Grade

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import CountryPicker from 'react-native-country-picker-modal';
import THEME from '../../theme/theme';
import GlassInput from '../ui/GlassInput';

const formatPhonePairs = (raw, callingCode) => {
  const maxDigits = callingCode === '225' ? 10 : 15;
  const digits = String(raw || '').replace(/\D/g, '').slice(0, maxDigits);
  const groups = digits.match(/.{1,2}/g);
  return groups ? groups.join(' ') : '';
};

const PhoneInputGroup = ({ 
  phone, 
  setPhone, 
  countryCode, 
  setCountryCode, 
  callingCode, 
  setCallingCode,
  isValid = false,
}) => {
  return (
    <View style={styles.phoneRow}>
      <View style={styles.countryPickerContainer}>
        <CountryPicker
          countryCode={countryCode}
          withFilter 
          withFlag 
          withCallingCode
          onSelect={(c) => { 
            setCountryCode(c.cca2); 
            setCallingCode(c.callingCode[0]); 
          }}
        />
        <Text style={styles.callingCodeText}>+{callingCode}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <GlassInput
          icon="call-outline"
          placeholder={callingCode === '225' ? '07 00 00 00 00' : 'Téléphone'}
          keyboardType="phone-pad"
          value={phone}
          isValid={isValid}
          onChangeText={(text) => setPhone(formatPhonePairs(text, callingCode))}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  phoneRow: { 
    flexDirection: 'row', 
    gap: 8, 
    alignItems: 'flex-start',
    marginBottom: 5
  },
  countryPickerContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: THEME.COLORS.glassLight, 
    paddingHorizontal: 10, 
    borderRadius: 12, 
    height: 52, 
    borderWidth: 1, 
    borderColor: THEME.COLORS.glassBorder 
  },
  callingCodeText: { 
    color: THEME.COLORS.champagneGold, 
    marginLeft: 5, 
    fontWeight: 'bold' 
  },
});

export default PhoneInputGroup;