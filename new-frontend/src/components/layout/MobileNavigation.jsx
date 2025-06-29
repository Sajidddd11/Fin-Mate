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

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Accounts", href: "/accounts", icon: Building2 },
  { name: "Transactions", href: "/transactions", icon: CreditCard },
  { name: "Houses", href: "/houses", icon: Home },
  { name: "FinmateAI", href: "/finmate-ai", icon: Bot },
  { name: "Settings", href: "/settings", icon: Settings },
];

export const MobileNavigation = () => {
  const location = useLocation();
  const [isAddTransactionModalOpen, setIsAddTransactionModalOpen] = useState(false);

  return (
    <>
      {/* Floating Add Button */}
      <div className="fixed bottom-20 right-4 z-40 md:hidden">
        <Button
          size="lg"
          className="h-14 w-14 rounded-full bg-gradient-to-r from-finmate-primary to-finmate-secondary shadow-premium"
          onClick={() => setIsAddTransactionModalOpen(true)}
        >
          <Plus className="h-6 w-6 text-white" />
        </Button>
      </div>

      {/* Bottom Tab Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-gray-200 md:hidden shadow-lg">
        <div className="grid grid-cols-6 h-16">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <NavLink
                key={item.name}
                to={item.href}
                className={cn(
                  "flex flex-col items-center justify-center space-y-1 transition-all duration-200",
                  isActive
                    ? "text-finmate-primary bg-finmate-primary/5"
                    : "text-gray-500 hover:text-gray-700",
                )}
              >
                <item.icon className="h-5 w-5" />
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
