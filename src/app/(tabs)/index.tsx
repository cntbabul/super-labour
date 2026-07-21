import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../../context/AppContext';
import { Site } from '../../types';

export default function SitesTabScreen() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, sites, labors, deleteSite } = useApp();
  const [searchQuery, setSearchQuery] = useState('');

  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const timer = setTimeout(() => {
        router.replace('/(auth)/login' as any);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, isLoading]);

  const filteredSites = sites.filter((site) =>
    site.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDelete = (site: Site) => {
    Alert.alert(
      'Delete Site',
      `Are you sure you want to delete "${site.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteSite(site.id),
        },
      ]
    );
  };

  const getInitials = (name?: string | null) => {
    if (!name) return 'S';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const renderSiteCard = ({ item }: { item: Site }) => {
    const assignedLaborCount = labors.filter((l) => l.siteId === item.id).length;

    return (
      <View className="bg-white rounded-2xl p-4 mb-3 shadow-sm border border-slate-100 flex-row items-center justify-between">
        <View className="flex-row items-center flex-1 pr-3">
          <View className="w-12 h-12 rounded-xl bg-[#111328] items-center justify-center mr-3.5 shadow-sm">
            <Ionicons name={(item.iconName || 'business-outline') as any} size={24} color="#FFFFFF" />
          </View>

          <View className="flex-1">
            <Text className="text-base font-bold text-slate-800 mb-1" numberOfLines={1}>
              {item.name}
            </Text>
            <View className="flex-row items-center gap-3">
              <View className="bg-sky-50 px-2.5 py-0.5 rounded-md border border-sky-100">
                <Text className="text-xs font-semibold text-sky-700">
                  {assignedLaborCount} {assignedLaborCount === 1 ? 'Labor' : 'Labors'}
                </Text>
              </View>
              <Text className="text-xs text-slate-500 font-medium">
                ₹{item.defaultDailySalary}/day
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => handleDelete(item)}
          className="p-2 bg-slate-50 rounded-lg border border-slate-100"
        >
          <Ionicons name="trash-outline" size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>
    );
  };

  const avatarBg = user?.avatarBg || '#0284C7';

  return (
    <View className="flex-1 bg-[#F6F7FA]">
      {/* Supervisor Dynamic Greeting Header */}
      <View className="px-4 pt-4 pb-1">
        <TouchableOpacity
          onPress={() => router.push('/(tabs)/settings')}
          activeOpacity={0.85}
          className="bg-[#111328] p-3.5 rounded-2xl flex-row items-center justify-between border border-slate-800 shadow-sm mb-3"
        >
          <View className="flex-row items-center gap-3 flex-1">
            {user?.photoURL ? (
              <Image
                source={{ uri: user.photoURL }}
                className="w-10 h-10 rounded-xl border border-sky-400"
              />
            ) : (
              <View
                style={{ backgroundColor: avatarBg }}
                className="w-10 h-10 rounded-xl items-center justify-center border border-white/20"
              >
                <Text className="text-sm font-extrabold text-white">
                  {getInitials(user?.displayName)}
                </Text>
              </View>
            )}
            <View className="flex-1">
              <Text className="text-[11px] font-bold text-sky-400 uppercase tracking-wider">
                {user?.role || 'Site Supervisor'}
              </Text>
              <Text className="text-base font-extrabold text-white" numberOfLines={1}>
                {user?.displayName || 'Supervisor'}
              </Text>
            </View>
          </View>
          <View className="bg-sky-500/20 px-2.5 py-1 rounded-lg border border-sky-400/30 flex-row items-center gap-1">
            <Text className="text-xs font-semibold text-sky-300">Profile</Text>
            <Ionicons name="chevron-forward" size={14} color="#38BDF8" />
          </View>
        </TouchableOpacity>

        {/* Search Header */}
        <View className="flex-row items-center bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 shadow-sm">
          <Ionicons name="search" size={18} color="#64748B" className="mr-2" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search work sites..."
            placeholderTextColor="#94A3B8"
            className="flex-1 text-base text-slate-800"
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Sites List */}
      <FlatList
        data={filteredSites}
        keyExtractor={(item) => item.id}
        renderItem={renderSiteCard}
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
        ListEmptyComponent={
          <View className="items-center justify-center pt-16 px-4">
            <Ionicons name="construct-outline" size={48} color="#CBD5E1" />
            <Text className="text-base font-semibold text-slate-600 mt-3">No sites found</Text>
            <Text className="text-xs text-slate-400 text-center mt-1">
              Tap the + button below to create a new work site.
            </Text>
          </View>
        }
      />

      {/* Floating Action Button (FAB) */}
      <TouchableOpacity
        onPress={() => router.push('/create-site')}
        activeOpacity={0.8}
        className="absolute bottom-20 right-6 w-14 h-14 bg-[#111328] rounded-full items-center justify-center shadow-lg shadow-navy-900/30 border border-slate-700"
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}
