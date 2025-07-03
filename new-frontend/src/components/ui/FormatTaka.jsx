import React from "react";
import { formatCurrency } from "@/lib/utils";

export default function FormatTaka({ amount, className = "" }) {
  const formatted = formatCurrency(amount);
  const [symbol, ...rest] = formatted.split(/(?<=৳)/);
  return (
    <span className={className}>
      <span className="font-extrabold text-2.5xl">৳</span>
      {rest.join("")}
    </span>
  );
}