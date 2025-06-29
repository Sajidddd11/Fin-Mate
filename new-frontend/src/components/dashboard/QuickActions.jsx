import React, { useState } from "react";
import {
  Plus,
  Upload,
  Download,
  CreditCard,
  Target,
  PieChart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { AddTransactionModal } from "@/components/modals/AddTransactionModal";
import { CreateGoalModal } from "@/components/modals/CreateGoalModal";
import { ExportReportModal } from "@/components/modals/ExportReportModal";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

const quickActions = [
  {
    icon: Plus,
    label: "Add Transaction",
    description: "Record a new expense or income",
    color: "bg-finmate-primary",
  },
  {
    icon: Upload,
    label: "Import Data",
    description: "Upload CSV or connect bank",
    color: "bg-finmate-secondary",
  },
  {
    icon: Target,
    label: "Set Goal",
    description: "Create a new savings goal",
    color: "bg-finmate-accent",
  },
  {
    icon: PieChart,
    label: "View Analytics",
    description: "See spending insights",
    color: "bg-finmate-info",
  },
];

export const QuickActions = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isAddTransactionModalOpen, setIsAddTransactionModalOpen] =
    useState(false);
  const [isCreateGoalModalOpen, setIsCreateGoalModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const handleImportData = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv,.xlsx,.xls";
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        toast({
          title: "Import Started! 📤",
          description: `Processing ${file.name}. This may take a few moments.`,
        });
      }
    };
    input.click();
  };

  const handleQuickAction = (action) => {
    switch (action.label) {
      case "Add Transaction":
        setIsAddTransactionModalOpen(true);
        break;
      case "Import Data":
        handleImportData();
        break;
      case "Set Goal":
        setIsCreateGoalModalOpen(true);
        break;
      case "View Analytics":
        navigate("/analytics");
        break;
      default:
        break;
    }
  };

  return (
    <GlassCard variant="premium">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Quick Actions
        </h3>
        <p className="text-sm text-gray-600">
          Get started with these common tasks
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {quickActions.map((action, index) => (
          <Button
            key={index}
            variant="ghost"
            className="h-auto p-4 flex items-center sm:flex-col sm:items-start space-x-3 sm:space-x-0 sm:space-y-3 hover:bg-gray-50 border border-gray-100 hover:border-gray-200 transition-all duration-200 w-full justify-start"
            onClick={() => handleQuickAction(action)}
          >
            <div
              className={`h-10 w-10 ${action.color} rounded-lg flex items-center justify-center flex-shrink-0`}
            >
              <action.icon className="h-5 w-5 text-white" />
            </div>
            <div className="text-left flex-1 sm:flex-none">
              <div className="font-medium text-gray-900 text-sm">
                {action.label}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {action.description}
              </div>
            </div>
          </Button>
        ))}
      </div>

      <AddTransactionModal
        isOpen={isAddTransactionModalOpen}
        onClose={() => setIsAddTransactionModalOpen(false)}
      />

      <CreateGoalModal
        isOpen={isCreateGoalModalOpen}
        onClose={() => setIsCreateGoalModalOpen(false)}
      />

      <ExportReportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />
    </GlassCard>
  );
};
