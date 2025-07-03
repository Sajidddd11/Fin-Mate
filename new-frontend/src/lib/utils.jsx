import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 2
  })
    .format(amount || 0)
    .replace('BDT', '৳');
}

export function FormatTaka({ amount }) {
  const formatted = formatCurrency(amount);
  const [symbol, ...rest] = formatted.split(/(?<=৳)/);
  return (
    <span>
      <span className="font-bold text-3xl">৳</span>
      {rest.join("")}
    </span>
  );
}
