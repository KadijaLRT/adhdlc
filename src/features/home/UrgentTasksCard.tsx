import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore, selectTasks, type Task } from '@/store/index';
import { toLocalDateString } from '@/shared/formatDate';

function urgencyRank(task: Task, today: string): number {
  if (task.scheduledFor && task.scheduledFor < today) return 0; // overdue
  if (task.scheduledFor && task.scheduledFor === today) return 1; // due today
  if (task.priority === 'critical') return 2; // high/critical priority
  return 3; // urgency motivator
}

function urgencyBadge(task: Task, today: string): { label: string; className: string } {
  if (task.scheduledFor && task.scheduledFor < today) {
    return { label: 'Overdue', className: 'text-red-600 dark:text-red-400 text-xs font-semibold' };
  }
  if (task.scheduledFor && task.scheduledFor === today) {
    return { label: 'Today', className: 'text-amber-600 dark:text-amber-400 text-xs font-semibold' };
  }
  if (task.priority === 'critical') {
    return { label: 'High', className: 'text-red-600 dark:text-red-400 text-xs font-semibold' };
  }
  return { label: 'Urgent', className: 'text-amber-600 dark:text-amber-400 text-xs font-semibold' };
}

/**
 * Surfaces incomplete urgent tasks directly on the main Home page:
 * overdue, due today, High/critical priority, or tagged with the
 * Urgency motivator. Un-nested checkbox lets you check them off right
 * from Home without opening the Tasks tab.
 */
export default function UrgentTasksCard() {
  const router = useRouter();
  const tasks = useAppStore(selectTasks);
  const toggleTaskComplete = useAppStore((s) => s.toggleTaskComplete);

  const today = toLocalDateString(new Date());
  const urgent = (tasks || [])
    .filter(
      (t) =>
        !t.isComplete &&
        ((t.scheduledFor && t.scheduledFor <= today) ||
          t.priority === 'critical' ||
          !!t.motivators?.includes('urgency'))
    )
    .sort((a, b) => {
      const rankDiff = urgencyRank(a, today) - urgencyRank(b, today);
      if (rankDiff !== 0) return rankDiff;
      return (a.scheduledFor || '9999-99-99').localeCompare(b.scheduledFor || '9999-99-99');
    });

  if (!urgent.length) return null;

  return (
    <View className="bg-red-50 dark:bg-red-950/35 border-2 border-red-300 dark:border-red-800 rounded-2xl p-4">
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-red-900 dark:text-red-200 text-sm font-semibold">
          🔴 Urgent {urgent.length === 1 ? 'task' : `tasks (${urgent.length})`}
        </Text>
        <Pressable onPress={() => router?.push?.('/tasks')} hitSlop={8}>
          <Text className="text-red-700 dark:text-red-300 text-xs font-medium">All tasks →</Text>
        </Pressable>
      </View>

      <View className="gap-2">
        {urgent.slice(0, 3).map((task) => {
          const badge = urgencyBadge(task, today);
          return (
            <View
              key={task.id}
              className="bg-white dark:bg-slate-900 rounded-xl flex-row items-center surf3d"
            >
              <Pressable
                onPress={() => toggleTaskComplete(task.id)}
                hitSlop={8}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: task.isComplete }}
                className="pl-3 py-2.5 pr-2.5 items-center justify-center shrink-0"
              >
                <View className="w-5 h-5 rounded-full border-2 border-red-300 dark:border-red-700 items-center justify-center" />
              </Pressable>
              <Pressable
                onPress={() => router?.push?.(`/task/${task.id}`)}
                className="flex-1 py-2.5 pr-3 flex-row items-center justify-between gap-2"
              >
                <Text className="text-slate-900 dark:text-slate-100 text-sm flex-1" numberOfLines={1}>
                  {task.title || 'Untitled task'}
                </Text>
                <Text className={`${badge.className} shrink-0`}>{badge.label}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      {urgent.length > 3 && (
        <Pressable onPress={() => router?.push?.('/tasks')} className="mt-2">
          <Text className="text-red-700 dark:text-red-300 text-xs font-medium">
            +{urgent.length - 3} more urgent {urgent.length - 3 === 1 ? 'task' : 'tasks'} →
          </Text>
        </Pressable>
      )}
    </View>
  );
}
