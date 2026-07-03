import { useState } from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { useListResearchReports } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Calendar, FileText, ArrowRight } from "lucide-react";
import { RESEARCH_TYPES } from "@/lib/constants";

export default function Library() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("");
  
  // Use debounced search for the API call in a real app, but for now we'll pass it directly
  // or handle filtering client-side if the API doesn't support it fully.
  // The schema has category and search params.
  const { data: reports, isLoading } = useListResearchReports({ 
    search: search || undefined,
    category: category || undefined 
  });

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      <div className="shrink-0 p-6 md:p-8 border-b border-border bg-card/50">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Research Library</h1>
              <p className="text-muted-foreground mt-1">Browse and search your saved intelligence reports.</p>
            </div>
            <Link href="/research">
              <Button>New Research Stream</Button>
            </Link>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search reports by title or query..." 
                className="pl-9 bg-background"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex overflow-x-auto pb-2 sm:pb-0 gap-2 scrollbar-hide shrink-0 max-w-full">
              <Button 
                variant={category === "" ? "default" : "outline"} 
                size="sm"
                onClick={() => setCategory("")}
                className="shrink-0"
              >
                All
              </Button>
              {RESEARCH_TYPES.map(type => (
                <Button 
                  key={type}
                  variant={category === type ? "default" : "outline"} 
                  size="sm"
                  onClick={() => setCategory(category === type ? "" : type)}
                  className="shrink-0"
                >
                  {type}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-muted/10">
        <div className="max-w-5xl mx-auto">
          {isLoading ? (
            <div className="grid gap-4">
              {[1,2,3,4].map(i => (
                <Skeleton key={i} className="h-32 w-full rounded-xl" />
              ))}
            </div>
          ) : !reports?.length ? (
            <div className="flex flex-col items-center justify-center p-12 text-center bg-card rounded-xl border border-dashed border-border">
              <FileText className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-lg font-semibold">No reports found</h3>
              <p className="text-muted-foreground max-w-md mt-2">
                {search || category ? "Try adjusting your search filters to find what you're looking for." : "You haven't saved any research reports yet. Head over to the workspace to generate your first report."}
              </p>
              {(!search && !category) && (
                <Link href="/research" className="mt-6">
                  <Button variant="outline">Open Workspace</Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {reports.map((report) => (
                <Link key={report.id} href={`/research/${report.id}`} className="block group">
                  <div className="p-5 rounded-xl border border-border bg-card hover:border-primary/40 hover:shadow-sm transition-all flex flex-col md:flex-row md:items-center gap-4 justify-between">
                    <div className="space-y-2 flex-1 min-w-0">
                      <h3 className="font-semibold text-lg truncate group-hover:text-primary transition-colors">
                        {report.title}
                      </h3>
                      <p className="text-sm text-muted-foreground truncate opacity-80">
                        {report.query}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Badge variant="secondary" className="text-[10px] uppercase tracking-wider font-mono">{report.researchType}</Badge>
                        <Badge variant="outline" className="text-[10px] uppercase tracking-wider font-mono">{report.scope.replace(/_/g, ' ')}</Badge>
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                          <Calendar className="w-3.5 h-3.5" />
                          {format(new Date(report.createdAt), "MMM d, yyyy")}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center justify-end text-muted-foreground group-hover:text-primary transition-colors hidden md:flex">
                      <Button variant="ghost" size="icon" className="rounded-full">
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
