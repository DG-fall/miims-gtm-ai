import React from "react";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";

export function JobProgress() {
  return (
    <Card>
      <CardHeader>
        <h3 className="text-sm font-semibold text-gray-900">Statut des Tâches Asynchrones</h3>
      </CardHeader>
      <CardBody>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-700">Dernier travail d'extraction</span>
            <span className="text-emerald-600 font-semibold">Terminé</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div className="bg-emerald-500 h-1.5 rounded-full w-full"></div>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
