import { useRoute, useLocation } from "wouter";
import { format } from "date-fns";
import { useGetResearchReport, useDeleteResearchReport, getListResearchReportsQueryKey, getListRecentResearchReportsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Calendar, ExternalLink, Trash2, Tag, Compass } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ReportDetail() {
  const [, params] = useRoute("/research/:id");
  const [, setLocation] = useLocation();
  const id = params?.id;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: report, isLoading, error } = useGetResearchReport(id || "", {
    query: { enabled: Boolean(id) } as { enabled: boolean; queryKey: readonly unknown[] },
  });

  const deleteReport = useDeleteResearchReport();

  const handleDelete = () => {
    if (!id) return;
    deleteReport.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListResearchReportsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListRecentResearchReportsQueryKey() });
        toast({ title: "Report deleted" });
        setLocation("/library");
      },
      onError: () => {
        toast({ title: "Failed to delete", variant: "destructive" });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="p-8 space-y-6 max-w-5xl mx-auto w-full">
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-12 w-3/4" />
        <div className="flex gap-4">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-32" />
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center h-full">
        <h3 className="text-xl font-semibold text-destructive mb-2">Report not found</h3>
        <p className="text-muted-foreground mb-6">This research report may have been deleted or does not exist.</p>
        <Button onClick={() => setLocation("/library")} variant="outline">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Library
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="shrink-0 border-b border-border bg-card/50 backdrop-blur px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/library")} className="shrink-0">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="hidden sm:flex items-center gap-3 text-sm text-muted-foreground font-mono">
            <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {format(new Date(report.createdAt), "MMM d, yyyy")}</span>
            <span>•</span>
            <span className="flex items-center gap-1.5"><Tag className="w-3.5 h-3.5" /> {report.researchType}</span>
            <span>•</span>
            <span className="flex items-center gap-1.5"><Compass className="w-3.5 h-3.5" /> {report.scope.replace(/_/g, ' ')}</span>
          </div>
        </div>
        
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10">
              <Trash2 className="w-4 h-4 mr-2" /> Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete research report?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the report and remove it from your library.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Delete Permanently
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Content */}
        <ScrollArea className="flex-1 p-6 lg:p-10">
          <div className="max-w-3xl mx-auto pb-24">
            <h1 className="text-3xl md:text-4xl font-bold mb-6 tracking-tight leading-tight">
              {report.title}
            </h1>
            
            <div className="p-4 bg-muted/20 border border-border rounded-lg mb-10 text-sm font-mono text-muted-foreground break-words">
              <span className="font-semibold text-foreground mr-2">QUERY:</span> 
              {report.query}
            </div>

            <Markdown content={report.content} />
          </div>
        </ScrollArea>

        {/* Sidebar Sources */}
        <div className="w-80 border-l border-border bg-muted/10 hidden lg:flex flex-col shrink-0">
          <div className="p-4 border-b border-border bg-card/50">
            <h3 className="font-semibold text-sm">Cited Sources</h3>
          </div>
          <ScrollArea className="flex-1 p-4">
            {!report.sources?.length ? (
              <div className="text-sm text-muted-foreground text-center py-8">
                No external sources cited in this report.
              </div>
            ) : (
              <div className="space-y-4">
                {report.sources.map((source, i) => (
                  <div key={i} className="text-sm group">
                    <a href={source.url} target="_blank" rel="noreferrer" className="block p-3 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors">
                      <div className="font-medium text-primary flex items-start justify-between gap-2">
                        <span className="line-clamp-2">{source.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0 mt-1 opacity-50 group-hover:opacity-100" />
                      </div>
                      {(source.publisher || source.publishedAt) && (
                        <div className="mt-2 text-xs text-muted-foreground flex items-center gap-2">
                          {source.publisher && <span>{source.publisher}</span>}
                          {source.publisher && source.publishedAt && <span>•</span>}
                          {source.publishedAt && <span>{source.publishedAt}</span>}
                        </div>
                      )}
                    </a>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
