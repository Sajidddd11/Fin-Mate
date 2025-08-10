import React from "react";
import { GlassCard } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";

export const OverviewCard = ({
  title,
  value,
  change,
  changeType,
  icon: Icon,
  description,
  className,
}) => {
  return (
    <GlassCard
      className={cn(
        "shadow-md hover:shadow-premium py-4 md:p-6  transition-all duration-300 border border-blue-200 dark:border-blue-100 bg-opacity-15",
        className,
      )}
      
    >
      <div className="flex items-center justify-end ">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-2">
            <Icon className="h-5 w-5 text-finmate-primary" />
            <p className="text-sm font-medium text-gray-600 dark:text-gray-300">{title}</p>
          </div>
          <div className="space-y-1">
            {(() => {
           
              let numericValue = 0;
              if (typeof value === "number") {
                numericValue = value;
              } else if (typeof value === "string") {
              
                const cleaned = value.replace(/[^0-9.]/g, "");
                numericValue = parseFloat(cleaned) || 0;
              } else if (React.isValidElement(value) && value.props?.amount !== undefined) {
              
                numericValue = value.props.amount;
              }
              const isBig = numericValue > 99999;
              return (
                <p
                  className={
                    "text-2xl font-bold text-gray-900 dark:text-white " +
                    (isBig ? "md:text-2xl" : "md:text-3xl")
                  }
                >
                  {value}
                </p>
              );
            })()}
            <div className="flex items-center space-x-2">
              <span
                className={cn(
                  "text-sm font-medium",
                  changeType === "positive" && "text-finmate-secondary",
                  changeType === "negative" && "text-finmate-error",
                  changeType === "neutral" && "text-gray-500 dark:text-gray-400",
                )}
              >
                {change}
              </span>
              {description && (
                <span className="text-xs text-gray-500 dark:text-gray-400">{description}</span>
              )}
            </div>
          </div>
        </div>
        <div className="ml-4 ">
          <div
            className={cn(
              "h-12 w-12 rounded-xl flex items-center justify-center",
              changeType === "positive" && "bg-finmate-secondary/10 dark:bg-finmate-secondary/20",
              changeType === "negative" && "bg-finmate-error/10 dark:bg-finmate-error/20",
              changeType === "neutral" && "bg-gray-100 dark:bg-gray-800",
            )}
          >
            <Icon
              className={cn(
                "h-6 w-6",
                changeType === "positive" && "text-finmate-secondary",
                changeType === "negative" && "text-finmate-error",
                changeType === "neutral" && "text-gray-600 dark:text-gray-300",
              )}
            />
          </div>
        </div>
      </div>
    </GlassCard>
  );
};
