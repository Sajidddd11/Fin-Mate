import * as React from "react";
import { cn } from "@/lib/utils";
import { cva } from "class-variance-authority";

const glassCardVariants = cva(
  "relative overflow-hidden rounded-xl backdrop-blur-sm transition-all duration-200 max-w-full",
  {
    variants: {
      variant: {
        default: "bg-white/90 dark:bg-gray-900/90 border border-white/20 dark:border-gray-800/30 shadow-glass",
        subtle: "bg-white/60 dark:bg-gray-900/60 border border-white/10 dark:border-gray-800/20 shadow-card",
        premium: "bg-white/95 dark:bg-gray-900/95 border border-white/30 dark:border-gray-800/40 shadow-premium",
        solid: "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-card",
      },
      size: {
        sm: "p-4",
        default: "p-6",
        lg: "p-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const GlassCard = React.forwardRef(
  ({ className, variant, size, blur = true, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          glassCardVariants({ variant, size }),
          !blur && "backdrop-blur-none",
          "hover:shadow-card-hover hover:scale-[1.02] w-full",
          className,
        )}
        {...props}
      >
        {/* Glass effect overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-white/5 to-transparent dark:from-gray-800/10 dark:via-gray-800/5 dark:to-transparent pointer-events-none" />
        <div className="relative z-10 w-full">{children}</div>
      </div>
    );
  },
);

GlassCard.displayName = "GlassCard";

export { GlassCard, glassCardVariants };
