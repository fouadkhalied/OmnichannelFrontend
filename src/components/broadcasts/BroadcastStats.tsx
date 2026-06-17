import { useBroadcastStats } from "@/hooks/use-broadcasts";
import { useLanguage } from "@/hooks/use-language";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from "recharts";
import { Card } from "@/components/ui/card";

interface BroadcastStatsProps {
  id: string;
}

export function BroadcastStats({ id }: BroadcastStatsProps) {
  const { data, isLoading } = useBroadcastStats(id);
  const { t } = useLanguage();

  if (isLoading) return <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">Loading stats...</div>;
  if (!data) return null;

  const chartData = [
    { name: t('sent'), value: data.stats.sent, color: '#3B82F6' },
    { name: t('delivered'), value: data.stats.delivered, color: '#10B981' },
    { name: t('failed'), value: data.stats.failed, color: '#EF4444' },
  ];

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={5}
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <RechartsTooltip />
          <Legend verticalAlign="bottom" height={36}/>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
