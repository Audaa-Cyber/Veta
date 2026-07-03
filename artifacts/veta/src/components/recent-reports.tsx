import { format } from "date-fns";
import { Link } from "wouter";
import { BookOpen, Calendar, ChevronRight } from "lucide-react";
import { useListRecentResearchReports } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export function RecentReports() {
  const { data: reports, isLoading } = useListRecentResearchReports({ limit: 5 });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
      </div>
    );
  }

  if (!reports?.length) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center border border-dashed rounded-lg border-border bg-muted/10">
        <BookOpen className="w-8 h-8 text-muted-foreground mb-3 opacity-50" />
        <h3 className="font-medium text-sm">No recent research</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">Generate a report using the composer above to see it here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {reports.map((report) => (
        <Link key={report.id} href={`/research/${report.id}`} className="block group">
          <div className="p-4 rounded-lg border border-border bg-card hover:border-primary/40 transition-colors flex items-center justify-between">
            <div className="space-y-1 overflow-hidden pr-4">
              <h4 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
                {report.title}
              </h4>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <Badge variant="secondary" className="text-[10px] h-5 px-1.5 font-mono">{report.researchType}</Badge>
                <span className="flex items-center gap-1.5 opacity-70">
                  <Calendar className="w-3 h-3" />
                  {format(new Date(report.createdAt), "MMM d, yyyy")}
                </span>
              </div>
            </div>
            <div className="shrink-0 text-muted-foreground group-hover:text-primary transition-colors">
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
