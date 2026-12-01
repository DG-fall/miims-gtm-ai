"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";

export function StrategyApproval() {
  return (
    <Card className="border-brand-200 bg-brand-50/30">
      <CardBody className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-amber-500"></span>
            Validation Humaine Requise (Human Gate)
          </h4>
          <p className="text-xs text-gray-500 mt-0.5">
            La validation de la stratégie GTM est obligatoire avant de lancer la production des supports marketing (Content Factory).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            Demander révision
          </Button>
          <Button variant="primary" size="sm">
            Approuver la stratégie
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
