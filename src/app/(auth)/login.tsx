import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { useApp } from '../../context/AppContext';

import { auth, signInAnonymously, signInWithCredential, GoogleAuthProvider } from '../../services/firebase';

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const router = useRouter();
  const { setUserSession, isAuthenticated } = useApp();
  const [loading, setLoading] = useState(false);

  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID?.trim() || undefined;

  useEffect(() => {
    if (Platform.OS !== 'web' && webClientId) {
      GoogleSignin.configure({
        webClientId: webClientId,
      });
    }
  }, [webClientId]);

  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'superlabour',
  });

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: webClientId,
    webClientId: webClientId,
    redirectUri: redirectUri,
    scopes: ['profile', 'email'],
  });

  useEffect(() => {
    if (isAuthenticated) {
      const timer = setTimeout(() => {
        router.replace('/(tabs)');
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (response?.type === 'success') {
      const token = response.params?.id_token || response.authentication?.idToken || response.params?.access_token;
      if (token) {
        handleGoogleTokenSignIn(token);
      }
    }
  }, [response]);

  const handleGoogleTokenSignIn = async (token: string) => {
    setLoading(true);
    try {
      // 1. Try Firebase signInWithCredential first if valid Google credential
      try {
        const credential = GoogleAuthProvider.credential(token);
        const userCred = await signInWithCredential(auth, credential);
        if (userCred.user) {
          const u = userCred.user;
          await setUserSession({
            uid: u.uid,
            displayName: u.displayName || u.email?.split('@')[0] || 'Supervisor',
            email: u.email,
            photoURL: u.photoURL,
            isGuest: false,
          });
          setLoading(false);
          router.replace('/(tabs)');
          return;
        }
      } catch (credentialErr) {
        console.log('Firebase credential auth fallback:', credentialErr);
      }

      let res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${token}`);
      let data = await res.json();

      if (!data.email) {
        res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${token}` },
        });
        data = await res.json();
      }

      if (data.email) {
        let firebaseUid = `google-${Date.now()}`;
        try {
          const anonUser = await signInAnonymously(auth);
          if (anonUser.user) {
            firebaseUid = anonUser.user.uid;
          }
        } catch (e) {
          // fallback
        }

        await setUserSession({
          uid: firebaseUid,
          displayName: data.name || data.email.split('@')[0],
          email: data.email,
          photoURL: data.picture || null,
          isGuest: false,
        });
        setLoading(false);
        router.replace('/(tabs)');
        return;
      }
    } catch (e) {
      console.error('Google token sign-in error:', e);
    }
    setLoading(false);
  };

  const handleGoogleSignInPress = async () => {
    setLoading(true);
    try {
      if (Platform.OS !== 'web') {
        try {
          await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
          const response = await GoogleSignin.signIn();
          const idToken = response.data?.idToken || (response as any).idToken;
          if (idToken) {
            await handleGoogleTokenSignIn(idToken);
            return;
          }
        } catch (nativeErr: any) {
          if (nativeErr?.code === statusCodes.SIGN_IN_CANCELLED) {
            setLoading(false);
            return;
          }
          console.log('Native Google Signin fallback:', nativeErr);
        }
      }

      if (promptAsync) {
        const result = await promptAsync();
        if (result?.type === 'success') {
          const token = result.params?.id_token || result.authentication?.idToken || result.params?.access_token;
          if (token) {
            await handleGoogleTokenSignIn(token);
            return;
          }
        }
      } else {
        Alert.alert('Sign-In Unavailable', 'Google Sign-In is initializing. Please try again in a moment.');
      }
    } catch (e) {
      console.error('Google Sign in error:', e);
      Alert.alert('Sign-In Error', 'Unable to complete Google sign-in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestSignIn = async () => {
    setLoading(true);
    let firebaseUid = 'user-guest-id';
    try {
      const anonUser = await signInAnonymously(auth);
      if (anonUser.user) {
        firebaseUid = anonUser.user.uid;
      }
    } catch (e) {
      console.log('Firebase anon guest auth fallback:', e);
    }

    await setUserSession({
      uid: firebaseUid,
      displayName: 'Guest Supervisor',
      email: 'guest@superlabour.local',
      photoURL: null,
      isGuest: true,
    });
    setLoading(false);
    router.replace('/(tabs)');
  };

  return (
    <View className="flex-1 bg-[#111328] px-6 justify-between py-12">
      {/* Top Header Branding */}
      <View className="items-center pt-12">
        <View className="w-24 h-24 rounded-3xl bg-sky-500/10 border-2 border-sky-400/30 items-center justify-center mb-6 shadow-lg">
          <Ionicons name="construct" size={48} color="#38BDF8" />
        </View>

        <Text className="text-3xl font-extrabold text-white text-center mb-2 tracking-tight">
          Super Labour
        </Text>
        <Text className="text-slate-400 text-sm text-center px-4 leading-6 font-medium">
          Site Construction, Worker Attendance & Cashbook Ledger Manager
        </Text>
      </View>

      {/* Center Auth Card */}
      <View className="bg-slate-900/90 border border-slate-800 p-6 rounded-3xl shadow-2xl my-auto">
        <View className="bg-sky-500/10 border border-sky-500/20 px-4 py-1.5 rounded-full self-center mb-6">
          <Text className="text-sky-400 font-extrabold text-xs tracking-wider uppercase">
            Authentication & Data Access
          </Text>
        </View>

        <Text className="text-xl font-bold text-white text-center mb-2">
          Welcome Supervisor
        </Text>
        <Text className="text-slate-400 text-xs text-center mb-8">
          Access all site labor records, attendance accordions, and cashbook ledgers instantly.
        </Text>

        {/* Google Sign In Button */}
        <TouchableOpacity
          onPress={handleGoogleSignInPress}
          disabled={loading}
          activeOpacity={0.85}
          className="w-full bg-white active:bg-slate-100 py-4 px-5 rounded-2xl flex-row items-center justify-center shadow-lg shadow-black/40 mb-4 border border-slate-200"
        >
          {loading ? (
            <ActivityIndicator color="#111328" size="small" />
          ) : (
            <View className="flex-row items-center gap-3">
              <Ionicons name="logo-google" size={22} color="#EA4335" />
              <Text className="text-slate-900 font-bold text-base">
                Sign in with Google Account
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Guest Supervisor Access */}
        <TouchableOpacity
          onPress={handleGuestSignIn}
          disabled={loading}
          className="w-full bg-slate-800 active:bg-slate-700 py-3.5 px-5 rounded-2xl flex-row items-center justify-center gap-2 border border-slate-700"
        >
          <Ionicons name="person-outline" size={18} color="#94A3B8" />
          <Text className="text-slate-200 font-bold text-xs">
            Continue as Guest (Full Data Access)
          </Text>
        </TouchableOpacity>
      </View>

      {/* Footer Info */}
      <View className="items-center pb-4">
        <Text className="text-slate-500 text-xs text-center">
          Full offline data access supported for Guest & Google accounts
        </Text>
      </View>
    </View>
  );
}
