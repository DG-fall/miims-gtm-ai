import React from "react";
import { Badge } from "@/components/ui/Badge";
import { ClaimStatus } from "@/types/domain";

interface ClaimBadgeProps {
  status: ClaimStatus;
  onClick?: () => void;
}

export function ClaimBadge({ status, onClick }: ClaimBadgeProps) {
  let variant: "success" | "warning" | "danger" = "success";
  let label = "Vérifié (Source-to-Claim)";

  if (status === "unverified") {
    variant = "warning";
    label = "Non vérifié";
  } else if (status === "disputed") {
    variant = "danger";
    label = "Contesté";
  }

  return (
    <button type="button" onClick={onClick} className="inline-block cursor-pointer">
      <Badge variant={variant} className="text-[10px] tracking-tight">
        {label}
      </Badge>
    </button>
  );
}
