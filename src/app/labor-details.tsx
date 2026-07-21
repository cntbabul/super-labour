import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useApp } from '../context/AppContext';
import { AttendanceStatus } from '../types';

// --- Local Helper Functions for Timezone-safe Dates ---
const parseDateStr = (dateStr: string) => {
  const parts = dateStr.split('-');
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  return new Date(year, month, day);
};

const formatDateStr = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getTodayStr = () => formatDateStr(new Date());

export default function LaborDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    labors,
    sites,
    attendance,
    transactions,
    updateAttendance,
    addTransaction,
    deleteLabor,
  } = useApp();

  const labor = labors.find((l) => l.id === id);
  const site = sites.find((s) => s.id === labor?.siteId);

  // View Mode: 'Monthly' | 'Weekly' | 'Daily'
  const [viewMode, setViewMode] = useState<'Monthly' | 'Weekly' | 'Daily'>('Daily');

  // Selected Reference Date (YYYY-MM-DD)
  const [currentDateStr, setCurrentDateStr] = useState<string>(getTodayStr());

  // Modals State
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [advanceAmount, setAdvanceAmount] = useState('');
  const [advanceNote, setAdvanceNote] = useState('Advance Wage Payout');

  const [showOtModal, setShowOtModal] = useState(false);
  const [selectedDayForOt, setSelectedDayForOt] = useState<string>(getTodayStr());
  const [customOtHours, setCustomOtHours] = useState('2');

  if (!labor) {
    return (
      <View className="flex-1 bg-[#F6F7FA] items-center justify-center p-4">
        <Ionicons name="person-circle-outline" size={64} color="#94A3B8" />
        <Text className="text-lg font-bold text-slate-700 mt-2">Worker Not Found</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="mt-4 px-6 py-2.5 bg-[#111328] rounded-xl"
        >
          <Text className="text-white font-bold">Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- Range Calculators ---
  const activeDateObj = useMemo(() => parseDateStr(currentDateStr), [currentDateStr]);

  // 7-day Week List (Monday to Sunday)
  const weekDayStrings = useMemo(() => {
    const dayOfWeek = activeDateObj.getDay(); // 0 = Sun, 1 = Mon...
    const distToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(activeDateObj);
    monday.setDate(activeDateObj.getDate() + distToMon);

    const days: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      days.push(formatDateStr(d));
    }
    return days;
  }, [activeDateObj]);

  // Month Days List
  const monthDayStrings = useMemo(() => {
    const year = activeDateObj.getFullYear();
    const month = activeDateObj.getMonth();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const days: string[] = [];
    for (let d = 1; d <= totalDays; d++) {
      const dateObj = new Date(year, month, d);
      days.push(formatDateStr(dateObj));
    }
    return days;
  }, [activeDateObj]);

  // Active Date Set based on current View Mode
  const activeDatesSet = useMemo(() => {
    if (viewMode === 'Daily') {
      return new Set([currentDateStr]);
    } else if (viewMode === 'Weekly') {
      return new Set(weekDayStrings);
    } else {
      return new Set(monthDayStrings);
    }
  }, [viewMode, currentDateStr, weekDayStrings, monthDayStrings]);

  // Date Navigation Steppers
  const handlePrevDate = () => {
    const d = parseDateStr(currentDateStr);
    if (viewMode === 'Daily') {
      d.setDate(d.getDate() - 1);
    } else if (viewMode === 'Weekly') {
      d.setDate(d.getDate() - 7);
    } else if (viewMode === 'Monthly') {
      d.setMonth(d.getMonth() - 1);
    }
    setCurrentDateStr(formatDateStr(d));
  };

  const handleNextDate = () => {
    const d = parseDateStr(currentDateStr);
    if (viewMode === 'Daily') {
      d.setDate(d.getDate() + 1);
    } else if (viewMode === 'Weekly') {
      d.setDate(d.getDate() + 7);
    } else if (viewMode === 'Monthly') {
      d.setMonth(d.getMonth() + 1);
    }
    setCurrentDateStr(formatDateStr(d));
  };

  // --- Filtered Attendance & Advance Records ---
  const laborAttendanceRecords = useMemo(() => {
    return attendance.filter((a) => a.laborId === labor.id);
  }, [attendance, labor.id]);

  const activePeriodAttendance = useMemo(() => {
    return laborAttendanceRecords.filter((a) => activeDatesSet.has(a.date));
  }, [laborAttendanceRecords, activeDatesSet]);

  const laborAdvances = useMemo(() => {
    return transactions.filter(
      (t) =>
        t.type === 'EXPENSE' &&
        (t.laborId === labor.id || t.title.toLowerCase().includes(labor.name.toLowerCase())) &&
        activeDatesSet.has(t.date)
    );
  }, [transactions, labor.id, labor.name, activeDatesSet]);

  // Active Period Metrics
  const presentCount = activePeriodAttendance.filter((a) => a.status === 'PRESENT').length;
  const absentCount = activePeriodAttendance.filter((a) => a.status === 'ABSENT').length;
  const totalOtHours = activePeriodAttendance.reduce((sum, a) => sum + (a.overtimeHours || 0), 0);
  const totalAdvancePaid = laborAdvances.reduce((sum, t) => sum + (t.amount || 0), 0);

  // Status handler
  const handleSetStatus = (targetDateStr: string, status: AttendanceStatus, otHours?: number) => {
    const existing = laborAttendanceRecords.find((a) => a.date === targetDateStr);
    const finalOt = otHours !== undefined ? otHours : existing ? existing.overtimeHours : 0;
    updateAttendance(
      labor.id,
      labor.siteId || 'default-site',
      status,
      finalOt,
      labor.dailySalary,
      labor.overtimeRate
    );
  };

  const handleApplyCustomOt = () => {
    const hours = parseFloat(customOtHours) || 0;
    const existing = laborAttendanceRecords.find((a) => a.date === selectedDayForOt);
    const currentStatus = existing ? existing.status : 'PRESENT';
    updateAttendance(
      labor.id,
      labor.siteId || 'default-site',
      currentStatus,
      hours,
      labor.dailySalary,
      labor.overtimeRate
    );
    setShowOtModal(false);
  };

  const handleSaveAdvance = async () => {
    const amt = parseFloat(advanceAmount);
    if (!amt || amt <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid advance amount');
      return;
    }
    await addTransaction({
      siteId: labor.siteId || null,
      laborId: labor.id,
      title: `Advance to ${labor.name}: ${advanceNote}`,
      amount: amt,
      type: 'EXPENSE',
      date: currentDateStr,
    });
    setAdvanceAmount('');
    setShowAdvanceModal(false);
    Alert.alert('Advance Recorded', `₹${amt} advance payout saved`);
  };

  // Header Date Range Label
  const formatHeaderDateLabel = () => {
    const todayStr = getTodayStr();
    if (viewMode === 'Daily') {
      const dayName = activeDateObj.toLocaleDateString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      return currentDateStr === todayStr ? `Today, ${dayName}` : dayName;
    } else if (viewMode === 'Weekly') {
      const monObj = parseDateStr(weekDayStrings[0]);
      const sunObj = parseDateStr(weekDayStrings[6]);
      const monLabel = monObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
      const sunLabel = sunObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
      return `${monLabel} - ${sunLabel}`;
    } else {
      return activeDateObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
  };

  return (
    <View className="flex-1 bg-[#F6F7FA]">
      <StatusBar barStyle="light-content" backgroundColor="#111328" />

      {/* --- Top Navy Header --- */}
      <View className="bg-[#111328] pt-12 pb-5 px-4">
        <View className="flex-row items-center justify-between mb-4">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 rounded-xl bg-white/10 items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          <View className="items-center flex-1 mx-3">
            <Text className="text-xl font-extrabold text-white" numberOfLines={1}>
              {labor.name}
            </Text>
            <Text className="text-xs text-sky-300 font-medium">{labor.phone}</Text>
          </View>

          <TouchableOpacity
            onPress={() =>
              Alert.alert('Worker Options', `Manage worker ${labor.name}`, [
                {
                  text: 'Delete Worker',
                  style: 'destructive',
                  onPress: () => {
                    deleteLabor(labor.id);
                    router.back();
                  },
                },
                { text: 'Cancel', style: 'cancel' },
              ])
            }
            className="w-10 h-10 rounded-xl bg-white/10 items-center justify-center"
          >
            <Ionicons name="create-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* --- Dynamic Summary Cards --- */}
        <View className="bg-white rounded-2xl p-4 flex-row items-center justify-around shadow-sm border border-slate-100">
          <View className="items-center border-r border-slate-100 pr-3 flex-1">
            <Text className="text-lg font-black text-emerald-600">{presentCount}</Text>
            <Text className="text-xs font-bold text-emerald-700 mt-0.5">Present</Text>
          </View>
          <View className="items-center border-r border-slate-100 pr-3 flex-1">
            <Text className="text-lg font-black text-rose-600">{absentCount}</Text>
            <Text className="text-xs font-bold text-rose-700 mt-0.5">Absent</Text>
          </View>
          <View className="items-center border-r border-slate-100 pr-3 flex-1">
            <Text className="text-lg font-black text-amber-600">{totalOtHours}h</Text>
            <Text className="text-xs font-bold text-amber-700 mt-0.5">OT</Text>
          </View>
          <View className="items-center flex-1">
            <Text className="text-lg font-black text-amber-800">₹{totalAdvancePaid}</Text>
            <Text className="text-xs font-bold text-amber-900 mt-0.5">Advance</Text>
          </View>
        </View>
      </View>

      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 60 }}>
        {/* --- Site Badge --- */}
        <View className="mb-3 flex-row">
          <View className="bg-slate-200 px-3 py-1.5 rounded-lg flex-row items-center gap-1.5">
            <Ionicons name="location-sharp" size={14} color="#475569" />
            <Text className="text-xs font-bold text-slate-700">
              Site: {site ? site.name : 'Unassigned'}
            </Text>
          </View>
        </View>

        {/* --- Time Mode Tabs (Monthly | Weekly | Daily) --- */}
        <View className="bg-slate-200 p-1.5 rounded-2xl flex-row items-center mb-4">
          {(['Monthly', 'Weekly', 'Daily'] as const).map((mode) => {
            const isActive = viewMode === mode;
            return (
              <TouchableOpacity
                key={mode}
                onPress={() => setViewMode(mode)}
                className={`flex-1 py-2.5 rounded-xl items-center justify-center ${
                  isActive ? 'bg-[#111328] shadow-sm' : ''
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    isActive ? 'text-white' : 'text-slate-600'
                  }`}
                >
                  {mode}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* --- Date Stepper --- */}
        <View className="bg-white rounded-xl p-3 flex-row items-center justify-between mb-4 border border-slate-100 shadow-sm">
          <TouchableOpacity
            onPress={handlePrevDate}
            className="p-2 bg-slate-100 rounded-lg"
          >
            <Ionicons name="chevron-back" size={18} color="#334155" />
          </TouchableOpacity>

          <Text className="text-sm font-extrabold text-slate-800">
            {formatHeaderDateLabel()}
          </Text>

          <TouchableOpacity
            onPress={handleNextDate}
            className="p-2 bg-slate-100 rounded-lg"
          >
            <Ionicons name="chevron-forward" size={18} color="#334155" />
          </TouchableOpacity>
        </View>

        {/* ==================== 1. DAILY VIEW ==================== */}
        {viewMode === 'Daily' && (() => {
          const currentRecord = laborAttendanceRecords.find((a) => a.date === currentDateStr);
          const currentStatus = currentRecord ? currentRecord.status : 'OFF';
          const currentOt = currentRecord ? currentRecord.overtimeHours : 0;
          const currentPay = currentRecord ? currentRecord.calculatedPay : 0;

          return (
            <View className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
              <Text className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-3">
                Attendance for {parseDateStr(currentDateStr).toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
              </Text>

              {/* Status Pills */}
              <View className="flex-row items-center justify-between gap-2 mb-4">
                <TouchableOpacity
                  onPress={() => handleSetStatus(currentDateStr, 'PRESENT')}
                  className={`flex-1 py-3 rounded-xl border items-center justify-center ${
                    currentStatus === 'PRESENT'
                      ? 'bg-emerald-100 border-emerald-500 shadow-sm'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      currentStatus === 'PRESENT' ? 'text-emerald-800' : 'text-slate-600'
                    }`}
                  >
                    Present
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleSetStatus(currentDateStr, 'ABSENT')}
                  className={`flex-1 py-3 rounded-xl border items-center justify-center ${
                    currentStatus === 'ABSENT'
                      ? 'bg-rose-100 border-rose-500 shadow-sm'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      currentStatus === 'ABSENT' ? 'text-rose-800' : 'text-slate-600'
                    }`}
                  >
                    Absent
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setSelectedDayForOt(currentDateStr);
                    setCustomOtHours(String(currentOt || 2));
                    setShowOtModal(true);
                  }}
                  className={`flex-1 py-3 rounded-xl border items-center justify-center ${
                    currentOt > 0
                      ? 'bg-amber-100 border-amber-500 shadow-sm'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      currentOt > 0 ? 'text-amber-800' : 'text-slate-600'
                    }`}
                  >
                    OT {currentOt > 0 ? `(${currentOt}h)` : ''}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleSetStatus(currentDateStr, 'OFF')}
                  className={`flex-1 py-3 rounded-xl border items-center justify-center ${
                    currentStatus === 'OFF'
                      ? 'bg-slate-300 border-slate-500 shadow-sm'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      currentStatus === 'OFF' ? 'text-slate-800' : 'text-slate-600'
                    }`}
                  >
                    Off
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Calculated Daily Wage */}
              <View className="bg-slate-50 p-3.5 rounded-xl flex-row items-center justify-between mb-4 border border-slate-100">
                <Text className="text-xs font-bold text-slate-600">Calculated Wages:</Text>
                <Text className="text-base font-black text-[#111328]">₹{currentPay}</Text>
              </View>

              {/* Give Advance Button */}
              <TouchableOpacity
                onPress={() => setShowAdvanceModal(true)}
                className="w-full py-3.5 bg-slate-50 rounded-xl border border-slate-200 flex-row items-center justify-center gap-2 shadow-sm"
              >
                <Ionicons name="cash-outline" size={18} color="#111328" />
                <Text className="text-sm font-bold text-[#111328]">₹ Give Advance</Text>
              </TouchableOpacity>
            </View>
          );
        })()}

        {/* ==================== 2. WEEKLY VIEW ==================== */}
        {viewMode === 'Weekly' && (
          <View>
            <Text className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-2">
              7-Day Weekly Attendance (Tap day to toggle status)
            </Text>
            {weekDayStrings.map((dStr) => {
              const dObj = parseDateStr(dStr);
              const dayName = dObj.toLocaleDateString('en-US', { weekday: 'short' });
              const dateLabel = dObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
              const rec = laborAttendanceRecords.find((a) => a.date === dStr);
              const status: AttendanceStatus = rec ? rec.status : 'OFF';

              return (
                <View
                  key={dStr}
                  className="bg-white p-3.5 rounded-2xl border border-slate-100 flex-row items-center justify-between mb-2 shadow-sm"
                >
                  <View>
                    <Text className="text-sm font-bold text-slate-800">
                      {dayName}, {dateLabel}
                    </Text>
                    <Text className="text-xs text-slate-500 font-medium mt-0.5">
                      Wages: ₹{rec?.calculatedPay || 0} {rec?.overtimeHours ? `| OT: ${rec.overtimeHours}h` : ''}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2">
                    <TouchableOpacity
                      onPress={() => {
                        const nextStatus: AttendanceStatus =
                          status === 'PRESENT' ? 'ABSENT' : status === 'ABSENT' ? 'HALF_DAY' : status === 'HALF_DAY' ? 'OFF' : 'PRESENT';
                        handleSetStatus(dStr, nextStatus);
                      }}
                      className={`px-3.5 py-2 rounded-xl border ${
                        status === 'PRESENT'
                          ? 'bg-emerald-100 border-emerald-400'
                          : status === 'ABSENT'
                          ? 'bg-rose-100 border-rose-400'
                          : status === 'HALF_DAY'
                          ? 'bg-amber-100 border-amber-400'
                          : 'bg-slate-100 border-slate-200'
                      }`}
                    >
                      <Text
                        className={`text-xs font-extrabold ${
                          status === 'PRESENT'
                            ? 'text-emerald-800'
                            : status === 'ABSENT'
                            ? 'text-rose-800'
                            : status === 'HALF_DAY'
                            ? 'text-amber-800'
                            : 'text-slate-600'
                        }`}
                      >
                        {status}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* ==================== 3. MONTHLY VIEW ==================== */}
        {viewMode === 'Monthly' && (
          <View>
            <Text className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-2">
              Monthly Attendance ({activeDateObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })})
            </Text>
            {monthDayStrings.map((dStr) => {
              const dObj = parseDateStr(dStr);
              const dayNum = dObj.getDate();
              const dayName = dObj.toLocaleDateString('en-US', { weekday: 'short' });
              const dateLabel = dObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
              const rec = laborAttendanceRecords.find((a) => a.date === dStr);
              const status: AttendanceStatus = rec ? rec.status : 'OFF';

              return (
                <View
                  key={dStr}
                  className="bg-white p-3.5 rounded-2xl border border-slate-100 flex-row items-center justify-between mb-2 shadow-sm"
                >
                  <View className="flex-row items-center gap-3">
                    <View className="w-9 h-9 rounded-xl bg-[#111328] items-center justify-center">
                      <Text className="text-xs font-black text-white">{dayNum}</Text>
                    </View>
                    <View>
                      <Text className="text-sm font-bold text-slate-800">
                        {dayName}, {dateLabel}
                      </Text>
                      <Text className="text-xs text-slate-500">
                        ₹{rec?.calculatedPay || 0} {rec?.overtimeHours ? `| OT: ${rec.overtimeHours}h` : ''}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => {
                      const nextStatus: AttendanceStatus =
                        status === 'PRESENT' ? 'ABSENT' : status === 'ABSENT' ? 'HALF_DAY' : status === 'HALF_DAY' ? 'OFF' : 'PRESENT';
                      handleSetStatus(dStr, nextStatus);
                    }}
                    className={`px-3 py-1.5 rounded-xl border ${
                      status === 'PRESENT'
                        ? 'bg-emerald-100 border-emerald-400'
                        : status === 'ABSENT'
                        ? 'bg-rose-100 border-rose-400'
                        : status === 'HALF_DAY'
                        ? 'bg-amber-100 border-amber-400'
                        : 'bg-slate-100 border-slate-200'
                    }`}
                  >
                    <Text
                      className={`text-xs font-extrabold ${
                        status === 'PRESENT'
                          ? 'text-emerald-800'
                          : status === 'ABSENT'
                          ? 'text-rose-800'
                          : status === 'HALF_DAY'
                          ? 'text-amber-800'
                          : 'text-slate-600'
                      }`}
                    >
                      {status}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* --- Advance Payment Modal --- */}
      <Modal visible={showAdvanceModal} transparent animationType="slide">
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-white rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-black text-slate-800">Give Advance Payout</Text>
              <TouchableOpacity onPress={() => setShowAdvanceModal(false)}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text className="text-xs font-bold text-slate-500 mb-1">Advance Amount (₹)</Text>
            <TextInput
              value={advanceAmount}
              onChangeText={setAdvanceAmount}
              keyboardType="numeric"
              placeholder="e.g. 500"
              className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-base font-bold text-slate-800 mb-4"
            />

            <Text className="text-xs font-bold text-slate-500 mb-1">Note / Description</Text>
            <TextInput
              value={advanceNote}
              onChangeText={setAdvanceNote}
              placeholder="e.g. Weekly advance for food"
              className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-sm text-slate-800 mb-6"
            />

            <TouchableOpacity
              onPress={handleSaveAdvance}
              className="w-full py-3.5 bg-[#111328] rounded-xl items-center"
            >
              <Text className="text-white font-bold text-base">Confirm Payout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* --- OT Stepper Modal --- */}
      <Modal visible={showOtModal} transparent animationType="fade">
        <View className="flex-1 bg-black/60 items-center justify-center p-4">
          <View className="bg-white w-full max-w-sm rounded-3xl p-6 items-center">
            <Text className="text-lg font-black text-slate-800 mb-2">Overtime (OT) Hours</Text>
            <Text className="text-xs text-slate-500 text-center mb-4">
              Enter extra overtime hours worked by {labor.name} on {selectedDayForOt}
            </Text>

            <TextInput
              value={customOtHours}
              onChangeText={setCustomOtHours}
              keyboardType="numeric"
              className="bg-slate-50 w-full p-4 rounded-xl border border-slate-200 text-center text-2xl font-black text-[#111328] mb-6"
            />

            <View className="flex-row gap-3 w-full">
              <TouchableOpacity
                onPress={() => setShowOtModal(false)}
                className="flex-1 py-3 bg-slate-100 rounded-xl items-center"
              >
                <Text className="font-bold text-slate-700">Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleApplyCustomOt}
                className="flex-1 py-3 bg-[#111328] rounded-xl items-center"
              >
                <Text className="font-bold text-white">Save OT</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
