import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/mode-toggle";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen relative overflow-x-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 [background:radial-gradient(1200px_600px_at_50%_-100px,theme(colors.primary/0.15),transparent_60%),radial-gradient(800px_400px_at_80%_20%,theme(colors.accent/0.2),transparent_60%),radial-gradient(900px_500px_at_10%_30%,theme(colors.secondary/0.12),transparent_60%)]" />

      {/* Navigation */}
      <header className="sticky top-0 z-40 backdrop-blur supports-[backdrop-filter]:bg-background/60 bg-background/80 border-b">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-accent shadow-inner" />
            <Link to="/" className="text-lg font-extrabold tracking-tight">
              Universal Bot
            </Link>
          </div>
          <nav className="hidden md:flex items-center gap-2 rounded-full border bg-background/60 px-2 py-1 shadow-sm">
            <Link
              to="/"
              className={cn(
                "px-3 py-1.5 text-sm rounded-full transition-colors",
                isActive("/") ? "bg-primary text-primary-foreground" : "hover:text-primary text-muted-foreground",
              )}
            >
              Home
            </Link>
            <Link
              to="/chatbot"
              className={cn(
                "px-3 py-1.5 text-sm rounded-full transition-colors",
                isActive("/chatbot") ? "bg-primary text-primary-foreground" : "hover:text-primary text-muted-foreground",
              )}
            >
              Chatbot
            </Link>
            <Link
              to="/settings"
              className={cn(
                "px-3 py-1.5 text-sm rounded-full transition-colors",
                isActive("/settings") ? "bg-primary text-primary-foreground" : "hover:text-primary text-muted-foreground",
              )}
            >
              Settings
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <ModeToggle />
            <Link to="/login">
              <Button variant="outline" className="rounded-full">Login</Button>
            </Link>
            <Link to="/login">
              <Button className="rounded-full">Sign in</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="mt-10">
        <div className="container mx-auto px-4 py-10 text-center text-sm text-muted-foreground">
          © 2024 Universal Bot • Built with love
        </div>
      </footer>
    </div>
  );
}
