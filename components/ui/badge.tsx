import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-ink before:h-2.5 before:w-2.5 before:flex-shrink-0 before:content-['']",
  {
    variants: {
      variant: {
        default: "before:bg-gray-300",
        primary: "before:bg-green-600",
        success: "before:bg-green-600",
        warning: "before:bg-sun",
        danger: "before:bg-chili",
        info: "before:bg-blue-600",
        purple: "before:bg-purple-600",
        orange: "before:bg-orange-500",
        indigo: "before:bg-indigo-600",
        outline: "border border-gray-200 text-gray-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
