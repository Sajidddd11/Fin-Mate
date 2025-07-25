import React, { useState } from "react";
import {
  Plus,
  Upload,
  Download,
  CreditCard,
  Target,
  PieChart,
  DownloadCloudIcon,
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
    icon: DownloadCloudIcon,
    label: "Export Data",
    description: "Download CSV or PDF",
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
  const [isAddTransactionModalOpen, setIsAddTransactionModalOpen] = useState(false);
  const [isCreateGoalModalOpen, setIsCreateGoalModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleActionClick = (label) => {
    switch (label) {
      case "Add Transaction":
        setIsAddTransactionModalOpen(true);
        break;
      case "Export Data":
        setIsExportModalOpen(true);
        break;
      case "Set Goal":
        setIsCreateGoalModalOpen(true);
        break;
      case "View Analytics":
        navigate("/analytics");
        break;
      default:
        toast({
          title: "Feature Coming Soon",
          description: `The ${label} feature will be available soon!`,
        });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Quick Actions</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">Get started with these common tasks</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickActions.map((action) => (
          <GlassCard
            key={action.label}
            variant="subtle"
            className="cursor-pointer hover:scale-[1.03] transition-all"
            onClick={() => handleActionClick(action.label)}
          >
            <div className="flex items-start space-x-4">
              <div
                className={`${action.color} h-10 w-10 rounded-lg flex items-center justify-center text-white`}
              >
                <action.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900 dark:text-gray-100">{action.label}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {action.description}
                </p>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Modals */}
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
    </div>
  );
};
