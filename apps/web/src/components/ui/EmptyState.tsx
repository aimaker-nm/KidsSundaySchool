import { ReactNode } from "react";
import { Card } from "./Card";
import { Mascot } from "@/components/brand/Mascot";

/** Centered empty / error state with a mascot (or a custom icon). */
export function EmptyState({ title, text, action, mascot = "5-9", icon, className = "" }: {
  title: ReactNode; text?: ReactNode; action?: ReactNode; mascot?: string | null; icon?: ReactNode; className?: string;
}) {
  return (
    <Card className={`text-center py-10 ${className}`}>
      <div className="flex justify-center mb-3">
        {icon ?? <Mascot age={mascot} className="w-20" decorative />}
      </div>
      <p className="font-display font-semibold text-lg text-ld-text">{title}</p>
      {text && <p className="text-sm text-[#6B5E85] font-semibold mt-1 max-w-md mx-auto">{text}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </Card>
  );
}
