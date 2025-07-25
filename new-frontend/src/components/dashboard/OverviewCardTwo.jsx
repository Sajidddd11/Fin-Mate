import React from "react";
import { GlassCard } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";

export const OverviewCardTwo = ({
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
        "shadow-md hover:shadow-premium w-full p-2 px-3 md:p-6 rounded-lg  transition-all duration-300 border border-blue-200 dark:border-blue-100 bg-opacity-15",
        className,
      )}
    >
      <div className="w-full flex flex-col md:flex-row items-center md:justify-end ">
        <div className="w-full">
          <div className="flex justify-between items-center md:space-x-2 mb-1">
            <p className="text-[0.6rem] md:text-sm font-medium text-gray-600 dark:text-gray-300">
              {title}
            </p>
            <div className="ml-4 ">
              <div
                className={cn(
                  "h-6 w-6 md:h-12 md:w-12 rounded-xl flex items-center justify-center",
                  changeType === "positive" &&
                    "bg-finmate-secondary/10 dark:bg-finmate-secondary/20",
                  changeType === "negative" &&
                    "bg-finmate-error/10 dark:bg-finmate-error/20",
                  changeType === "neutral" && "bg-gray-100 dark:bg-gray-800",
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 md:h-6 md:w-6",
                    changeType === "positive" && "text-finmate-secondary",
                    changeType === "negative" && "text-finmate-error",
                    changeType === "neutral" &&
                      "text-gray-600 dark:text-gray-300",
                  )}
                />
              </div>
            </div>
          </div>
          <div >
            <p className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">
              {value}
            </p>
            <div className="flex items-end space-x-1">
              <span
                className={cn(
                  "text-sm font-medium",
                  changeType === "positive" && "text-finmate-secondary",
                  changeType === "negative" && "text-finmate-error",
                  changeType === "neutral" &&
                    "text-gray-500 dark:text-gray-400",
                )}
              >
                {change}
              </span>
              {description && (
                <span className="text-[0.6rem] text-gray-500 dark:text-gray-400">
                  {description}
                </span>
              )}
            </div>
          </div>
        </div>
        
      </div>
    </GlassCard>
  );
};
