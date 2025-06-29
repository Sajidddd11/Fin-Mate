import * as React from "react";
import { cn } from "@/lib/utils";
import { cva } from "class-variance-authority";

const glassCardVariants = cva(
  "relative overflow-hidden rounded-xl backdrop-blur-sm transition-all duration-200 max-w-full",
  {
    variants: {
      variant: {
        default: "bg-white/90 border border-white/20 shadow-glass",
        subtle: "bg-white/60 border border-white/10 shadow-card",
        premium: "bg-white/95 border border-white/30 shadow-premium",
        solid: "bg-white border border-gray-200 shadow-card",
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
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-white/5 to-transparent pointer-events-none" />
        <div className="relative z-10 w-full">{children}</div>
      </div>
    );
  },
);

GlassCard.displayName = "GlassCard";

export { GlassCard, glassCardVariants };
