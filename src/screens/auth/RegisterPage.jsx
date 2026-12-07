// src/screens/auth/RegisterPage.jsx
// ECRAN D'INSCRIPTION - Standard Multi-Roles & Securite Renforcee
// STANDARD: Industriel / Bank Grade (Modularise < 325 lignes, Sans Emojis)

import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useDispatch } from 'react-redux';

import AuthActionLinks from '../../components/auth/AuthActionLinks';
import AuthFormWrapper from '../../components/auth/AuthFormWrapper';
import PasswordStrengthInput from '../../components/auth/PasswordStrengthInput';
import PhoneInputGroup from '../../components/auth/PhoneInputGroup';
import TermsModal from '../../components/auth/TermsModal';
import GlassInput from '../../components/ui/GlassInput';
import GlassModal from '../../components/ui/GlassModal';
import GoldButton from '../../components/ui/GoldButton';

import { useRegisterMutation } from '../../store/api/usersApiSlice';
import { setCredentials } from '../../store/slices/authSlice';
import { showErrorToast, showSuccessToast } from '../../store/slices/uiSlice';
import THEME from '../../theme/theme';
import { ERROR_MESSAGES, VALIDATORS } from '../../utils/validators';

const RegisterPage = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const [register, { isLoading }] = useRegisterMutation();
  
  const [role, setRole] = useState(route.params?.role?.toLowerCase() || 'rider');
  const [countryCode, setCountryCode] = useState('CI');
  const [callingCode, setCallingCode] = useState('225');
  const [passwordScore, setPasswordScore] = useState(0);
  const [restrictedRoleModal, setRestrictedRoleModal] = useState(null);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const [formData, setFormData] = useState({ name: '', shopName: '', email: '', password: '', phone: '' });

  const handleRoleSelection = (selectedRole) => {
    if (['driver', 'courier'].includes(selectedRole) && Platform.OS !== 'android') {
      setRestrictedRoleModal(selectedRole);
      return;
    }
    setRole(selectedRole);
  };

  const validateFormAndShowTerms = () => {
    const { name, shopName, email, password, phone } = formData;
    if (!name.trim() || !email.trim() || !password.trim() || !phone.trim()) {
      dispatch(showErrorToast({ title: "Informations manquantes", message: "Veuillez remplir tous les champs." }));
      return;
    }
    if (role === 'seller' && !shopName.trim()) {
      dispatch(showErrorToast({ title: "Nom de boutique requis", message: "Veuillez renseigner le nom de votre boutique." }));
      return;
    }
    if (!VALIDATORS.name(name)) {
      dispatch(showErrorToast({ title: "Nom invalide", message: ERROR_MESSAGES.name }));
      return;
    }
    if (!VALIDATORS.email(email)) {
      dispatch(showErrorToast({ title: "E-mail invalide", message: ERROR_MESSAGES.email }));
      return;
    }
    if (passwordScore < 1 && password.length < 8) { 
      dispatch(showErrorToast({ title: "Mot de passe trop faible", message: "Votre mot de passe doit contenir au moins 8 caractères." }));
      return;
    }
    setShowTermsModal(true);
  };

  const executeRegistration = async () => {
    try {
      let finalPhone = formData.phone.replace(/\s/g, '').trim();
      if (!finalPhone.startsWith('+')) finalPhone = `+${callingCode}${finalPhone}`;
      const res = await register({ ...formData, phone: finalPhone, role }).unwrap();
      const { user, accessToken, refreshToken } = res.data;
      dispatch(setCredentials({ user, accessToken, refreshToken }));
      setShowTermsModal(false);
      dispatch(showSuccessToast({ title: "Bienvenue sur Yély", message: "Votre compte a été créé avec succès." }));
    } catch (err) {
      setShowTermsModal(false);
      const errorMessage = err?.data?.errors?.[0]?.message || err?.data?.message || "Une erreur est survenue.";
      dispatch(showErrorToast({ title: "Inscription impossible", message: errorMessage }));
    }
  };

  return (
    <AuthFormWrapper
      title="Créer un compte"
      onBack={() => navigation.navigate('Landing')}
      actionButton={
        <GoldButton 
          title="S'inscrire" 
          onPress={validateFormAndShowTerms} 
          loading={isLoading} 
        />
      }
    >
      <View style={styles.roleContainer}>
        {[
          { id: 'rider', label: 'Passager', icon: 'person' },
          { id: 'driver', label: 'Chauffeur', icon: 'car' },
          { id: 'courier', label: 'Livreur', icon: 'bicycle' },
          { id: 'seller', label: 'Vendeur', icon: 'storefront' },
        ].map((item) => (
          <TouchableOpacity 
            key={item.id}
            style={[styles.roleBtn, role === item.id && styles.roleBtnActive]} 
            onPress={() => handleRoleSelection(item.id)}
          >
            <Ionicons 
              name={item.icon} 
              size={16} 
              color={role === item.id ? THEME.COLORS.textInverse : THEME.COLORS.primary} 
            />
            <Text style={[styles.roleText, role === item.id && styles.roleTextActive]} numberOfLines={1}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Nom complet</Text>
          <GlassInput 
            icon="person-outline" 
            placeholder="Votre nom complet" 
            value={formData.name} 
            onChangeText={(t) => setFormData({ ...formData, name: t })} 
          />
        </View>

        {role === 'seller' && (
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nom de votre boutique</Text>
            <GlassInput 
              icon="storefront-outline" 
              placeholder="Ex: Boutique Élégance, Chez Koffi..." 
              value={formData.shopName} 
              onChangeText={(t) => setFormData({ ...formData, shopName: t })} 
            />
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Téléphone</Text>
          <PhoneInputGroup 
            phone={formData.phone} 
            setPhone={(t) => setFormData({ ...formData, phone: t })} 
            countryCode={countryCode} 
            setCountryCode={setCountryCode} 
            callingCode={callingCode} 
            setCallingCode={setCallingCode} 
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Adresse e-mail</Text>
          <GlassInput 
            icon="mail-outline" 
            placeholder="Votre adresse e-mail" 
            keyboardType="email-address" 
            autoCapitalize="none" 
            value={formData.email} 
            onChangeText={(t) => setFormData({ ...formData, email: t })} 
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Mot de passe</Text>
          <PasswordStrengthInput 
            password={formData.password} 
            setPassword={(t) => setFormData({ ...formData, password: t })} 
            onStrengthChange={setPasswordScore} 
          />
        </View>
      </View>

      <AuthActionLinks 
        subLabel="Déjà membre ?"
        subActionLabel="Se connecter"
        subOnPress={() => navigation.navigate('Login')}
      />

      <GlassModal 
        visible={Boolean(restrictedRoleModal)} 
        onClose={() => setRestrictedRoleModal(null)} 
        title="Appareil non compatible" 
        icon="phone-portrait-outline"
      >
        <Text style={styles.modalText}>
          L'application {restrictedRoleModal === 'courier' ? 'Livreur' : 'Chauffeur'} n'est disponible que sur <Text style={styles.boldPrimary}>Android</Text>.
        </Text>
        <GoldButton 
          title="J'ai compris" 
          onPress={() => setRestrictedRoleModal(null)} 
          style={styles.modalBtn}
        />
      </GlassModal>

      <TermsModal 
        visible={showTermsModal} 
        onClose={() => setShowTermsModal(false)} 
        onAccept={executeRegistration} 
        isLoading={isLoading} 
      />
    </AuthFormWrapper>
  );
};

const styles = StyleSheet.create({
  roleContainer: { 
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between', 
    marginBottom: THEME.SPACING.lg, 
    gap: THEME.SPACING.xs 
  },
  roleBtn: { 
    width: '48%',
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    paddingVertical: THEME.SPACING.sm, 
    paddingHorizontal: THEME.SPACING.xs, 
    borderRadius: THEME.BORDERS.radius.pill, 
    backgroundColor: 'rgba(255, 255, 255, 0.03)', 
    borderWidth: 1, 
    borderColor: 'rgba(255, 255, 255, 0.08)', 
    gap: 6 
  },
  roleBtnActive: { 
    backgroundColor: THEME.COLORS.primary, 
    borderColor: THEME.COLORS.primary 
  },
  roleText: { 
    color: THEME.COLORS.textSecondary, 
    fontWeight: THEME.FONTS.weights.medium, 
    fontSize: THEME.FONTS.sizes.caption 
  },
  roleTextActive: { 
    color: THEME.COLORS.textInverse, 
    fontWeight: THEME.FONTS.weights.bold 
  },
  formContainer: { 
    gap: THEME.SPACING.md, 
    marginBottom: THEME.SPACING.lg 
  },
  inputGroup: { 
    gap: THEME.SPACING.xs 
  },
  inputLabel: { 
    color: THEME.COLORS.textSecondary, 
    fontSize: THEME.FONTS.sizes.caption, 
    fontWeight: THEME.FONTS.weights.semiBold, 
    marginLeft: THEME.SPACING.xs, 
    textTransform: 'uppercase', 
    letterSpacing: 1 
  },
  modalText: { 
    color: THEME.COLORS.textSecondary, 
    fontSize: THEME.FONTS.sizes.body, 
    textAlign: 'center', 
    marginBottom: THEME.SPACING.xl, 
    lineHeight: 24 
  },
  boldPrimary: { 
    color: THEME.COLORS.primary, 
    fontWeight: THEME.FONTS.weights.bold 
  },
  modalBtn: { 
    width: '100%' 
  }
});

export default RegisterPage;