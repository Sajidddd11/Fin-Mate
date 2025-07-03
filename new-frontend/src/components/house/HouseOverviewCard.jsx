import React from "react";
import { formatCurrency } from "@/lib/utils";
import FormatTaka from "@/components/ui/FormatTaka";

const HouseOverviewCard = ({
  icon: Icon,
  title,
  amount,
  subtitle, // e.g., date string
  color = "text-finmate-primary",
  iconBg = "bg-green-100",
}) => {
  return (
    <div className="bg-white rounded-xl shadow border p-6 flex flex-col min-w-[260px]">
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-3">
          <div className={`rounded-full ${iconBg} flex items-center justify-center h-10 w-10`}>
            <Icon className={`h-6 w-6 ${color}`} />
          </div>
          <div>
            <div className="font-semibold text-gray-800 flex items-center gap-2">
              {title}
              {subtitle && (
                <span className="text-xs text-gray-400 font-normal ml-2">{subtitle}</span>
              )}
            </div>
          </div>
        </div>
        <span className="text-2xl font-bold text-gray-900"><FormatTaka amount={amount} /></span>
      </div>
    </div>
  );
};

export default HouseOverviewCard; 