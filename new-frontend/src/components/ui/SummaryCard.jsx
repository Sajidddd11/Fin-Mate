import React from "react";

// Example usage: <SummaryCard title="Total Balance" icon={Wallet} iconColor="text-blue-500 bg-blue-900/60" value="৳500.00" />

const SummaryCard = ({
  title,
  icon: Icon,
  iconColor = "",
  value,
  valuePrefix = "",
  className = "",
}) => {
  return (
    <div
      className={`relative flex flex-col justify-between rounded-2xl p-6 min-w-[220px] bg-gray-900 shadow-lg border border-zinc-800/60 ${className}`}
    >
      <div className="flex items-center justify-between w-full mb-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center text-base font-medium text-gray-200">
              {title}
            </span>
          </div>
          <div className="flex items-end gap-2 mt-2">
            <span className="text-3xl font-bold text-white">
              {valuePrefix}
              {value}
            </span>
          </div>
        </div>
        <div
          className={`flex items-center justify-center rounded-full h-14 w-14 ${iconColor}`}
        >
          {Icon && <Icon className="h-8 w-8" />}
        </div>
      </div>
    </div>
  );
};

export default SummaryCard;
