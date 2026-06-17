import { Layout } from "@/components/layout/Layout";
import { useBroadcasts } from "@/hooks/use-broadcasts";
import { useLanguage } from "@/hooks/use-language";
import { CreateBroadcastDialog } from "@/components/broadcasts/CreateBroadcastDialog";
import { BroadcastStats } from "@/components/broadcasts/BroadcastStats";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Radio, Users, CheckCircle2 } from "lucide-react";

export default function BroadcastsPage() {
  const { data: broadcasts, isLoading } = useBroadcasts();
  const { t } = useLanguage();

  return (
    <Layout title={t("broadcasts")}>
      <div className="space-y-6 pb-10">
        <div className="flex justify-between items-center bg-card p-6 rounded-2xl shadow-sm border border-border">
          <div>
            <h2 className="text-lg font-bold text-foreground">Marketing Campaigns</h2>
            <p className="text-sm text-muted-foreground">Manage and track your bulk messages</p>
          </div>
          <CreateBroadcastDialog />
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {broadcasts?.map((broadcast) => (
              <Card key={broadcast.id} className="rounded-2xl overflow-hidden hover:shadow-md transition-shadow duration-300">
                <CardHeader className="bg-muted/40 border-b border-border pb-4">
                  <div className="flex justify-between items-start">
                    <div className="flex gap-3">
                      <div className="h-10 w-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                        <Radio className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base font-bold">{broadcast.name}</CardTitle>
                        <CardDescription className="text-xs mt-1">
                          Created {format(new Date(broadcast.createdAt || Date.now()), 'MMM d, yyyy')}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant={
                      broadcast.status === 'completed' ? 'default' : 
                      broadcast.status === 'scheduled' ? 'secondary' : 'outline'
                    } className="capitalize rounded-full px-3">
                      {broadcast.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-muted p-3 rounded-xl border border-border">
                      <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                        <Users className="h-3 w-3" /> Targets
                      </div>
                      <div className="text-xl font-bold text-foreground">
                        {(broadcast.sentCount || 0) + (broadcast.failedCount || 0)}
                      </div>
                    </div>
                    <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20">
                      <div className="text-xs text-emerald-600 mb-1 flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Success Rate
                      </div>
                      <div className="text-xl font-bold text-emerald-600">
                        {broadcast.sentCount && broadcast.deliveredCount 
                          ? Math.round((broadcast.deliveredCount / broadcast.sentCount) * 100) 
                          : 0}%
                      </div>
                    </div>
                  </div>

                  <div className="relative">
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Performance</h4>
                    <div className="bg-card rounded-xl border border-border p-2 h-40">
                      <BroadcastStats id={broadcast.id} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
