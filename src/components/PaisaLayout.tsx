import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { 
  TrendingUp, 
  PieChart, 
  Target, 
  CreditCard,
  Menu,
  X,
  Wallet,
  LogOut,
  Rocket
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
// Temporarily disabled auth for testing
// import { useAuth } from "./AuthProvider";

const navigation = [
  { name: "My Worth", href: "/", icon: TrendingUp },
  { name: "Spending", href: "/spending", icon: PieChart },
  { name: "Goals", href: "/goals", icon: Target },
  { name: "Cards", href: "/cards", icon: CreditCard },
  { name: "Migration", href: "/migration", icon: Rocket },
];

interface PaisaLayoutProps {
  children: React.ReactNode;
}

export function PaisaLayout({ children }: PaisaLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  // Temporarily disabled auth for testing
  // const { user, signOut } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gradient-background">
      {/* Header */}
      <header className="bg-card/90 backdrop-blur-sm border-b border-border/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center animate-glow">
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold gradient-text">Paisa</h1>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-1">
              {navigation.map((item) => {
                const isActive = location.pathname === item.href;
                return (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-smooth",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-coral"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                    )}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.name}
                  </NavLink>
                );
              })}
            </nav>

            {/* User Menu - Temporarily disabled for testing */}
            <div className="hidden md:flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                Test User
              </span>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => console.log('Sign out disabled for testing')}
                className="gap-2"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>

            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-border/50 bg-card/95 backdrop-blur-sm">
            <div className="px-4 py-3 space-y-1">
              {navigation.map((item) => {
                const isActive = location.pathname === item.href;
                return (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-smooth",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                    )}
                  >
                    <item.icon className="w-5 h-5" />
                    {item.name}
                  </NavLink>
                );
              })}
              {/* Mobile user menu - Temporarily disabled for testing */}
              <div className="border-t border-border/50 pt-3 mt-3">
                <div className="text-sm text-muted-foreground px-4 py-2">
                  Test User
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => console.log('Sign out disabled for testing')}
                  className="w-full gap-2 mx-4"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}