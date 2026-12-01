"use client";
import React from "react";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useT } from "@/contexts/LocaleContext";

interface ApprovalPanelProps {
  onApprove?: () => void;
  isReady?: boolean;
}

export function ApprovalPanel({ onApprove, isReady = false }: ApprovalPanelProps) {
  const t = useT();
  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Validation Finale du GTM Pack</h3>
        <Badge variant={isReady ? "success" : "warning"}>
          {isReady ? "Prêt pour signature" : "En attente de signature"}
        </Badge>
      </CardHeader>
      <CardBody className="space-y-4">
        <p className="text-xs text-gray-600">
          Avant d'exporter les assets vers vos équipes commerciales ou canaux marketing, confirmez que toutes les allégations ont été vérifiées et que le contenu reflète fidèlement la réalité technique.
        </p>

        <div className="bg-surface-muted p-4 rounded-lg flex items-center justify-between">
          <div className="text-xs text-gray-700">
            <span className="font-semibold block">Statut de la chaîne de confiance :</span>
            En attente de la vérification des claims et de leurs sources.
          </div>
          <Button
            variant="primary"
            size="sm"
            disabled={!onApprove || !isReady}
            onClick={onApprove}
            title={!isReady ? "La validation sera activée lorsque le workflow de revue sera prêt." : undefined}
          >
            Signer & Valider le Pack
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
