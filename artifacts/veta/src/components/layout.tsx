import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { ThemeToggle } from "./theme-toggle";
import { LayoutDashboard, BookOpen, PenTool } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      <nav className="w-64 border-r border-border bg-card/50 flex flex-col justify-between">
        <div>
          <div className="h-16 flex items-center px-6 border-b border-border">
            <h1 className="font-mono text-lg font-bold tracking-tight">VETA</h1>
            <span className="ml-2 text-[10px] font-mono bg-primary text-primary-foreground px-1.5 py-0.5 rounded-sm">PRO</span>
          </div>
          <div className="p-4 space-y-1">
            <Link href="/" className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${location === '/' ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'}`}>
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
            <Link href="/research" className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${location === '/research' ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'}`}>
              <PenTool className="h-4 w-4" />
              Workspace
            </Link>
            <Link href="/library" className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${location.startsWith('/library') ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'}`}>
              <BookOpen className="h-4 w-4" />
              Library
            </Link>
          </div>
        </div>
        <div className="p-4 border-t border-border flex items-center justify-end">
          <ThemeToggle />
        </div>
      </nav>
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {children}
      </main>
    </div>
  );
}
