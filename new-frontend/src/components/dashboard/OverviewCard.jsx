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
        
              let textSize = "md:text-3xl"; // default size

              if (React.isValidElement(value) && value.type?.name === 'FormatTaka') {
          
                const amount = value.props.amount || 0;
                if (amount > 999999) {
                  textSize = "md:text-xl";
                } else if (amount > 99999) {
                  textSize = "md:text-2xl";
                }
              } else if (typeof value === "number") {

                if (value > 999999) {
                  textSize = "md:text-xl";
                } else if (value > 99999) {
                  textSize = "md:text-2xl";
                }
              } else if (typeof value === "string") {

                const numericMatch = value.match(/[\d,]+/);
                if (numericMatch) {
                  const numericStr = numericMatch[0].replace(/,/g, "");
                  const numericValue = parseInt(numericStr);
                  if (numericValue > 999999) {
                    textSize = "md:text-xl";
                  } else if (numericValue > 99999) {
                    textSize = "md:text-2xl";
                  }
                } else if (value.length > 15) {

                  textSize = "md:text-xl";
                } else if (value.length > 10) {
                  textSize = "md:text-2xl";
                }
              }
              
              return (
                <div
                  className={`text-2xl ${textSize} font-bold text-gray-900 dark:text-white`}
                >
                  {value}
                </div>
              );
            })()}
            <div className="flex items-center space-x-2">
              {(() => {
      
                let changeTextSize = "text-sm";
                let descriptionTextSize = "text-sm"; 
                
                if (typeof change === "string") {
               
                  const numericMatch = change.match(/[+-]?[\d,]+/);
                  if (numericMatch) {
                    const numericStr = numericMatch[0].replace(/,/g, "");
                    const numericValue = parseInt(numericStr.replace(/[+-]/g, ""));
                    if (numericValue > 999) {
                      changeTextSize = "text-xs";
                      descriptionTextSize = "text-xs";
                    }
                  }
                } else if (typeof change === "number") {
                  if (Math.abs(change) > 999) {
                    changeTextSize = "text-xs";
                    descriptionTextSize = "text-xs";
                  }
                }
                
                return (
                  <>
                    <span
                      className={cn(
                        `${changeTextSize} font-medium`,
                        changeType === "positive" && "text-finmate-secondary",
                        changeType === "negative" && "text-finmate-error",
                        changeType === "neutral" && "text-gray-500 dark:text-gray-400",
                      )}
                    >
                      {change}
                    </span>
                    {description && (
                      <span className={`${descriptionTextSize} text-gray-500 dark:text-gray-400`}>{description}</span>
                    )}
                  </>
                );
              })()}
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
