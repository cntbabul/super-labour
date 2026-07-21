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
import { useRouter } from 'expo-router';
import { useApp } from '../context/AppContext';
import { TransactionType } from '../types';

export default function AddTransactionRoute() {
  const router = useRouter();
  const { sites, addTransaction, selectedDate, isAuthenticated, isLoading } = useApp();

  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const timer = setTimeout(() => {
        router.replace('/(auth)/login' as any);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, isLoading]);
  const [type, setType] = useState<TransactionType>('INCOME');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [selectedSiteId, setSelectedSiteId] = useState<string>(
    sites.length > 0 ? sites[0].id : ''
  );
  const [showSiteModal, setShowSiteModal] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Required', 'Please enter transaction title');
      return;
    }
    if (!amount.trim() || isNaN(Number(amount))) {
      Alert.alert('Required', 'Please enter valid amount');
      return;
    }

    await addTransaction({
      title: title.trim(),
      amount: parseFloat(amount),
      type,
      siteId: selectedSiteId || null,
      date: selectedDate,
    });
    router.back();
  };

  const currentSite = sites.find((s) => s.id === selectedSiteId);

  return (
    <ScrollView className="flex-1 bg-[#F6F7FA] px-4 pt-6">
      <View className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 mb-8">
        <Text className="text-xl font-bold text-slate-800 mb-6">Add Transaction</Text>

        {/* Income / Expense Segmented Control */}
        <Text className="text-xs font-bold text-slate-500 uppercase mb-2">Transaction Type</Text>
        <View className="flex-row bg-slate-100 p-1 rounded-xl mb-5 border border-slate-200">
          <TouchableOpacity
            onPress={() => setType('INCOME')}
            className={`flex-1 py-3 rounded-lg items-center ${type === 'INCOME' ? 'bg-[#198754] shadow-sm' : ''
              }`}
          >
            <Text
              className={`font-extrabold text-sm ${type === 'INCOME' ? 'text-white' : 'text-slate-600'
                }`}
            >
              + INCOME
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setType('EXPENSE')}
            className={`flex-1 py-3 rounded-lg items-center ${type === 'EXPENSE' ? 'bg-[#DC3545] shadow-sm' : ''
              }`}
          >
            <Text
              className={`font-extrabold text-sm ${type === 'EXPENSE' ? 'text-white' : 'text-slate-600'
                }`}
            >
              - EXPENSE
            </Text>
          </TouchableOpacity>
        </View>

        {/* Title */}
        <Text className="text-xs font-bold text-slate-500 uppercase mb-2">
          Description / Title
        </Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder={
            type === 'INCOME'
              ? 'e.g. Client Advance Payment'
              : 'e.g. Material Purchase / Wage Payout'
          }
          placeholderTextColor="#94A3B8"
          className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-base text-slate-800 mb-5"
        />

        {/* Amount */}
        <Text className="text-xs font-bold text-slate-500 uppercase mb-2">Amount (₹)</Text>
        <TextInput
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          placeholder="0.00"
          placeholderTextColor="#94A3B8"
          className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-base text-slate-800 mb-5"
        />

        {/* Site Assignment Trigger */}
        <Text className="text-xs font-bold text-slate-500 uppercase mb-2">
          Work Site (Optional)
        </Text>
        <TouchableOpacity
          onPress={() => setShowSiteModal(true)}
          className="flex-row items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3.5 mb-6"
        >
          <Text className="text-base font-semibold text-slate-700">
            {currentSite ? currentSite.name : 'Select Work Site'}
          </Text>
          <Ionicons name="chevron-down" size={20} color="#64748B" />
        </TouchableOpacity>

        {/* Save Button */}
        <TouchableOpacity
          onPress={handleSave}
          className="bg-[#111328] py-4 rounded-xl items-center shadow-md active:opacity-90"
        >
          <Text className="text-white font-bold text-base">Save Transaction</Text>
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
            <Text className="text-lg font-bold text-slate-800 mb-4">Assign to Site</Text>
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
