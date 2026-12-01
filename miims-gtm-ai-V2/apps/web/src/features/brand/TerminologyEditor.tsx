import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function TerminologyEditor() {
  const [terms, setTerms] = useState([
    { forbidden: "Plateforme cloud", preferred: "Infrastructure de confiance SecNumCloud" },
    { forbidden: "Pas cher", preferred: "Optimisé en TCO (Coût Total de Possession)" },
  ]);

  const [forbidden, setForbidden] = useState("");
  const [preferred, setPreferred] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forbidden || !preferred) return;
    setTerms([...terms, { forbidden, preferred }]);
    setForbidden("");
    setPreferred("");
  };

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Règles Terminologiques & Lexique Imposé
        </h4>
        <p className="text-xs text-gray-400 mt-0.5">
          Définissez les termes à bannir et le vocabulaire à privilégier dans l'ensemble des contenus générés.
        </p>
      </div>

      <div className="bg-white border border-surface-border rounded-lg divide-y divide-surface-border">
        {terms.map((item, index) => (
          <div key={index} className="p-3 text-xs flex items-center justify-between">
            <div>
              <span className="line-through text-red-500 mr-2 font-medium">{item.forbidden}</span>
              <span className="text-gray-400">➜</span>
              <span className="text-emerald-600 font-semibold ml-2">{item.preferred}</span>
            </div>
            <button
              onClick={() => setTerms(terms.filter((_, i) => i !== index))}
              className="text-gray-400 hover:text-red-500"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <Input
          placeholder="Terme à éviter..."
          value={forbidden}
          onChange={(e) => setForbidden(e.target.value)}
          className="text-xs"
        />
        <Input
          placeholder="Terme imposé..."
          value={preferred}
          onChange={(e) => setPreferred(e.target.value)}
          className="text-xs"
        />
        <Button type="submit" variant="secondary" size="sm">
          Ajouter
        </Button>
      </form>
    </div>
  );
}
