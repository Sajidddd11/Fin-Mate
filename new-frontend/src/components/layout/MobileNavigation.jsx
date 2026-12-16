import React, { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  Wallet,
  Target,
  BarChart3,
  Settings,
  Plus,
  Home,
  Bot,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AddTransactionModal } from "@/components/modals/AddTransactionModal";
import { useSubscription } from "@/hooks/useApi";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Accounts", href: "/accounts", icon: Building2 },
  { name: "Houses", href: "/houses", icon: Home },
  { name: "FinmateAI", href: "/finmate-ai", icon: Bot },
];

export const MobileNavigation = () => {
  const location = useLocation();
  const [isAddTransactionModalOpen, setIsAddTransactionModalOpen] = useState(false);
  const { isSubscribed } = useSubscription();

  // Debug logging
  console.log('MobileNavigation render:', {
    currentPath: location.pathname,
    navigation: navigation.map(item => ({ name: item.name, href: item.href }))
  });

  return (
    <>
      {/* Floating Add Button */}
      {location.pathname !== '/finmate-ai' && (
        <div className="fixed bottom-20 right-4 z-40 md:hidden">
          <Button
            size="lg"
            className="h-14 w-14 rounded-full bg-gradient-to-r from-finmate-primary to-finmate-secondary shadow-premium"
            onClick={() => setIsAddTransactionModalOpen(true)}
          >
            <Plus className="h-6 w-6 text-white" />
          </Button>
        </div>
      )}

      {/* Bottom Tab Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-t border-gray-200 dark:border-gray-800 md:hidden shadow-lg">
        <div className="grid grid-cols-4 h-16">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <NavLink
                key={item.name}
                to={item.href}
                onClick={() => console.log(`MobileNavigation: Clicked on ${item.name} (${item.href})`)}
                className={cn(
                  "flex flex-col items-center justify-center space-y-1 transition-all duration-200",
                  isActive
                    ? "text-finmate-primary bg-finmate-primary/5 dark:bg-finmate-primary/10"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300",
                )}
              >
                <div className="relative">
                  <item.icon className="h-5 w-5" />
                  {item.href === "/finmate-ai" && !isSubscribed && (
                    <span className="absolute -top-1 -right-2 text-[8px] font-bold px-1 rounded bg-amber-500 text-white leading-tight">
                      PRO
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium">{item.name}</span>
                {isActive && (
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-8 h-1 bg-finmate-primary rounded-full" />
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Add Transaction Modal */}
      <AddTransactionModal
        isOpen={isAddTransactionModalOpen}
        onClose={() => setIsAddTransactionModalOpen(false)}
      />
    </>
  );
};
