"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bold, Italic, Link2, List, Underline, Copy, Check, Mail, Save, Send } from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { AssetType } from "./AssetTabs";
import { AssetData, updateAsset } from "@/services/claims";
import { publishToLinkedIn, getLinkedinAccount } from "@/services/linkedin";
import { sendEmail } from "@/services/email";
import { useToast } from "@/contexts/ToastContext";

interface AssetEditorProps {
  assetType: AssetType;
  language: string;
  assets: AssetData[];
  projectId: string;
}

// Mapping des types d'assets backend vers les types frontend
const BACKEND_TO_FRONTEND: Record<string, AssetType> = {
  VALUE_PROPOSITION: "value_proposition",
  ONE_PAGER: "one_pager",
  PITCH_DECK: "pitch_deck",
  EMAIL: "email",
  SOCIAL_POST: "linkedin",
  LANDING_PAGE: "landing_page",
};

const FRONTEND_TO_BACKEND: Record<AssetType, string> = {
  value_proposition: "VALUE_PROPOSITION",
  one_pager: "ONE_PAGER",
  pitch_deck: "PITCH_DECK",
  email: "EMAIL",
  linkedin: "SOCIAL_POST",
  landing_page: "LANDING_PAGE",
};

const ASSET_TITLES: Record<AssetType, string> = {
  value_proposition: "Proposition de valeur",
  one_pager: "One-Pager",
  pitch_deck: "Pitch Deck",
  email: "Email de prospection",
  linkedin: "Post LinkedIn",
  landing_page: "Landing Page",
};

const FALLBACK_TEMPLATES: Record<AssetType, string> = {
  value_proposition:
    "Proposition de valeur\n\n[Décrivez le résultat apporté à votre client cible à partir des informations validées.]\n\nBénéfices clés\n[Ajoutez les bénéfices confirmés par vos sources.]\n\nPreuves\n[Reliez chaque claim factuel à un extrait documentaire.]\n\nAppel à l'action\n[Définissez la prochaine étape souhaitée.]",
  one_pager:
    "Titre\n[Présentez votre offre en une phrase vérifiable.]\n\nLe défi client\n[Décrivez le besoin documenté.]\n\nVotre solution\n[Expliquez l'approche et ses bénéfices validés.]\n\nPreuves et cas d'usage\n[Ajoutez les références aux sources.]\n\nProchaine étape\n[Ajoutez un appel à l'action.]",
  pitch_deck:
    "1. Titre et proposition de valeur\n2. Contexte et besoin client\n3. Solution\n4. Bénéfices validés\n5. Preuves et cas d'usage\n6. Prochaine étape\n\n[Complétez chaque partie avec les informations approuvées.]",
  email:
    "Objet : [À définir]\n\nBonjour [Prénom],\n\n[Présentez le contexte et le besoin client.]\n\n[Expliquez la valeur proposée avec des éléments validés.]\n\n[Ajoutez une preuve sourcée, si disponible.]\n\n[Proposez une prochaine étape.]\n\nCordialement,\n[Signature]",
  linkedin:
    "Accroche\n[Ouvrez sur un enjeu client documenté.]\n\nDéveloppement\n[Partagez un enseignement et des faits vérifiables.]\n\nConclusion\n[Invitez à poursuivre la conversation.]",
  landing_page:
    "# Landing Page\n\n## H1\n[Titre principal avec proposition de valeur]\n\n## Sous-titre\n[Bénéfice clé en une phrase]\n\n## Fonctionnalités & bénéfices\n[Liste des fonctionnalités avec preuves]\n\n## Preuves sociales\n[Témoignages, cas clients, métriques]\n\n## CTA\n[Appel à l'action clair]",
};

export function AssetEditor({ assetType, language, assets, projectId }: AssetEditorProps) {
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const { info, success, error: toastError } = useToast();
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [linkedInPublishStatus, setLinkedInPublishStatus] = useState<{
    hasToken: boolean;
    isExpired: boolean;
    userId?: string;
  } | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [ctxEmail, setCtxEmail] = useState("");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Trouve l'asset correspondant au type courant
  const currentAsset = assets.find(
    (a) => BACKEND_TO_FRONTEND[a.asset_type] === assetType
  );

  // Charge le contenu de l'asset ou le template de fallback
  useEffect(() => {
    if (currentAsset?.content) {
      setContent(currentAsset.content);
    } else {
      setContent(FALLBACK_TEMPLATES[assetType]);
    }
    setSaved(false);
  }, [assetType, currentAsset]);

  // Vérifie le statut du compte LinkedIn pour le projet
  useEffect(() => {
    if (assetType !== "linkedin") return;
    let cancelled = false;
    (async () => {
      try {
        const status = await getLinkedinAccount(projectId);
        if (!cancelled) setLinkedInPublishStatus(status);
      } catch {
        if (!cancelled) setLinkedInPublishStatus(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [assetType, projectId]);

  // Sauvegarde automatique avec debounce
  const handleSave = async (text: string) => {
    if (!currentAsset) return;
    setSaving(true);
    try {
      await updateAsset(projectId, currentAsset.id, { content: text });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      toastError(e instanceof Error ? e.message : "Erreur de sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setContent(text);
    setSaved(false);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (currentAsset) {
      saveTimer.current = setTimeout(() => handleSave(text), 1200);
    }
  };

  const formatSelection = (prefix: string, suffix = "") => {
    const editor = editorRef.current;
    if (!editor) return;
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selected = editor.value.slice(start, end) || "texte";
    editor.setRangeText(`${prefix}${selected}${suffix}`, start, end, "select");
    setContent(editor.value);
    editor.focus();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      success("Contenu copié dans le presse-papiers");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toastError("Copie impossible");
    }
  };

  const handleEmail = async () => {
    if (!content.trim()) {
      toastError("Le contenu est vide.");
      return;
    }

    setSendingEmail(true);
    try {
      const response = await sendEmail({
        to: ctxEmail || "",
        subject: "Opportunité de collaboration",
        html: content,
        text: content,
      });
      if (response.status === "sent") {
        success(`Email envoyé via ${response.provider} !`);
      } else {
        toastError("Erreur lors de l'envoi de l'email");
      }
    } catch (e: any) {
      toastError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setSendingEmail(false);
    }
  };

  const handleLinkedInPublish = async () => {
    if (!content.trim()) {
      toastError("Le contenu est vide.");
      return;
    }

    // Si un token LinkedIn valide est disponible, publier via l'API
    if (linkedInPublishStatus?.hasToken && !linkedInPublishStatus?.isExpired) {
      setPublishing(true);
      try {
        await publishToLinkedIn(projectId, content, "person");
        success("Publication LinkedIn effectuée avec succès !");
      } catch (e) {
        toastError(e instanceof Error ? e.message : "Erreur lors de la publication LinkedIn");
      } finally {
        setPublishing(false);
      }
    } else {
      // Fallback : ouvrir LinkedIn dans un nouvel onglet
      const url = "https://www.linkedin.com/feed/";
      window.open(url, "_blank", "noopener,noreferrer");
      info("Ouvrez LinkedIn puis collez le contenu de l'éditeur dans votre publication");
    }
  };

  const isLinkedIn = assetType === "linkedin";
  const isEmail = assetType === "email";
  const isLandingPage = assetType === "landing_page";

  const linkedInConnected = linkedInPublishStatus?.hasToken && !linkedInPublishStatus?.isExpired;
  const linkedInExpired = linkedInPublishStatus?.hasToken && linkedInPublishStatus?.isExpired;

  return (
    <Card className="min-h-[480px] overflow-hidden rounded-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-slate-800">{ASSET_TITLES[assetType]}</h2>
          <p className="mt-0.5 text-[10px] text-slate-400">
            {currentAsset ? "Contenu généré · modifiable" : "Brouillon · contenu non vérifié"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {saving ? (
            <Badge variant="muted" className="text-[9px]">
              Sauvegarde…
            </Badge>
          ) : saved ? (
            <Badge variant="success" className="text-[9px]">
              ✓ Enregistré
            </Badge>
          ) : currentAsset ? (
            <Badge variant="info" className="text-[9px]">
              Auto-save
            </Badge>
          ) : (
            <Badge variant="warning" className="text-[9px]">
              À générer
            </Badge>
          )}
        </div>
      </div>

      {/* Barre d'outils d'édition */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-100 px-3 py-2">
        <button type="button" aria-label="Gras" onClick={() => formatSelection("**", "**")} className="rounded p-1.5 text-slate-500 hover:bg-slate-100"><Bold size={15} /></button>
        <button type="button" aria-label="Italique" onClick={() => formatSelection("*", "*")} className="rounded p-1.5 text-slate-500 hover:bg-slate-100"><Italic size={15} /></button>
        <button type="button" aria-label="Souligné" onClick={() => formatSelection("<u>", "</u>")} className="rounded p-1.5 text-slate-500 hover:bg-slate-100"><Underline size={15} /></button>
        <span className="mx-1 h-5 border-l border-slate-200" />
        <button type="button" aria-label="Liste à puces" onClick={() => formatSelection("- ")} className="rounded p-1.5 text-slate-500 hover:bg-slate-100"><List size={15} /></button>
        <button type="button" aria-label="Lien" onClick={() => formatSelection("[", "](url)")} className="rounded p-1.5 text-slate-500 hover:bg-slate-100"><Link2 size={14} /></button>

        <div className="ml-auto flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={handleCopy} className="h-7 px-2 text-[10px]">
            {copied ? <Check size={12} className="mr-1" /> : <Copy size={12} className="mr-1" />}
            {copied ? "Copié" : "Copier"}
          </Button>
          {isLinkedIn && (
            <div className="flex items-center gap-1.5">
              <Button
                variant={linkedInConnected ? "primary" : "outline"}
                size="sm"
                onClick={handleLinkedInPublish}
                disabled={publishing}
                className="h-7 px-2 text-[10px] bg-[#0a66c2] hover:bg-[#084d94]"
              >
                <Send size={12} className="mr-1" />
                {publishing ? "Publication…" : "Publier"}
              </Button>
              {linkedInConnected && (
                <Badge variant="success" className="text-[9px] ml-1">
                  ✓ Connecté
                </Badge>
              )}
              {linkedInExpired && (
                <Badge variant="warning" className="text-[9px] ml-1">
                  Token expiré
                </Badge>
              )}
              {!linkedInConnected && !linkedInExpired && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open("http://localhost:8000/api/v1/linkedin/start", "_blank")}
                  className="h-7 px-2 text-[10px]"
                >
                  Connecter LinkedIn
                </Button>
              )}
            </div>
          )}
          {isEmail && (
            <div className="flex items-center gap-1.5">
              <input
                type="email"
                placeholder="destinataire@exemple.com"
                value={ctxEmail}
                onChange={(e) => setCtxEmail(e.target.value)}
                className="h-7 w-40 border border-slate-200 rounded px-2 text-[10px] focus:border-sky-500 focus:outline-none"
              />
              <Button
                variant="primary"
                size="sm"
                onClick={handleEmail}
                disabled={sendingEmail || !ctxEmail.trim()}
                className="h-7 px-2 text-[10px]"
              >
                <Mail size={12} className="mr-1" />
                {sendingEmail ? "Envoi…" : "Envoyer"}
              </Button>
            </div>
          )}
        </div>
      </div>

      <CardBody className="p-0">
        <textarea
          ref={editorRef}
          value={content}
          onChange={handleChange}
          aria-label={`Contenu de l'asset ${ASSET_TITLES[assetType]}`}
          spellCheck
          className="min-h-[360px] w-full resize-y border-0 bg-white px-5 py-5 font-sans text-sm leading-7 text-slate-700 outline-none placeholder:text-slate-400 focus:ring-0"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5 text-[10px] text-slate-400">
          <span>
            {currentAsset
              ? `${content.length} caractères · sauvegarde auto activée`
              : "Générez le Pack GTM pour charger le contenu"}
          </span>
          <span className="flex items-center gap-1">
            {saving && <Save size={10} className="animate-pulse" />}
            {currentAsset ? "Modifications sauvegardées côté serveur" : "Non sauvegardé"}
          </span>
        </div>
      </CardBody>
    </Card>
  );
}
