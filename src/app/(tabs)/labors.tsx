import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../../context/AppContext';
import { Labor } from '../../types';

export default function LaborsTabScreen() {
  const router = useRouter();
  const { labors, sites, deleteLabor } = useApp();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLabors = labors.filter(
    (labor) =>
      labor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      labor.phone.includes(searchQuery)
  );

  const handleCall = (phone: string) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`);
  };

  const handleDelete = (labor: Labor) => {
    Alert.alert('Delete Worker', `Are you sure you want to remove ${labor.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteLabor(labor.id),
      },
    ]);
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const renderLaborCard = ({ item }: { item: Labor }) => {
    const site = sites.find((s) => s.id === item.siteId);

    return (
      <View className="bg-white rounded-2xl p-4 mb-3 shadow-sm border border-slate-100 flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => router.push(`/labor-details?id=${item.id}`)}
          activeOpacity={0.7}
          className="flex-row items-center flex-1 pr-2"
        >
          {/* Avatar Badge */}
          <View className="w-12 h-12 rounded-full bg-[#111328] items-center justify-center mr-3.5 shadow-sm">
            <Text className="text-white font-bold text-base">{getInitials(item.name)}</Text>
          </View>

          {/* Details */}
          <View className="flex-1">
            <Text className="text-base font-bold text-slate-800 mb-0.5" numberOfLines={1}>
              {item.name}
            </Text>
            <Text className="text-xs text-slate-500 font-medium mb-1.5">{item.phone}</Text>

            <View className="flex-row items-center gap-2 flex-wrap">
              <View className="bg-slate-100 px-2.5 py-0.5 rounded-md">
                <Text className="text-xs font-semibold text-slate-700">
                  ₹{item.dailySalary}/day
                </Text>
              </View>
              {site ? (
                <View className="bg-sky-50 px-2.5 py-0.5 rounded-md border border-sky-100">
                  <Text className="text-xs font-semibold text-sky-700" numberOfLines={1}>
                    {site.name}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </TouchableOpacity>


        {/* Action Buttons */}
        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => handleCall(item.phone)}
            className="w-10 h-10 bg-emerald-50 rounded-xl items-center justify-center border border-emerald-100"
          >
            <Ionicons name="call" size={18} color="#059669" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleDelete(item)}
            className="w-10 h-10 bg-slate-50 rounded-xl items-center justify-center border border-slate-100"
          >
            <Ionicons name="trash-outline" size={18} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-[#F6F7FA]">
      {/* Search Header */}
      <View className="px-4 pt-4 pb-2">
        <View className="flex-row items-center bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 shadow-sm">
          <Ionicons name="search" size={18} color="#64748B" className="mr-2" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search workers by name or phone..."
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

      {/* Labors List */}
      <FlatList
        data={filteredLabors}
        keyExtractor={(item) => item.id}
        renderItem={renderLaborCard}
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
        ListEmptyComponent={
          <View className="items-center justify-center pt-16 px-4">
            <Ionicons name="people-outline" size={48} color="#CBD5E1" />
            <Text className="text-base font-semibold text-slate-600 mt-3">No workers found</Text>
            <Text className="text-xs text-slate-400 text-center mt-1">
              Tap the + button to add a new worker.
            </Text>
          </View>
        }
      />

      {/* Floating Action Button (FAB) */}
      <TouchableOpacity
        onPress={() => router.push('/add-labor')}
        activeOpacity={0.8}
        className="absolute bottom-20 right-6 w-14 h-14 bg-[#111328] rounded-full items-center justify-center shadow-lg shadow-navy-900/30 border border-slate-700"
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}
