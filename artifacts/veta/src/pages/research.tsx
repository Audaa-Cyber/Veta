import { useEffect, useState, useRef, useCallback } from "react";
import { useLocation, useSearch } from "wouter";
import { Composer } from "@/components/composer";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Loader2, Upload, ExternalLink, RefreshCw, XCircle } from "lucide-react";
import { useCreateResearchReport, type ResearchSource } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { type ComposerValues } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";

export default function ResearchWorkspace() {
  const [location, setLocation] = useLocation();
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const { toast } = useToast();
  
  const query = searchParams.get("q") || "";
  const researchType = searchParams.get("type") || "Market Analysis";
  const scope = searchParams.get("scope") || "web_research";

  const [isStreaming, setIsStreaming] = useState(false);
  const [content, setContent] = useState("");
  const [sources, setSources] = useState<ResearchSource[]>([]);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const contentEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const createReport = useCreateResearchReport();

  const startStream = useCallback(async (values: ComposerValues) => {
    // Reset state
    setContent("");
    setSources([]);
    setIsDone(false);
    setError(null);
    setIsStreaming(true);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/research/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`Failed to generate research: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error("No readable stream");

      let done = false;
      let accumulatedContent = "";
      
      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                
                if (data.content) {
                  accumulatedContent += data.content;
                  setContent(accumulatedContent);
                }

                if (data.fullContent) {
                  accumulatedContent = data.fullContent;
                  setContent(accumulatedContent);
                }
                
                if (data.sources) {
                  setSources(data.sources);
                }
                
                if (data.done) {
                  setIsDone(true);
                  setIsStreaming(false);
                }
              } catch (e) {
                // Ignore parse errors for incomplete chunks
              }
            }
          }
        }
      }
      
      if (!isDone) {
         setIsDone(true);
         setIsStreaming(false);
      }

    } catch (err: any) {
      if (err.name !== "AbortError") {
        setError(err.message || "An error occurred during generation");
        setIsStreaming(false);
        toast({
          title: "Research Failed",
          description: err.message,
          variant: "destructive",
        });
      }
    }
  }, [toast]);

  // Auto-start if params are present and we haven't started
  useEffect(() => {
    if (query && !isStreaming && !content && !isDone && !error) {
      startStream({ query, researchType: researchType as any, scope: scope as any });
    }
  }, [query, researchType, scope, isStreaming, content, isDone, error, startStream]);

  // Auto-scroll while streaming
  useEffect(() => {
    if (isStreaming && contentEndRef.current) {
      contentEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [content, isStreaming]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleComposerSubmit = (values: ComposerValues) => {
    const searchParams = new URLSearchParams();
    searchParams.set("q", values.query);
    searchParams.set("type", values.researchType);
    searchParams.set("scope", values.scope);
    setLocation(`/research?${searchParams.toString()}`, { replace: true });
    
    startStream(values);
  };

  const handleSave = () => {
    createReport.mutate({
      data: {
        title: query.split('\n')[0].slice(0, 60) || "Untitled Research",
        query,
        researchType,
        scope,
        content,
        sources,
      }
    }, {
      onSuccess: (report) => {
        toast({
          title: "Published to library",
          description: "This research is now live in the global library for everyone.",
        });
        setLocation(`/research/${report.id}`);
      },
      onError: () => {
        toast({
          title: "Failed to publish",
          description: "Could not publish the research report.",
          variant: "destructive"
        });
      }
    });
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsStreaming(false);
      setIsDone(true);
      toast({ title: "Stream stopped" });
    }
  };

  if (!query && !content && !isStreaming) {
    return (
      <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col items-center justify-center max-w-4xl mx-auto w-full">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold mb-2">Research Workspace</h1>
            <p className="text-muted-foreground text-sm">Enter a query to begin an analytical stream.</p>
          </div>
          <Composer onSubmit={handleComposerSubmit} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header bar */}
      <div className="shrink-0 border-b border-border bg-card/50 backdrop-blur px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="font-semibold truncate max-w-md">
            {query.split('\n')[0] || "Research Stream"}
          </h1>
          <div className="hidden sm:flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] font-mono uppercase tracking-wider">{researchType}</Badge>
            <Badge variant="secondary" className="text-[10px] font-mono uppercase tracking-wider">{scope.replace(/_/g, ' ')}</Badge>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isStreaming ? (
            <Button variant="destructive" size="sm" onClick={handleStop}>
              <XCircle className="w-4 h-4 mr-2" /> Stop
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => startStream({ query, researchType: researchType as any, scope: scope as any })}>
              <RefreshCw className="w-4 h-4 mr-2" /> Regenerate
            </Button>
          )}
          
          <Button 
            size="sm" 
            onClick={handleSave} 
            disabled={!content || isStreaming || createReport.isPending}
            className="min-w-[100px]"
          >
            {createReport.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Upload className="w-4 h-4 mr-2" />
            )}
            Publish
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
          <ScrollArea className="flex-1 p-6 lg:p-8" ref={scrollContainerRef}>
            <div className="max-w-3xl mx-auto pb-24">
              {error ? (
                <div className="p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg mb-6">
                  {error}
                </div>
              ) : null}
              
              <Markdown content={content} />
              
              {isStreaming && (
                <div className="flex items-center gap-2 text-muted-foreground mt-8 animate-pulse text-sm">
                  <div className="w-2 h-4 bg-primary animate-bounce rounded-sm" />
                  Generating analysis...
                </div>
              )}
              
              <div ref={contentEndRef} className="h-4" />
            </div>
          </ScrollArea>
        </div>

        {/* Sidebar / Sources */}
        <div className="w-80 border-l border-border bg-muted/10 hidden md:flex flex-col">
          <div className="p-4 border-b border-border bg-card/50">
            <h3 className="font-semibold text-sm">Sources & References</h3>
          </div>
          <ScrollArea className="flex-1 p-4">
            {!sources.length && isStreaming ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                ))}
              </div>
            ) : !sources.length && !isStreaming ? (
              <div className="text-sm text-muted-foreground text-center py-8">
                No external sources cited.
              </div>
            ) : (
              <div className="space-y-4">
                {sources.map((source, i) => (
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
