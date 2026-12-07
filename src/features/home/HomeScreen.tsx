import { useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Heading } from '@/shared/components/Heading';
import {
  useAppStore,
  selectTasks,
  selectEnergyLevel,
  selectStressLogs,
  selectStreaks,
  selectRoutines,
  selectProfile,
  selectMomentumLog,
} from '@/store/index';
import ExecutiveFunctionRings from './ExecutiveFunctionRings';
import DayRhythmCard from '@/features/energy/DayRhythmCard';
import StressCheckinCard from '@/features/energy/StressCheckinCard';
import WeeklyChallengeCard from '@/features/gamification/WeeklyChallengeCard';
import { getDailyInsight } from './DailyInsight';
import { buildTodaysPlan, type PlanItem } from './buildTodaysPlan';
import ReflectionCard from './ReflectionCard';
import BiggestHurdleCard from './BiggestHurdleCard';
import DueAssignmentsCard from './DueAssignmentsCard';
import UrgentTasksCard from './UrgentTasksCard';

function StreakBadge() {
  const streaks = useAppStore(selectStreaks);
  const longest = Math.max(0, ...(streaks || []).map((s) => s.count || 0));
  if (longest < 2) return null;
  return <Text className="text-emerald-700 text-xs font-medium">🔥 {longest}-day streak on one routine</Text>;
}

export default function HomeScreen() {
  const router = useRouter();
  const profile = useAppStore(selectProfile);
  const tasks = useAppStore(selectTasks);
  const energyLevel = useAppStore(selectEnergyLevel);
  const stressLogs = useAppStore(selectStressLogs);
  const streaks = useAppStore(selectStreaks);
  const routines = useAppStore(selectRoutines);
  const momentumLog = useAppStore(selectMomentumLog);

  const [planStarted, setPlanStarted] = useState(false);

  const insight = getDailyInsight(energyLevel, stressLogs, streaks, tasks, momentumLog);
  const [modeOverride, setModeOverride] = useState<'auto' | 'planning' | 'reflection'>('auto');
  const timeBasedIsEvening = new Date().getHours() >= 20;
  const isEvening = modeOverride === 'auto' ? timeBasedIsEvening : modeOverride === 'reflection';
  const todayLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const greeting = profile?.displayName ? `${timeGreeting}, ${profile.displayName} 👋` : `${timeGreeting} 👋`;

  // Bug fix: this used to build the plan once (on "Start My Day") and
  // freeze it in component state — completing a task or routine from
  // the plan, then coming back to Home, still showed it as unfinished,
  // since nothing ever recomputed it. buildTodaysPlan is a pure,
  // cheap function over data already in the store (no AI call, no
  // network), so deriving it fresh every render — still gated behind
  // planStarted, so it only appears after the button is tapped, same
  // as before — means it always reflects what's actually left.
  const todaysPlan = planStarted ? buildTodaysPlan(tasks, routines, streaks, energyLevel) : [];

  const handleStartMyDay = () => setPlanStarted(true);

  const handlePlanItemPress = (item: PlanItem) => {
    if (item.kind === 'task') router?.push?.(`/task/${item.id}`);
    else if (item.kind === 'routine') router?.push?.('/routines');
    else if (item.kind === 'focus') router?.push?.('/focus-picker');
  };

  return (
    <ScrollView className="flex-1" contentContainerStyle={{ padding: 16, paddingBottom: 88, gap: 14 }}>
      <View className="w-full max-w-md self-center gap-4">
        <View>
          <Heading>{greeting}</Heading>
          <Text className="text-slate-500 text-sm">{todayLabel}</Text>
          <StreakBadge />
        </View>

        <UrgentTasksCard />
        <DueAssignmentsCard />

        {isEvening ? (
          <ReflectionCard />
        ) : (
          <View className="bg-white dark:bg-slate-900 rounded-2xl p-4 surf3d">
            <Text className="text-indigo-700 dark:text-indigo-300 text-xs uppercase tracking-wider mb-1">Coach</Text>
            <Text className="text-slate-800 dark:text-slate-200 text-sm">{insight}</Text>
          </View>
        )}

        <Pressable
          onPress={() => setModeOverride(isEvening ? 'planning' : 'reflection')}
          className="py-1"
        >
          <Text className="text-slate-600 dark:text-slate-400 text-center text-xs">
            {isEvening ? 'Switch to day view' : 'Switch to evening check-in'}
          </Text>
        </Pressable>

        {!isEvening && (!planStarted ? (
          <Pressable onPress={handleStartMyDay} className="bg-indigo-600 rounded-2xl py-4 items-center active:bg-indigo-500 btn3d btn3d-p">
            <Text className="text-white font-semibold text-base">Start My Day</Text>
          </Pressable>
        ) : (
          <View className="bg-white dark:bg-slate-900 rounded-2xl p-4 surf3d">
            <Text className="text-slate-900 dark:text-slate-100 text-sm font-semibold mb-3">Today's plan</Text>
            {todaysPlan.length === 0 ? (
              <View>
                <Text className="text-slate-500 text-sm mb-3">Nothing on your list yet — add a task and it'll show up here.</Text>
                <Pressable onPress={() => router?.push?.('/tasks')} className="bg-indigo-600 rounded-xl py-3 items-center active:bg-indigo-500 btn3d btn3d-p">
                  <Text className="text-white text-sm font-semibold">+ Add a task</Text>
                </Pressable>
              </View>
            ) : (
              <View className="gap-2">
                {todaysPlan.map((item, index) => (
                  <Pressable key={item.id} onPress={() => handlePlanItemPress(item)} className="flex-row items-center gap-3 bg-stone-100 dark:bg-slate-800 rounded-xl p-3 surf3d surf3d-in surf3d-tap">
                    <Text className="text-slate-500 text-xs w-4">{index + 1}</Text>
                    <Text className="text-slate-800 dark:text-slate-200 text-sm flex-1">{item.label}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        ))}

        <BiggestHurdleCard />
        <ExecutiveFunctionRings />
        <DayRhythmCard />
        <StressCheckinCard />
        <WeeklyChallengeCard />

        <Pressable onPress={() => router?.push?.('/tasks')} className="py-2">
          <Text className="text-indigo-400 text-center text-sm font-medium">See all tasks →</Text>
        </Pressable>

        <Pressable onPress={() => router?.push?.('/overwhelmed')} className="bg-amber-400/10 border-2 border-amber-400 rounded-2xl py-3 items-center">
          <Text className="text-amber-700 dark:text-amber-400 text-sm font-medium">I need a reset</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
