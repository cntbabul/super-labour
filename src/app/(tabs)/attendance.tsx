import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../../context/AppContext';
import { AttendanceStatus, Labor } from '../../types';

export default function AttendanceTabScreen() {
  const router = useRouter();
  const {
    sites,
    labors,
    attendance,
    selectedDate,
    setSelectedDate,
    updateAttendance,
  } = useApp();


  const [expandedSiteIds, setExpandedSiteIds] = useState<Record<string, boolean>>({
    [sites[0]?.id || '']: true,
  });

  const changeDate = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  const toggleSiteAccordion = (siteId: string) => {
    setExpandedSiteIds((prev) => ({
      ...prev,
      [siteId]: !prev[siteId],
    }));
  };

  const dateAttendanceMap = attendance
    .filter((a) => a.date === selectedDate)
    .reduce((acc, item) => {
      acc[item.laborId] = item;
      return acc;
    }, {} as Record<string, typeof attendance[0]>);

  let presentCount = 0;
  let absentCount = 0;
  let halfDayCount = 0;
  let totalOtHours = 0;
  let totalPay = 0;

  labors.forEach((labor) => {
    const record = dateAttendanceMap[labor.id];
    if (record) {
      if (record.status === 'PRESENT') presentCount++;
      else if (record.status === 'ABSENT') absentCount++;
      else if (record.status === 'HALF_DAY') halfDayCount++;
      totalOtHours += record.overtimeHours || 0;
      totalPay += record.calculatedPay || 0;
    }
  });

  const handleStatusChange = (
    labor: Labor,
    siteId: string,
    newStatus: AttendanceStatus
  ) => {
    const record = dateAttendanceMap[labor.id];
    const currentOt = record ? record.overtimeHours : 0;
    updateAttendance(
      labor.id,
      siteId,
      newStatus,
      currentOt,
      labor.dailySalary,
      labor.overtimeRate
    );
  };

  const handleOtChange = (labor: Labor, siteId: string, delta: number) => {
    const record = dateAttendanceMap[labor.id];
    const currentStatus = record ? record.status : 'PRESENT';
    const currentOt = record ? record.overtimeHours : 0;
    const newOt = Math.max(0, currentOt + delta);
    updateAttendance(
      labor.id,
      siteId,
      currentStatus,
      newOt,
      labor.dailySalary,
      labor.overtimeRate
    );
  };

  const formatDateLabel = (dateStr: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    if (dateStr === todayStr) return 'Today';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <ScrollView className="flex-1 bg-[#F6F7FA]">
      {/* Date Selector Header */}
      <View className="bg-[#111328] px-4 py-3 flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => changeDate(-1)}
          className="w-10 h-10 rounded-full bg-slate-800/80 items-center justify-center border border-slate-700"
        >
          <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>

        <View className="items-center">
          <Text className="text-white font-extrabold text-lg">
            {formatDateLabel(selectedDate)}
          </Text>
          <Text className="text-slate-400 text-xs font-medium">{selectedDate}</Text>
        </View>

        <TouchableOpacity
          onPress={() => changeDate(1)}
          className="w-10 h-10 rounded-full bg-slate-800/80 items-center justify-center border border-slate-700"
        >
          <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Top Metrics Summary Bar */}
      <View className="bg-white mx-4 mt-4 p-4 rounded-2xl border border-slate-100 shadow-sm">
        <Text className="text-xs font-bold text-slate-400 uppercase mb-3">Daily Attendance Overview</Text>
        <View className="flex-row items-center justify-between">
          <View className="items-center">
            <View className="w-10 h-10 rounded-xl bg-[#D1E7DD] items-center justify-center mb-1">
              <Text className="font-extrabold text-[#0F5132] text-sm">{presentCount}</Text>
            </View>
            <Text className="text-xs font-semibold text-slate-600">Present</Text>
          </View>

          <View className="items-center">
            <View className="w-10 h-10 rounded-xl bg-[#F8D7DA] items-center justify-center mb-1">
              <Text className="font-extrabold text-[#842029] text-sm">{absentCount}</Text>
            </View>
            <Text className="text-xs font-semibold text-slate-600">Absent</Text>
          </View>

          <View className="items-center">
            <View className="w-10 h-10 rounded-xl bg-[#FFF3CD] items-center justify-center mb-1">
              <Text className="font-extrabold text-[#664D03] text-sm">{halfDayCount}</Text>
            </View>
            <Text className="text-xs font-semibold text-slate-600">Half Day</Text>
          </View>

          <View className="items-center">
            <View className="w-10 h-10 rounded-xl bg-slate-100 items-center justify-center mb-1">
              <Text className="font-extrabold text-slate-700 text-sm">{totalOtHours}h</Text>
            </View>
            <Text className="text-xs font-semibold text-slate-600">OT Total</Text>
          </View>

          <View className="items-center">
            <View className="w-10 h-10 rounded-xl bg-sky-100 items-center justify-center mb-1">
              <Text className="font-extrabold text-sky-800 text-xs">₹{totalPay}</Text>
            </View>
            <Text className="text-xs font-semibold text-slate-600">Total Pay</Text>
          </View>
        </View>
      </View>

      {/* Accordion Grouped by Sites */}
      <View className="p-4">
        {sites.map((site) => {
          const siteLabors = labors.filter((l) => l.siteId === site.id);
          const isExpanded = expandedSiteIds[site.id] ?? true;

          return (
            <View
              key={site.id}
              className="bg-white rounded-2xl mb-4 border border-slate-100 shadow-sm overflow-hidden"
            >
              {/* Accordion Site Header */}
              <TouchableOpacity
                onPress={() => toggleSiteAccordion(site.id)}
                className="flex-row items-center justify-between p-4 bg-slate-50 border-b border-slate-100"
              >
                <View className="flex-row items-center gap-3">
                  <View className="w-8 h-8 rounded-lg bg-[#111328] items-center justify-center">
                    <Ionicons
                      name={(site.iconName || 'business-outline') as any}
                      size={16}
                      color="#FFFFFF"
                    />
                  </View>
                  <View>
                    <Text className="text-base font-bold text-slate-800">{site.name}</Text>
                    <Text className="text-xs text-slate-500 font-medium">
                      {siteLabors.length} {siteLabors.length === 1 ? 'Worker' : 'Workers'}
                    </Text>
                  </View>
                </View>
                <Ionicons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color="#64748B"
                />
              </TouchableOpacity>

              {/* Accordion Worker Body */}
              {isExpanded ? (
                <View className="p-4">
                  {siteLabors.length === 0 ? (
                    <Text className="text-xs text-slate-400 italic py-2">
                      No workers assigned to this site.
                    </Text>
                  ) : (
                    siteLabors.map((labor) => {
                      const record = dateAttendanceMap[labor.id];
                      const status: AttendanceStatus = record ? record.status : 'PRESENT';
                      const ot = record ? record.overtimeHours : 0;
                      const calculatedPay = record ? record.calculatedPay : labor.dailySalary;

                      return (
                        <View
                          key={labor.id}
                          className="py-3 border-b border-slate-100 last:border-b-0"
                        >
                          <View className="flex-row items-center justify-between mb-2">
                            <TouchableOpacity
                              onPress={() => router.push(`/labor-details?id=${labor.id}`)}
                              activeOpacity={0.7}
                              className="flex-1 pr-2 flex-row items-center justify-between"
                            >
                              <View>
                                <View className="flex-row items-center gap-1.5">
                                  <Text className="text-base font-bold text-slate-800">
                                    {labor.name}
                                  </Text>
                                  <Ionicons name="chevron-forward-circle" size={16} color="#38BDF8" />
                                </View>
                                <Text className="text-xs text-slate-500 font-medium">
                                  Base: ₹{labor.dailySalary}/day | OT: ₹{labor.overtimeRate}/hr
                                </Text>
                              </View>
                            </TouchableOpacity>

                            <View className="bg-sky-50 px-3 py-1 rounded-full border border-sky-100">
                              <Text className="text-xs font-bold text-sky-800">
                                Pay: ₹{calculatedPay}
                              </Text>
                            </View>
                          </View>


                          {/* Attendance Status Badges */}
                          <View className="flex-row items-center justify-between gap-1.5 mt-2">
                            <View className="flex-row gap-1.5 flex-1">
                              {/* PRESENT (P) */}
                              <TouchableOpacity
                                onPress={() => handleStatusChange(labor, site.id, 'PRESENT')}
                                className={`px-3 py-2 rounded-xl border ${status === 'PRESENT'
                                    ? 'bg-[#D1E7DD] border-[#A3CFBB]'
                                    : 'bg-slate-50 border-slate-200'
                                  }`}
                              >
                                <Text
                                  className={`text-xs font-extrabold ${status === 'PRESENT' ? 'text-[#0F5132]' : 'text-slate-600'
                                    }`}
                                >
                                  P
                                </Text>
                              </TouchableOpacity>

                              {/* ABSENT (A) */}
                              <TouchableOpacity
                                onPress={() => handleStatusChange(labor, site.id, 'ABSENT')}
                                className={`px-3 py-2 rounded-xl border ${status === 'ABSENT'
                                    ? 'bg-[#F8D7DA] border-[#F5C2C7]'
                                    : 'bg-slate-50 border-slate-200'
                                  }`}
                              >
                                <Text
                                  className={`text-xs font-extrabold ${status === 'ABSENT' ? 'text-[#842029]' : 'text-slate-600'
                                    }`}
                                >
                                  A
                                </Text>
                              </TouchableOpacity>

                              {/* HALF DAY (HD) */}
                              <TouchableOpacity
                                onPress={() => handleStatusChange(labor, site.id, 'HALF_DAY')}
                                className={`px-3 py-2 rounded-xl border ${status === 'HALF_DAY'
                                    ? 'bg-[#FFF3CD] border-[#FFECB5]'
                                    : 'bg-slate-50 border-slate-200'
                                  }`}
                              >
                                <Text
                                  className={`text-xs font-extrabold ${status === 'HALF_DAY' ? 'text-[#664D03]' : 'text-slate-600'
                                    }`}
                                >
                                  HD
                                </Text>
                              </TouchableOpacity>

                              {/* OFF */}
                              <TouchableOpacity
                                onPress={() => handleStatusChange(labor, site.id, 'OFF')}
                                className={`px-3 py-2 rounded-xl border ${status === 'OFF'
                                    ? 'bg-slate-300 border-slate-400'
                                    : 'bg-slate-50 border-slate-200'
                                  }`}
                              >
                                <Text
                                  className={`text-xs font-extrabold ${status === 'OFF' ? 'text-slate-800' : 'text-slate-600'
                                    }`}
                                >
                                  OFF
                                </Text>
                              </TouchableOpacity>
                            </View>

                            {/* Overtime Stepper */}
                            <View className="flex-row items-center bg-slate-100 rounded-xl border border-slate-200 p-1">
                              <TouchableOpacity
                                onPress={() => handleOtChange(labor, site.id, -1)}
                                className="w-7 h-7 rounded-lg bg-white items-center justify-center shadow-sm"
                              >
                                <Ionicons name="remove" size={14} color="#475569" />
                              </TouchableOpacity>
                              <Text className="text-xs font-bold text-slate-800 px-2">
                                OT: {ot}h
                              </Text>
                              <TouchableOpacity
                                onPress={() => handleOtChange(labor, site.id, 1)}
                                className="w-7 h-7 rounded-lg bg-white items-center justify-center shadow-sm"
                              >
                                <Ionicons name="add" size={14} color="#475569" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}
