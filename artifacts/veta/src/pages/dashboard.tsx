import { Composer } from "@/components/composer";
import { MarketTicker } from "@/components/market-ticker";
import { RecentReports } from "@/components/recent-reports";
import { useGetResearchDashboardSummary } from "@workspace/api-client-react";
import { Activity, FileText, PieChart } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function Dashboard() {
  const { data: summary } = useGetResearchDashboardSummary();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
        
        {/* Header Section */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Veta Terminal</h1>
          <p className="text-muted-foreground">Institutional web3 research analyst.</p>
        </div>

        {/* Market Data Ribbon */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Live Markets</h2>
          </div>
          <MarketTicker />
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Action Area */}
          <div className="lg:col-span-2 space-y-8">
            <section>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">New Research</h2>
                <p className="text-sm text-muted-foreground">Initialize a new analytical stream.</p>
              </div>
              <Composer />
            </section>

            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Recent Intelligence</h2>
                <div className="text-xs font-mono text-muted-foreground">LATEST_OUTPUTS</div>
              </div>
              <RecentReports />
            </section>
          </div>

          {/* Sidebar Area */}
          <div className="space-y-6">
            <section>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                <PieChart className="w-4 h-4" /> System Stats
              </h2>
              <div className="grid gap-3">
                <Card className="bg-muted/10 border-dashed">
                  <CardContent className="p-4 flex items-center justify-between">
                    <span className="text-sm font-medium">Total Reports</span>
                    <span className="text-2xl font-bold font-mono">{summary?.totalReports || 0}</span>
                  </CardContent>
                </Card>
                
                <Card className="bg-card">
                  <CardContent className="p-4">
                    <div className="text-xs text-muted-foreground mb-3 uppercase tracking-wider font-semibold">Distribution</div>
                    <div className="space-y-2">
                      {summary?.byType.map(type => (
                        <div key={type.researchType} className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">{type.researchType}</span>
                          <span className="font-mono font-medium">{type.count}</span>
                        </div>
                      ))}
                      {!summary?.byType.length && (
                        <div className="text-sm text-muted-foreground italic">No data yet.</div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}