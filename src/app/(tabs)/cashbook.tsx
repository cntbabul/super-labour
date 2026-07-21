import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../../context/AppContext';
import { Transaction } from '../../types';

export default function CashbookTabScreen() {
  const router = useRouter();
  const { transactions, sites, deleteTransaction } = useApp();
  const [filter, setFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');

  const totalIncome = transactions
    .filter((t) => t.type === 'INCOME')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalIncome - totalExpense;

  const filteredTransactions = transactions.filter((t) => {
    if (filter === 'INCOME') return t.type === 'INCOME';
    if (filter === 'EXPENSE') return t.type === 'EXPENSE';
    return true;
  });

  const handleDelete = (tx: Transaction) => {
    Alert.alert(
      'Delete Entry',
      `Delete "${tx.title}" of ₹${tx.amount}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteTransaction(tx.id),
        },
      ]
    );
  };

  const renderTransactionCard = ({ item }: { item: Transaction }) => {
    const site = sites.find((s) => s.id === item.siteId);
    const isIncome = item.type === 'INCOME';

    return (
      <View className="bg-white rounded-2xl p-4 mb-3 shadow-sm border border-slate-100 flex-row items-center justify-between">
        <View className="flex-row items-center flex-1 pr-2">
          {/* Icon Badge */}
          <View
            className={`w-11 h-11 rounded-xl items-center justify-center mr-3.5 ${isIncome ? 'bg-emerald-50 border border-emerald-100' : 'bg-rose-50 border border-rose-100'
              }`}
          >
            <Ionicons
              name={isIncome ? 'arrow-down-outline' : 'arrow-up-outline'}
              size={20}
              color={isIncome ? '#059669' : '#DC2626'}
            />
          </View>

          {/* Details */}
          <View className="flex-1">
            <Text className="text-base font-bold text-slate-800 mb-0.5" numberOfLines={1}>
              {item.title}
            </Text>

            <View className="flex-row items-center gap-2 flex-wrap">
              <Text className="text-xs text-slate-400 font-medium">{item.date}</Text>
              {site ? (
                <View className="bg-slate-100 px-2 py-0.5 rounded-md">
                  <Text className="text-xs font-semibold text-slate-600" numberOfLines={1}>
                    {site.name}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        {/* Amount & Delete */}
        <View className="items-end gap-1">
          <Text
            className={`text-base font-extrabold ${isIncome ? 'text-[#198754]' : 'text-[#DC3545]'
              }`}
          >
            {isIncome ? '+' : '-'}₹{item.amount.toLocaleString()}
          </Text>

          <TouchableOpacity onPress={() => handleDelete(item)} className="p-1">
            <Ionicons name="trash-outline" size={16} color="#94A3B8" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-[#F6F7FA]">
      {/* Financial Overview Cards Header */}
      <View className="p-4 bg-[#111328] pb-6 rounded-b-3xl shadow-md">
        <Text className="text-xs font-bold text-slate-400 uppercase mb-3">
          Cashbook Summary
        </Text>

        <View className="flex-row gap-3 mb-3">
          {/* Income Card */}
          <View className="flex-1 bg-emerald-500/10 border border-emerald-500/20 p-3.5 rounded-2xl">
            <Text className="text-xs font-semibold text-emerald-400 mb-1">Total Income</Text>
            <Text className="text-lg font-extrabold text-emerald-300">
              ₹{totalIncome.toLocaleString()}
            </Text>
          </View>

          {/* Expense Card */}
          <View className="flex-1 bg-rose-500/10 border border-rose-500/20 p-3.5 rounded-2xl">
            <Text className="text-xs font-semibold text-rose-400 mb-1">Total Expense</Text>
            <Text className="text-lg font-extrabold text-rose-300">
              ₹{totalExpense.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Net Balance Card */}
        <View className="bg-slate-800/80 border border-slate-700 p-4 rounded-2xl flex-row items-center justify-between">
          <View>
            <Text className="text-xs font-semibold text-slate-400">Net Cash Balance</Text>
            <Text className="text-2xl font-extrabold text-white">
              ₹{netBalance.toLocaleString()}
            </Text>
          </View>
          <View
            className={`px-3 py-1 rounded-full border ${netBalance >= 0
                ? 'bg-emerald-500/20 border-emerald-500/30'
                : 'bg-rose-500/20 border-rose-500/30'
              }`}
          >
            <Text
              className={`text-xs font-bold ${netBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
            >
              {netBalance >= 0 ? 'Positive' : 'Deficit'}
            </Text>
          </View>
        </View>
      </View>

      {/* Filter Tabs */}
      <View className="flex-row px-4 pt-4 gap-2">
        <TouchableOpacity
          onPress={() => setFilter('ALL')}
          className={`px-4 py-2 rounded-xl border ${filter === 'ALL'
              ? 'bg-[#111328] border-[#111328]'
              : 'bg-white border-slate-200'
            }`}
        >
          <Text
            className={`text-xs font-bold ${filter === 'ALL' ? 'text-white' : 'text-slate-600'
              }`}
          >
            All Entries
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setFilter('INCOME')}
          className={`px-4 py-2 rounded-xl border ${filter === 'INCOME'
              ? 'bg-[#198754] border-[#198754]'
              : 'bg-white border-slate-200'
            }`}
        >
          <Text
            className={`text-xs font-bold ${filter === 'INCOME' ? 'text-white' : 'text-slate-600'
              }`}
          >
            Income
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setFilter('EXPENSE')}
          className={`px-4 py-2 rounded-xl border ${filter === 'EXPENSE'
              ? 'bg-[#DC3545] border-[#DC3545]'
              : 'bg-white border-slate-200'
            }`}
        >
          <Text
            className={`text-xs font-bold ${filter === 'EXPENSE' ? 'text-white' : 'text-slate-600'
              }`}
          >
            Expense
          </Text>
        </TouchableOpacity>
      </View>

      {/* Transactions Feed */}
      <FlatList
        data={filteredTransactions}
        keyExtractor={(item) => item.id}
        renderItem={renderTransactionCard}
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
        ListEmptyComponent={
          <View className="items-center justify-center pt-12 px-4">
            <Ionicons name="card-outline" size={48} color="#CBD5E1" />
            <Text className="text-base font-semibold text-slate-600 mt-3">No transactions</Text>
            <Text className="text-xs text-slate-400 text-center mt-1">
              Tap + button to record income or expense.
            </Text>
          </View>
        }
      />

      {/* Floating Action Button (FAB) */}
      <TouchableOpacity
        onPress={() => router.push('/add-transaction')}
        activeOpacity={0.8}
        className="absolute bottom-20 right-6 w-14 h-14 bg-[#111328] rounded-full items-center justify-center shadow-lg shadow-navy-900/30 border border-slate-700"
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}
