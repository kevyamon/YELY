// src/screens/auth/RegisterPage.jsx
// ECRAN D'INSCRIPTION - Standard Multi-Roles & Securite Renforcee
// STANDARD: Industriel / Bank Grade (Modularise < 325 lignes, Sans Emojis)

import React, { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useDispatch } from 'react-redux';

import AuthActionLinks from '../../components/auth/AuthActionLinks';
import AuthFormWrapper from '../../components/auth/AuthFormWrapper';
import PasswordStrengthInput from '../../components/auth/PasswordStrengthInput';
import PhoneInputGroup from '../../components/auth/PhoneInputGroup';
import RegistrationProgressBar from '../../components/auth/RegistrationProgressBar';
import RoleSelectorGrid from '../../components/auth/RoleSelectorGrid';
import TermsModal from '../../components/auth/TermsModal';
import { markOnboardingTourPending } from '../../components/onboarding/RoleOnboardingTour';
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
  const [showRoleHintBubble, setShowRoleHintBubble] = useState(true);
  const [restrictedRoleModal, setRestrictedRoleModal] = useState(null);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const [formData, setFormData] = useState({ name: '', shopName: '', email: '', password: '', phone: '' });

  const phoneDigits = formData.phone.replace(/\D/g, '');
  const isNameValid = Boolean(formData.name.trim().length >= 2 && VALIDATORS.name(formData.name));
  const isShopValid = role !== 'seller' || formData.shopName.trim().length >= 2;
  const isPhoneValid = callingCode === '225'
    ? phoneDigits.length === 10
    : phoneDigits.length >= 8 && VALIDATORS.phone(phoneDigits);
  const isEmailValid = Boolean(formData.email.trim() && VALIDATORS.email(formData.email.trim()));
  const areCoordsComplete = isNameValid && isShopValid && isPhoneValid && isEmailValid;
  const hasPasswordInput = passwordScore >= 1 || formData.password.length >= 8;
  const progressStep = areCoordsComplete && hasPasswordInput
    ? 3
    : (isNameValid || phoneDigits.length > 0 || formData.email.trim().length > 0)
    ? 2
    : 1;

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
      const cleanPhone = formData.phone.replace(/\s/g, '').trim();
      let finalPhone = cleanPhone;
      if (!finalPhone.startsWith('+')) finalPhone = `+${callingCode}${finalPhone}`;
      const res = await register({ ...formData, email: formData.email.trim(), phone: finalPhone, role }).unwrap();
      const { user, accessToken, refreshToken } = res.data;
      await markOnboardingTourPending(user?._id || user?.id);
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
      <RegistrationProgressBar currentStep={progressStep} />

      <RoleSelectorGrid
        selectedRole={role}
        onSelectRole={handleRoleSelection}
        showHintBubble={showRoleHintBubble}
        onDismissHint={() => setShowRoleHintBubble(false)}
      />

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Nom complet</Text>
          <GlassInput 
            icon="person-outline" 
            placeholder="Votre nom complet" 
            value={formData.name}
            isValid={isNameValid}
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
              isValid={formData.shopName.trim().length >= 2}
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
            isValid={isPhoneValid}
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
            isValid={isEmailValid}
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