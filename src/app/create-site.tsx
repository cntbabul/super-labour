import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../context/AppContext';

const ICON_OPTIONS = [
  { name: 'business-outline', label: 'Construction' },
  { name: 'home-outline', label: 'Apartment' },
  { name: 'hammer-outline', label: 'Repair' },
  { name: 'construct-outline', label: 'Roofing' },
  { name: 'build-outline', label: 'Engineering' },
  { name: 'flash-outline', label: 'Electrical' },
];

export default function CreateSiteRoute() {
  const router = useRouter();
  const { addOrUpdateSite, isAuthenticated, isLoading } = useApp();

  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const timer = setTimeout(() => {
        router.replace('/(auth)/login' as any);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, isLoading]);
  const [name, setName] = useState('');
  const [iconName, setIconName] = useState('business-outline');
  const [defaultDailySalary, setDefaultDailySalary] = useState('800');
  const [defaultOvertimeRate, setDefaultOvertimeRate] = useState('100');
  const [showIconModal, setShowIconModal] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter site name');
      return;
    }
    await addOrUpdateSite({
      name: name.trim(),
      iconName,
      defaultDailySalary: parseFloat(defaultDailySalary) || 0,
      defaultOvertimeRate: parseFloat(defaultOvertimeRate) || 0,
    });
    router.back();
  };

  return (
    <ScrollView className="flex-1 bg-[#F6F7FA] px-4 pt-6">
      <View className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
        <Text className="text-xl font-bold text-slate-800 mb-6">Create New Site</Text>

        {/* Icon Picker Trigger */}
        <Text className="text-xs font-bold text-slate-500 uppercase mb-2">Select Icon</Text>
        <TouchableOpacity
          onPress={() => setShowIconModal(true)}
          className="flex-row items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3.5 mb-5"
        >
          <View className="flex-row items-center gap-3">
            <View className="w-10 h-10 rounded-lg bg-[#111328] items-center justify-center">
              <Ionicons name={iconName as any} size={22} color="#FFFFFF" />
            </View>
            <Text className="text-base font-semibold text-slate-700">
              {ICON_OPTIONS.find((i) => i.name === iconName)?.label || 'Icon'}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={20} color="#64748B" />
        </TouchableOpacity>

        {/* Project Name */}
        <Text className="text-xs font-bold text-slate-500 uppercase mb-2">Project / Site Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Grand Horizon Hostel"
          placeholderTextColor="#94A3B8"
          className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-base text-slate-800 mb-5"
        />

        {/* Default Salary per Day */}
        <Text className="text-xs font-bold text-slate-500 uppercase mb-2">Default Daily Wage (₹/day)</Text>
        <TextInput
          value={defaultDailySalary}
          onChangeText={setDefaultDailySalary}
          keyboardType="numeric"
          placeholder="800"
          placeholderTextColor="#94A3B8"
          className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-base text-slate-800 mb-5"
        />

        {/* Default Overtime Rate per Hour */}
        <Text className="text-xs font-bold text-slate-500 uppercase mb-2">Default Overtime Rate (₹/hr)</Text>
        <TextInput
          value={defaultOvertimeRate}
          onChangeText={setDefaultOvertimeRate}
          keyboardType="numeric"
          placeholder="100"
          placeholderTextColor="#94A3B8"
          className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-base text-slate-800 mb-6"
        />

        {/* Submit Button */}
        <TouchableOpacity
          onPress={handleCreate}
          className="bg-[#111328] py-4 rounded-xl items-center shadow-md active:opacity-90"
        >
          <Text className="text-white font-bold text-base">Save Site</Text>
        </TouchableOpacity>
      </View>

      {/* Icon Picker Modal */}
      <Modal visible={showIconModal} transparent animationType="slide">
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowIconModal(false)}
          className="flex-1 bg-black/50 justify-end"
        >
          <View className="bg-white rounded-t-3xl p-6">
            <Text className="text-lg font-bold text-slate-800 mb-4">Choose Category Icon</Text>
            <View className="flex-row flex-wrap gap-4 justify-between">
              {ICON_OPTIONS.map((item) => (
                <TouchableOpacity
                  key={item.name}
                  onPress={() => {
                    setIconName(item.name);
                    setShowIconModal(false);
                  }}
                  className={`w-[47%] flex-row items-center p-3.5 rounded-xl border ${iconName === item.name
                      ? 'border-[#111328] bg-slate-100'
                      : 'border-slate-200 bg-slate-50'
                    }`}
                >
                  <View className="w-8 h-8 rounded-md bg-[#111328] items-center justify-center mr-3">
                    <Ionicons name={item.name as any} size={18} color="#FFFFFF" />
                  </View>
                  <Text className="text-sm font-semibold text-slate-700">{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}
