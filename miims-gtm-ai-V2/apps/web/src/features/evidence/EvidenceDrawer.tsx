import React from "react";
import { Modal } from "@/components/ui/Modal";
import { EvidenceExcerpt } from "./EvidenceExcerpt";
import { ClaimReviewActions } from "./ClaimReviewActions";

interface EvidenceDrawerProps {
  open: boolean;
  onClose: () => void;
  claimText?: string;
}

export function EvidenceDrawer({ open, onClose, claimText }: EvidenceDrawerProps) {
  return (
    <Modal open={open} onClose={onClose} title="Preuve Source-to-Claim" size="lg">
      <div className="space-y-4">
        <div>
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Allégation Marketing
          </h4>
          <p className="text-sm font-medium text-gray-900 mt-1">
            {claimText || "« Solution ultra-rapide capable de traiter vos flux critiques en temps réel. »"}
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Preuve Extraite du Document Source
          </h4>
          <EvidenceExcerpt />
        </div>

        <ClaimReviewActions onVerify={onClose} onFlag={onClose} />
      </div>
    </Modal>
  );
}
