import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Contacts from 'expo-contacts';
import { useRouter } from 'expo-router';
import { useApp } from '../context/AppContext';

export default function AddLaborRoute() {
  const router = useRouter();
  const { sites, addOrUpdateLabor, isAuthenticated, isLoading } = useApp();

  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const timer = setTimeout(() => {
        router.replace('/(auth)/login' as any);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, isLoading]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dailySalary, setDailySalary] = useState('800');
  const [overtimeRate, setOvertimeRate] = useState('100');
  const [upiId, setUpiId] = useState('');
  const [selectedSiteId, setSelectedSiteId] = useState<string>(
    sites.length > 0 ? sites[0].id : ''
  );
  const [showSiteModal, setShowSiteModal] = useState(false);

  const handleImportContact = async () => {
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status === 'granted') {
        const { data } = await Contacts.getContactsAsync({
          fields: [Contacts.Fields.PhoneNumbers],
        });

        if (data.length > 0) {
          const contactWithPhone = data.find(
            (c) => c.phoneNumbers && c.phoneNumbers.length > 0
          );
          if (contactWithPhone && contactWithPhone.phoneNumbers?.[0]?.number) {
            setName(contactWithPhone.name || '');
            setPhone(contactWithPhone.phoneNumbers[0].number);
            Alert.alert('Contact Imported', `Imported ${contactWithPhone.name}`);
          } else {
            Alert.alert('No Phone', 'Selected contact has no phone number');
          }
        } else {
          Alert.alert('No Contacts', 'No contacts found on device');
        }
      } else {
        Alert.alert('Permission Denied', 'Contacts permission is required');
      }
    } catch (e) {
      Alert.alert('Contacts', 'Failed to pick contact');
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter labor name');
      return;
    }
    if (!phone.trim()) {
      Alert.alert('Required', 'Please enter phone number');
      return;
    }

    await addOrUpdateLabor({
      name: name.trim(),
      phone: phone.trim(),
      dailySalary: parseFloat(dailySalary) || 0,
      overtimeRate: parseFloat(overtimeRate) || 0,
      upiId: upiId.trim(),
      siteId: selectedSiteId || null,
    });
    router.back();
  };

  const currentSite = sites.find((s) => s.id === selectedSiteId);

  return (
    <ScrollView className="flex-1 bg-[#F6F7FA] px-4 pt-6">
      <View className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 mb-8">
        <Text className="text-xl font-bold text-slate-800 mb-6">Add New Labor</Text>

        {/* Worker Name & From Contacts Button */}
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-xs font-bold text-slate-500 uppercase">Worker Name</Text>
          <TouchableOpacity
            onPress={handleImportContact}
            className="flex-row items-center gap-1.5 bg-sky-50 px-3 py-1 rounded-full border border-sky-100"
          >
            <Ionicons name="people-outline" size={14} color="#0284C7" />
            <Text className="text-xs font-bold text-sky-700">From Contacts</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Rajesh Kumar"
          placeholderTextColor="#94A3B8"
          className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-base text-slate-800 mb-5"
        />

        {/* Phone Number */}
        <Text className="text-xs font-bold text-slate-500 uppercase mb-2">Phone Number</Text>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="+91 98765 43210"
          placeholderTextColor="#94A3B8"
          className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-base text-slate-800 mb-5"
        />

        {/* Assign Site Dropdown Trigger */}
        <Text className="text-xs font-bold text-slate-500 uppercase mb-2">Assigned Work Site</Text>
        <TouchableOpacity
          onPress={() => setShowSiteModal(true)}
          className="flex-row items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3.5 mb-5"
        >
          <Text className="text-base font-semibold text-slate-700">
            {currentSite ? currentSite.name : 'Select Work Site'}
          </Text>
          <Ionicons name="chevron-down" size={20} color="#64748B" />
        </TouchableOpacity>

        {/* Daily Salary & Overtime Rate Row */}
        <View className="flex-row gap-3 mb-5">
          <View className="flex-1">
            <Text className="text-xs font-bold text-slate-500 uppercase mb-2">
              Daily Wage (₹/day)
            </Text>
            <TextInput
              value={dailySalary}
              onChangeText={setDailySalary}
              keyboardType="numeric"
              placeholder="800"
              placeholderTextColor="#94A3B8"
              className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-base text-slate-800"
            />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-bold text-slate-500 uppercase mb-2">
              OT Rate (₹/hr)
            </Text>
            <TextInput
              value={overtimeRate}
              onChangeText={setOvertimeRate}
              keyboardType="numeric"
              placeholder="100"
              placeholderTextColor="#94A3B8"
              className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-base text-slate-800"
            />
          </View>
        </View>

        {/* UPI ID */}
        <Text className="text-xs font-bold text-slate-500 uppercase mb-2">UPI ID (Optional)</Text>
        <TextInput
          value={upiId}
          onChangeText={setUpiId}
          placeholder="e.g. rajesh@upi"
          placeholderTextColor="#94A3B8"
          className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-base text-slate-800 mb-6"
        />

        {/* Submit Button */}
        <TouchableOpacity
          onPress={handleSave}
          className="bg-[#111328] py-4 rounded-xl items-center shadow-md active:opacity-90"
        >
          <Text className="text-white font-bold text-base">Save Labor</Text>
        </TouchableOpacity>
      </View>

      {/* Select Site Modal */}
      <Modal visible={showSiteModal} transparent animationType="slide">
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowSiteModal(false)}
          className="flex-1 bg-black/50 justify-end"
        >
          <View className="bg-white rounded-t-3xl p-6">
            <Text className="text-lg font-bold text-slate-800 mb-4">Select Assigned Site</Text>
            <ScrollView className="max-h-72">
              {sites.map((site) => (
                <TouchableOpacity
                  key={site.id}
                  onPress={() => {
                    setSelectedSiteId(site.id);
                    setShowSiteModal(false);
                  }}
                  className={`flex-row items-center p-3.5 rounded-xl mb-2 border ${selectedSiteId === site.id
                      ? 'border-[#111328] bg-slate-100'
                      : 'border-slate-200 bg-slate-50'
                    }`}
                >
                  <Ionicons name="business-outline" size={20} color="#111328" className="mr-3" />
                  <Text className="text-base font-semibold text-slate-800">{site.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}
