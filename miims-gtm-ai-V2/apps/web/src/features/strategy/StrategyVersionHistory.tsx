import React from "react";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export function StrategyVersionHistory() {
  return (
    <Card>
      <CardHeader>
        <h3 className="text-sm font-semibold text-gray-900">Historique des Versions</h3>
      </CardHeader>
      <CardBody>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-800">Version 1.0</span>
              <Badge variant="warning">En cours</Badge>
            </div>
            <span className="text-gray-400">Aujourd'hui</span>
          </div>
          <p className="text-xs text-gray-500">
            Initialisation automatique basée sur les métadonnées du projet.
          </p>
        </div>
      </CardBody>
    </Card>
  );
}
