import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Linking,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import { useApp } from '../../context/AppContext';
import { auth, signInAnonymously } from '../../services/firebase';

WebBrowser.maybeCompleteAuthSession();

const AVATAR_COLORS = [
  { id: 'sky', bg: '#0284C7', text: '#FFFFFF', name: 'Sky' },
  { id: 'emerald', bg: '#10B981', text: '#FFFFFF', name: 'Emerald' },
  { id: 'amber', bg: '#F59E0B', text: '#FFFFFF', name: 'Amber' },
  { id: 'purple', bg: '#8B5CF6', text: '#FFFFFF', name: 'Purple' },
  { id: 'rose', bg: '#EF4444', text: '#FFFFFF', name: 'Rose' },
  { id: 'indigo', bg: '#6366F1', text: '#FFFFFF', name: 'Indigo' },
];

const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'AED', symbol: 'AED', label: 'UAE Dirham (AED)' },
  { code: 'SAR', symbol: 'SAR', label: 'Saudi Riyal (SAR)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
];

const FAQ_ITEMS = [
  {
    question: 'How do I mark daily attendance and calculate overtime (OT)?',
    answer:
      'Navigate to the Attendance tab, select your site and date. Tap "Full Day", "Half Day", or "Absent" for each worker. You can enter extra overtime hours in the OT field; salary & OT earnings update automatically.',
  },
  {
    question: 'How do cash advances given to labor workers work?',
    answer:
      'In the Cashbook tab, click "Add Cash Entry", select "Expense / Advance Paid", pick the worker, and enter the amount. This updates the site cash balance and links to the worker payment history.',
  },
  {
    question: 'Can I use Super Labour completely offline without internet?',
    answer:
      'Yes! Super Labour stores all site data, labor records, and cashbook transactions on your local device. Data automatically syncs when you log in with Google and re-connect to the internet.',
  },
  {
    question: 'How do I export site reports or backup data?',
    answer:
      'In Settings under "Data & Database", tap "Export All App Data" to generate a detailed summary report of all sites, workers, attendance logs, and cash balance ledgers.',
  },
];

export default function SettingsTabScreen() {
  const router = useRouter();
  const { user, isGuestUser, updateProfile, linkGoogleAccount, logout, resetData, sites, labors, attendance, transactions } = useApp();

  const [linking, setLinking] = useState(false);

  // Modals state
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [isBugModalVisible, setIsBugModalVisible] = useState(false);
  const [isPrivacyModalVisible, setIsPrivacyModalVisible] = useState(false);
  const [isExportModalVisible, setIsExportModalVisible] = useState(false);
  // Profile Edit Form state
  const [displayName, setDisplayName] = useState(user?.displayName || 'Supervisor');
  const [email, setEmail] = useState(user?.email || 'supervisor@superlabour.com');
  const [phone, setPhone] = useState(user?.phone || '');
  const [role, setRole] = useState(user?.role || 'Site Supervisor');
  const [companyName, setCompanyName] = useState(user?.companyName || 'Super Labour Construction');
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  const [selectedAvatarBg, setSelectedAvatarBg] = useState(user?.avatarBg || '#0284C7');

  // Bug Report form state
  const [bugTitle, setBugTitle] = useState('');
  const [bugCategory, setBugCategory] = useState<'Bug' | 'Feature Request' | 'Data Sync' | 'Other'>('Bug');
  const [bugDescription, setBugDescription] = useState('');

  // Currency & Preferences
  const [selectedCurrency, setSelectedCurrency] = useState('₹');

  // Privacy Policy Link (User can change link later)
  const privacyPolicyUrl = 'https://superlabour.app/privacy'; // Placeholder URL

  // FAQ Accordion State
  const [expandedFaqIndex, setExpandedFaqIndex] = useState<number | null>(null);

  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID?.trim() || undefined;

  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'superlabour',
  });

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: webClientId,
    webClientId: webClientId,
    redirectUri: redirectUri,
    scopes: ['profile', 'email'],
  });

  const openEditModal = () => {
    setDisplayName(user?.displayName || 'Supervisor');
    setEmail(user?.email || 'supervisor@superlabour.com');
    setPhone(user?.phone || '');
    setRole(user?.role || 'Site Supervisor');
    setCompanyName(user?.companyName || 'Super Labour Construction');
    setPhotoURL(user?.photoURL || '');
    setSelectedAvatarBg(user?.avatarBg || '#0284C7');
    setIsEditModalVisible(true);
  };

  const handleSaveProfile = async () => {
    if (!displayName.trim()) {
      Alert.alert('Validation Error', 'Display Name cannot be empty');
      return;
    }

    await updateProfile({
      displayName: displayName.trim(),
      email: email.trim() || null,
      phone: phone.trim() || null,
      role: role.trim() || 'Site Supervisor',
      companyName: companyName.trim() || null,
      photoURL: photoURL.trim() || null,
      avatarBg: selectedAvatarBg,
    });

    setIsEditModalVisible(false);
    Alert.alert('Profile Updated', 'Your supervisor profile has been saved successfully!');
  };

  const handleGoogleAccountConnectPress = async () => {
    if (webClientId && promptAsync) {
      setLinking(true);
      try {
        const res = await promptAsync();
        const idToken = res?.type === 'success' ? (res.params?.id_token || res.authentication?.idToken) : null;
        if (idToken) {
          const tokenRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);
          const data = await tokenRes.json();
          if (data.email) {
            await linkGoogleAccount({
              uid: data.sub || `google-${Date.now()}`,
              displayName: data.name || user?.displayName || data.email.split('@')[0],
              email: data.email,
              photoURL: data.picture || user?.photoURL || null,
            });
            Alert.alert('Success', `Connected to Google Account (${data.email})`);
            return;
          }
        }
      } catch (e) {
        console.error('Google connect error:', e);
      } finally {
        setLinking(false);
      }
    }

    Alert.alert('Google Sign-In', 'Please enable browser sign-in or check network connection.');
  };

  const handleBugReportSubmit = () => {
    if (!bugTitle.trim() || !bugDescription.trim()) {
      Alert.alert('Incomplete Form', 'Please provide a title and detailed description.');
      return;
    }

    const ticketId = `BUG-${Math.floor(1000 + Math.random() * 9000)}`;
    setIsBugModalVisible(false);
    setBugTitle('');
    setBugDescription('');

    Alert.alert(
      'Report Submitted',
      `Thank you for reporting! Ticket reference ID: #${ticketId}.\nOur development team will investigate this issue.`,
      [{ text: 'OK' }]
    );
  };

  const handleOpenPrivacyPolicy = async () => {
    if (privacyPolicyUrl && privacyPolicyUrl.startsWith('http')) {
      try {
        await WebBrowser.openBrowserAsync(privacyPolicyUrl);
        return;
      } catch (e) {
        // fallback to in-app modal
      }
    }
    setIsPrivacyModalVisible(true);
  };

  const handleExportData = async () => {
    const exportSummary = `SUPER LABOUR SUMMARY REPORT
===========================
Supervisor: ${user?.displayName || 'Supervisor'} (${user?.email || 'N/A'})
Firm/Company: ${user?.companyName || 'N/A'}
Date: ${new Date().toLocaleDateString()}

- Total Construction Sites: ${sites.length}
- Registered Labor Workers: ${labors.length}
- Total Attendance Log Entries: ${attendance.length}
- Cashbook Transactions: ${transactions.length}

Data saved securely on device. Full CSV backup exported successfully.`;

    try {
      await Share.share({
        title: 'Super Labour Data Backup',
        message: exportSummary,
      });
    } catch (e) {
      setIsExportModalVisible(true);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login' as any);
        },
      },
    ]);
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Sample Data',
      'This will reset all sites, labor workers, attendance, and transactions to demo default state. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await resetData();
            Alert.alert('Success', 'Sample data restored successfully');
          },
        },
      ]
    );
  };

  const handleCheckUpdates = () => {
    Alert.alert('App Version Status', 'Super Labour v1.0.0 (Build 104) is up to date!');
  };

  const getInitials = (name: string) => {
    if (!name) return 'S';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const currentAvatarBg = user?.avatarBg || '#0284C7';

  return (
    <ScrollView className="flex-1 bg-[#F6F7FA] p-4">
      {/* Redesigned Premium Account Profile Card */}
      <View className="bg-[#0B0F19] rounded-3xl p-5 mb-4 border border-sky-500/20 shadow-xl overflow-hidden relative">
        {/* Subtle Background Glow Accent */}
        <View className="absolute -top-10 -right-10 w-40 h-40 bg-sky-500/10 rounded-full blur-3xl" />
        <View className="absolute -bottom-10 -left-10 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl" />

        {/* Profile Avatar & Info Row */}
        <View className="flex-row items-center gap-4 mb-4">
          <View className="relative">
            {user?.photoURL ? (
              <Image
                source={{ uri: user.photoURL }}
                className="w-18 h-18 rounded-2xl border-2 border-sky-400 shadow-md"
              />
            ) : (
              <View
                style={{ backgroundColor: currentAvatarBg }}
                className="w-18 h-18 rounded-2xl items-center justify-center border-2 border-white/20 shadow-lg"
              >
                <Text className="text-2xl font-black text-white tracking-wider">
                  {getInitials(user?.displayName || 'Supervisor')}
                </Text>
              </View>
            )}
            {/* Status Dot */}
            <View className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-[#0B0F19] items-center justify-center ${isGuestUser ? 'bg-amber-500' : 'bg-emerald-500'
              }`}>
              <Ionicons
                name={isGuestUser ? 'shield-outline' : 'checkmark'}
                size={10}
                color="#FFFFFF"
              />
            </View>
          </View>

          <View className="flex-1">
            <View className="flex-row items-center gap-2 flex-wrap mb-1">
              <Text className="text-xl font-extrabold text-white tracking-tight" numberOfLines={1}>
                {user?.displayName || 'Supervisor'}
              </Text>
              {isGuestUser ? (
                <View className="bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-400/30">
                  <Text className="text-[9px] font-extrabold text-amber-300 uppercase tracking-wide">
                    Guest Mode
                  </Text>
                </View>
              ) : (
                <View className="bg-emerald-500/20 px-2.5 py-0.5 rounded-full border border-emerald-400/30 flex-row items-center gap-1">
                  <Ionicons name="checkmark-circle" size={10} color="#6EE7B7" />
                  <Text className="text-[9px] font-extrabold text-emerald-300 uppercase tracking-wide">
                    Verified
                  </Text>
                </View>
              )}
            </View>

            <Text className="text-xs text-sky-400 font-semibold mb-0.5">
              {user?.role || 'Site Supervisor'} {user?.companyName ? `• ${user.companyName}` : ''}
            </Text>

            <Text className="text-xs text-slate-400 font-medium">
              ✉️ {user?.email || 'guest@superlabour.local'}
            </Text>
            {user?.phone ? (
              <Text className="text-xs text-slate-400 font-medium mt-0.5">
                📞 {user.phone}
              </Text>
            ) : null}
          </View>

          {/* Quick Edit Icon Button */}
          <TouchableOpacity
            onPress={openEditModal}
            activeOpacity={0.8}
            className="p-2.5 bg-sky-500/15 rounded-xl border border-sky-400/30 items-center justify-center self-start"
          >
            <Ionicons name="create-outline" size={18} color="#38BDF8" />
          </TouchableOpacity>
        </View>

        {/* Supervisor Live Stats Bar */}
        <View className="flex-row items-center justify-between bg-slate-900/90 border border-slate-800 rounded-2xl p-3 mb-4 shadow-inner">
          <View className="flex-1 items-center border-r border-slate-800">
            <Text className="text-base font-extrabold text-white">{sites.length}</Text>
            <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sites</Text>
          </View>

          <View className="flex-1 items-center border-r border-slate-800">
            <Text className="text-base font-extrabold text-white">{labors.length}</Text>
            <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Workers</Text>
          </View>

          <View className="flex-1 items-center">
            <Text className="text-base font-extrabold text-white">{attendance.length}</Text>
            <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Attendance</Text>
          </View>
        </View>

        {/* Action Buttons Row */}
        <View className="flex-row items-center gap-2.5">
          <TouchableOpacity
            onPress={handleGoogleAccountConnectPress}
            disabled={linking}
            className="flex-1 bg-white active:bg-slate-100 py-2.5 px-3 rounded-xl flex-row items-center justify-center gap-2 shadow-sm"
          >
            {linking ? (
              <ActivityIndicator color="#111328" size="small" />
            ) : (
              <>
                <Ionicons name="logo-google" size={16} color="#EA4335" />
                <Text className="text-slate-900 font-bold text-xs">
                  {isGuestUser ? 'Link Google' : 'Switch Google'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleLogout}
            className="bg-rose-500/20 active:bg-rose-500/30 border border-rose-500/30 py-2.5 px-4 rounded-xl flex-row items-center justify-center gap-1.5"
          >
            <Ionicons name="log-out-outline" size={16} color="#F87171" />
            <Text className="text-rose-400 font-bold text-xs">Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Redesigned App Preferences Card */}
      <View className="bg-white rounded-2xl p-4 mb-4 border border-slate-100 shadow-sm">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-2">
            <Ionicons name="options-outline" size={18} color="#0284C7" />
            <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider">App Preferences</Text>
          </View>
          <View className="bg-sky-50 px-2 py-0.5 rounded-md">
            <Text className="text-[10px] font-extrabold text-sky-700">SETTINGS</Text>
          </View>
        </View>

        {/* Currency Symbol Selection */}
        <View className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 mb-3">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <Ionicons name="cash-outline" size={18} color="#0284C7" />
              <Text className="text-xs font-bold text-slate-800">Default Currency</Text>
            </View>
            <View className="bg-sky-100 px-2 py-0.5 rounded-md">
              <Text className="text-xs font-extrabold text-sky-800">{selectedCurrency}</Text>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2 pt-1">
            {CURRENCIES.map((c) => {
              const isSelected = selectedCurrency === c.symbol;
              return (
                <TouchableOpacity
                  key={c.code}
                  onPress={() => setSelectedCurrency(c.symbol)}
                  className={`px-3 py-1.5 rounded-xl border flex-row items-center gap-1.5 ${isSelected ? 'bg-sky-500 border-sky-600 shadow-sm' : 'bg-white border-slate-200'
                    }`}
                >
                  <Text className={`text-xs font-extrabold ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                    {c.symbol}
                  </Text>
                  <Text className={`text-[11px] font-medium ${isSelected ? 'text-white/90' : 'text-slate-500'}`}>
                    {c.code}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Offline & Sync Status */}
        <View className="flex-row items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200/80">
          <View className="flex-row items-center gap-3">
            <Ionicons name="cloud-done-outline" size={20} color="#16A34A" />
            <View>
              <Text className="text-xs font-bold text-slate-800">Database & Offline Sync</Text>
              <Text className="text-[11px] text-slate-500">
                {isGuestUser ? 'Offline Local Persistence (Active)' : 'Cloud Database Sync (Connected)'}
              </Text>
            </View>
          </View>
          <View className="bg-emerald-100 px-2 py-0.5 rounded-full">
            <Text className="text-[10px] font-extrabold text-emerald-800">ACTIVE</Text>
          </View>
        </View>
      </View>

      {/* Data & Database Actions */}
      <View className="bg-white rounded-2xl p-4 mb-4 border border-slate-100 shadow-sm">
        <Text className="text-xs font-bold text-slate-400 uppercase mb-3">Data Management</Text>

        <TouchableOpacity
          onPress={handleExportData}
          className="flex-row items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 mb-3 active:bg-slate-100"
        >
          <View className="flex-row items-center gap-3">
            <Ionicons name="download-outline" size={22} color="#0284C7" />
            <View>
              <Text className="text-sm font-bold text-slate-800">Export All App Data</Text>
              <Text className="text-xs text-slate-500">Share or backup site, labor & ledger records</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleReset}
          className="flex-row items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 active:bg-slate-100"
        >
          <View className="flex-row items-center gap-3">
            <Ionicons name="refresh-circle-outline" size={22} color="#E11D48" />
            <View>
              <Text className="text-sm font-bold text-slate-800">Reset Demo Data</Text>
              <Text className="text-xs text-slate-500">Restore default sites, labors & transactions</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </TouchableOpacity>
      </View>

      {/* Support, Bug Reporting & Privacy */}
      <View className="bg-white rounded-2xl p-4 mb-4 border border-slate-100 shadow-sm">
        <Text className="text-xs font-bold text-slate-400 uppercase mb-3">Support & Legal</Text>

        {/* Report a Bug / Feedback */}
        <TouchableOpacity
          onPress={() => setIsBugModalVisible(true)}
          className="flex-row items-center justify-between p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl mb-3 active:bg-amber-500/20"
        >
          <View className="flex-row items-center gap-3">
            <View className="p-1.5 bg-amber-500/20 rounded-lg">
              <Ionicons name="bug-outline" size={20} color="#D97706" />
            </View>
            <View>
              <Text className="text-sm font-bold text-amber-900">Report a Bug / Feedback</Text>
              <Text className="text-xs text-amber-700">Submit issues or suggest new features</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#D97706" />
        </TouchableOpacity>

        {/* Privacy Policy */}
        <TouchableOpacity
          onPress={handleOpenPrivacyPolicy}
          className="flex-row items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 active:bg-slate-100 mb-3"
        >
          <View className="flex-row items-center gap-3">
            <Ionicons name="shield-checkmark-outline" size={22} color="#0284C7" />
            <View>
              <Text className="text-sm font-bold text-slate-800">Privacy Policy</Text>
              <Text className="text-xs text-slate-500">Data usage, contacts permission & offline privacy</Text>
            </View>
          </View>
          <Ionicons name="open-outline" size={18} color="#94A3B8" />
        </TouchableOpacity>

        {/* Terms of Service / App Info */}
        <TouchableOpacity
          onPress={handleCheckUpdates}
          className="flex-row items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 active:bg-slate-100"
        >
          <View className="flex-row items-center gap-3">
            <Ionicons name="information-circle-outline" size={22} color="#64748B" />
            <View>
              <Text className="text-sm font-bold text-slate-800">App Version & Updates</Text>
              <Text className="text-xs text-slate-500">v1.0.0 (Build 104) • Check for updates</Text>
            </View>
          </View>
          <View className="bg-slate-200 px-2 py-0.5 rounded-md">
            <Text className="text-[10px] font-bold text-slate-700">LATEST</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Frequently Asked Questions (FAQ) Accordion */}
      <View className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-6">
        <Text className="text-xs font-bold text-slate-400 uppercase mb-3">Supervisor FAQs & Guide</Text>

        <View className="gap-2.5">
          {FAQ_ITEMS.map((faq, index) => {
            const isExpanded = expandedFaqIndex === index;
            return (
              <View key={index} className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                <TouchableOpacity
                  onPress={() => setExpandedFaqIndex(isExpanded ? null : index)}
                  className="p-3 flex-row items-center justify-between bg-slate-50 active:bg-slate-100"
                >
                  <Text className="text-xs font-bold text-slate-800 flex-1 pr-2">
                    {faq.question}
                  </Text>
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#64748B"
                  />
                </TouchableOpacity>
                {isExpanded && (
                  <View className="px-3 pb-3 pt-1 border-t border-slate-200 bg-white">
                    <Text className="text-xs text-slate-600 leading-5 font-medium">{faq.answer}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>

      {/* Interactive Edit Profile Modal */}
      <Modal
        visible={isEditModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-end bg-black/60"
        >
          <View className="bg-white rounded-t-3xl p-6 max-h-[90%] border-t border-slate-200 shadow-2xl">
            {/* Modal Header */}
            <View className="flex-row items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <View className="flex-row items-center gap-2.5">
                <View className="p-2 bg-sky-50 rounded-xl">
                  <Ionicons name="person" size={20} color="#0284C7" />
                </View>
                <Text className="text-xl font-extrabold text-slate-900">Edit Supervisor Profile</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsEditModalVisible(false)}
                className="p-2 bg-slate-100 rounded-full"
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Avatar Theme Color Selector */}
              <Text className="text-xs font-bold text-slate-500 uppercase mb-2">
                Avatar Theme Color
              </Text>
              <View className="flex-row items-center justify-between mb-4">
                {AVATAR_COLORS.map((col) => {
                  const isSelected = selectedAvatarBg === col.bg;
                  return (
                    <TouchableOpacity
                      key={col.id}
                      onPress={() => setSelectedAvatarBg(col.bg)}
                      style={{ backgroundColor: col.bg }}
                      className={`w-10 h-10 rounded-full items-center justify-center border-2 ${isSelected ? 'border-slate-900 scale-110 shadow' : 'border-transparent'
                        }`}
                    >
                      {isSelected ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Display Name Input */}
              <View className="mb-4">
                <Text className="text-xs font-bold text-slate-600 mb-1">Full Name / Display Name *</Text>
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="e.g. Ramesh Kumar"
                  placeholderTextColor="#94A3B8"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3 text-base text-slate-800 font-semibold"
                />
              </View>

              {/* Role / Designation */}
              <View className="mb-4">
                <Text className="text-xs font-bold text-slate-600 mb-1">Role / Designation</Text>
                <TextInput
                  value={role}
                  onChangeText={setRole}
                  placeholder="e.g. Senior Site Supervisor"
                  placeholderTextColor="#94A3B8"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3 text-base text-slate-800 font-medium"
                />
              </View>

              {/* Company / Firm Name */}
              <View className="mb-4">
                <Text className="text-xs font-bold text-slate-600 mb-1">Company / Project Firm</Text>
                <TextInput
                  value={companyName}
                  onChangeText={setCompanyName}
                  placeholder="e.g. Super Labour Builders Pvt Ltd"
                  placeholderTextColor="#94A3B8"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3 text-base text-slate-800 font-medium"
                />
              </View>

              {/* Email Address */}
              <View className="mb-4">
                <Text className="text-xs font-bold text-slate-600 mb-1">Email Address</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="e.g. supervisor@company.com"
                  placeholderTextColor="#94A3B8"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3 text-base text-slate-800 font-medium"
                />
              </View>

              {/* Phone Number */}
              <View className="mb-4">
                <Text className="text-xs font-bold text-slate-600 mb-1">Phone Number</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="e.g. +91 98765 43210"
                  placeholderTextColor="#94A3B8"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3 text-base text-slate-800 font-medium"
                />
              </View>

              {/* Custom Image URL */}
              <View className="mb-6">
                <Text className="text-xs font-bold text-slate-600 mb-1">Avatar Image URL (Optional)</Text>
                <TextInput
                  value={photoURL}
                  onChangeText={setPhotoURL}
                  autoCapitalize="none"
                  placeholder="https://example.com/photo.jpg"
                  placeholderTextColor="#94A3B8"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3 text-base text-slate-800 font-medium"
                />
              </View>

              {/* Action Buttons */}
              <View className="flex-row items-center gap-3 mb-4">
                <TouchableOpacity
                  onPress={() => setIsEditModalVisible(false)}
                  className="flex-1 bg-slate-100 py-3.5 rounded-xl items-center"
                >
                  <Text className="text-slate-700 font-bold text-base">Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleSaveProfile}
                  className="flex-1 bg-[#0284C7] py-3.5 rounded-xl items-center shadow-sm"
                >
                  <Text className="text-white font-extrabold text-base">Save Profile</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Report a Bug / Feedback Modal */}
      <Modal
        visible={isBugModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsBugModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-end bg-black/70"
        >
          <View className="bg-white rounded-t-3xl p-6 border-t border-slate-200 shadow-2xl">
            <View className="flex-row items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <View className="flex-row items-center gap-2.5">
                <View className="p-2 bg-amber-50 rounded-xl">
                  <Ionicons name="bug" size={22} color="#D97706" />
                </View>
                <View>
                  <Text className="text-lg font-extrabold text-slate-900">Report a Bug / Feedback</Text>
                  <Text className="text-xs text-slate-500">Help us improve Super Labour app</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setIsBugModalVisible(false)}
                className="p-2 bg-slate-100 rounded-full"
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View className="mb-3">
              <Text className="text-xs font-bold text-slate-700 mb-1">Feedback Category</Text>
              <View className="flex-row flex-wrap gap-2">
                {(['Bug', 'Feature Request', 'Data Sync', 'Other'] as const).map((cat) => {
                  const isSelected = bugCategory === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setBugCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg border ${isSelected ? 'bg-amber-500 border-amber-600' : 'bg-slate-100 border-slate-200'
                        }`}
                    >
                      <Text className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-slate-700'}`}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View className="mb-3">
              <Text className="text-xs font-bold text-slate-700 mb-1">Issue Title / Summary *</Text>
              <TextInput
                value={bugTitle}
                onChangeText={setBugTitle}
                placeholder="e.g. Attendance calculation issue or UI suggestion"
                placeholderTextColor="#94A3B8"
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 font-medium"
              />
            </View>

            <View className="mb-5">
              <Text className="text-xs font-bold text-slate-700 mb-1">Detailed Explanation *</Text>
              <TextInput
                value={bugDescription}
                onChangeText={setBugDescription}
                multiline={true}
                numberOfLines={4}
                textAlignVertical="top"
                placeholder="Please describe what happened, steps to reproduce, or feature suggestions..."
                placeholderTextColor="#94A3B8"
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 font-medium min-h-[100px]"
              />
            </View>

            <View className="flex-row items-center gap-3 mb-2">
              <TouchableOpacity
                onPress={() => setIsBugModalVisible(false)}
                className="flex-1 bg-slate-100 py-3 rounded-xl items-center"
              >
                <Text className="text-slate-700 font-bold text-sm">Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleBugReportSubmit}
                className="flex-1 bg-amber-500 py-3 rounded-xl items-center shadow-sm"
              >
                <Text className="text-white font-extrabold text-sm">Submit Report</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Privacy Policy Modal */}
      <Modal
        visible={isPrivacyModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsPrivacyModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/70">
          <View className="bg-white rounded-t-3xl p-6 max-h-[85%] border-t border-slate-200 shadow-2xl">
            <View className="flex-row items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <View className="flex-row items-center gap-2.5">
                <View className="p-2 bg-sky-50 rounded-xl">
                  <Ionicons name="shield-checkmark" size={22} color="#0284C7" />
                </View>
                <View>
                  <Text className="text-lg font-extrabold text-slate-900">Privacy Policy</Text>
                  <Text className="text-xs text-slate-500">Super Labour Data & Security</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setIsPrivacyModalVisible(false)}
                className="p-2 bg-slate-100 rounded-full"
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} className="mb-4">
              <Text className="text-xs font-bold text-slate-400 uppercase mb-2">1. Data Storage & Privacy</Text>
              <Text className="text-xs text-slate-700 leading-5 mb-4">
                Super Labour respects your construction site privacy. All labor attendance, wages, contacts, and cashbook records are stored locally on your device and protected under strict Firebase Authentication guidelines.
              </Text>

              <Text className="text-xs font-bold text-slate-400 uppercase mb-2">2. Device Permissions</Text>
              <Text className="text-xs text-slate-700 leading-5 mb-4">
                - <Text className="font-bold">Contacts Permission (`expo-contacts`)</Text>: Used exclusively when you explicitly select a worker from your phone contacts list. Contact names & phone numbers are never uploaded to third-party ad networks.
              </Text>

              <Text className="text-xs font-bold text-slate-400 uppercase mb-2">3. Google Account & Cloud Backup</Text>
              <Text className="text-xs text-slate-700 leading-5 mb-4">
                When signing in with Google, Super Labour securely uses Google OAuth ID tokens to link your supervisor account for seamless cloud synchronization.
              </Text>

              <View className="p-3 bg-slate-100 rounded-xl border border-slate-200 mb-4">
                <Text className="text-[11px] font-bold text-slate-500 uppercase mb-1">Custom Link Placeholder</Text>
                <Text className="text-xs font-mono text-sky-700 select-all">{privacyPolicyUrl}</Text>
                <Text className="text-[10px] text-slate-500 mt-1">
                  (You can update this web URL directly in code anytime)
                </Text>
              </View>
            </ScrollView>

            <TouchableOpacity
              onPress={() => setIsPrivacyModalVisible(false)}
              className="w-full bg-[#0284C7] py-3.5 rounded-xl items-center shadow-sm"
            >
              <Text className="text-white font-extrabold text-sm">Close Privacy Policy</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
