import * as React from "react";
import { cn } from "@/lib/utils";
import { cva } from "class-variance-authority";

const glassCardVariants = cva(
  "relative overflow-hidden rounded-xl backdrop-blur-sm transition-all duration-200 max-w-full",
  {
    variants: {
      variant: {
        default: "bg-white/90 dark:bg-gray-900/90 border border-white/20 dark:border-gray-800/30 shadow-glass",
        subtle: "bg-white/60 dark:bg-gray-900/60 border border-gray-450/20  ",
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
    
    const [isDark, setIsDark] = React.useState(false);
    React.useEffect(() => {
      const match = window.matchMedia('(prefers-color-scheme: dark)');
      setIsDark(match.matches);
      const handler = (e) => setIsDark(e.matches);
      match.addEventListener('change', handler);
      return () => match.removeEventListener('change', handler);
    }, []);
    return (
      <div
        ref={ref}
        className={cn(
          glassCardVariants({ variant, size }),
          !blur && "backdrop-blur-none",
          "hover:shadow-card-hover hover:scale-[1.01] w-full",
          className,
        )}
        {...props}
      >
        {/* Only show overlay in light mode (not in dark mode) */}
        {!isDark && (
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-white/5 to-transparent pointer-events-none" />
        )}
        <div className="relative z-10 w-full">{children}</div>
      </div>
    );
  },
);

GlassCard.displayName = "GlassCard";

export { GlassCard, glassCardVariants };
