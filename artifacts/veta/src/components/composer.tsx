import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Sparkles, Send } from "lucide-react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { composerSchema, type ComposerValues } from "@/lib/constants";

interface ComposerProps {
  initialValues?: Partial<ComposerValues>;
  onSubmit?: (values: ComposerValues) => void;
  isLoading?: boolean;
}

export function Composer({ initialValues, onSubmit, isLoading }: ComposerProps) {
  const [, setLocation] = useLocation();

  const form = useForm<ComposerValues>({
    resolver: zodResolver(composerSchema),
    defaultValues: {
      query: initialValues?.query || "",
      researchType: initialValues?.researchType || "Market Analysis",
      scope: initialValues?.scope || "web_research",
    },
  });

  const handleSubmit = (values: ComposerValues) => {
    if (onSubmit) {
      onSubmit(values);
    } else {
      const searchParams = new URLSearchParams();
      searchParams.set("q", values.query);
      searchParams.set("type", values.researchType);
      searchParams.set("scope", values.scope);
      setLocation(`/research?${searchParams.toString()}`);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden flex flex-col focus-within:ring-1 focus-within:ring-primary/20 transition-all">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col">
          <FormField
            control={form.control}
            name="query"
            render={({ field }) => (
              <FormItem className="flex-1 space-y-0">
                <FormControl>
                  <Textarea
                    placeholder="Enter research query or protocol name..."
                    className="min-h-[120px] resize-none border-0 focus-visible:ring-0 rounded-none bg-transparent text-base p-4"
                    {...field}
                  />
                </FormControl>
                <FormMessage className="px-4 pb-2" />
              </FormItem>
            )}
          />
          <div className="flex items-center justify-end p-3 bg-muted/30 border-t border-border">
            <Button type="submit" size="sm" disabled={isLoading || !form.watch("query")?.trim()}>
              {isLoading ? (
                <>
                  <Sparkles className="w-4 h-4 mr-2 animate-pulse" />
                  Generating...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Generate Report
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
