import React from "react";
import { Button } from "@/components/ui/Button";

interface ClaimReviewActionsProps {
  onVerify?: () => void;
  onFlag?: () => void;
}

export function ClaimReviewActions({ onVerify, onFlag }: ClaimReviewActionsProps) {
  return (
    <div className="flex items-center gap-2 pt-2 border-t border-surface-border">
      <Button variant="outline" size="sm" onClick={onFlag} className="text-red-600 hover:text-red-700">
        Contester la source
      </Button>
      <Button variant="primary" size="sm" onClick={onVerify}>
        Valider l'affirmation
      </Button>
    </div>
  );
}
