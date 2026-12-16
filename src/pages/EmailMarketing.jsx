import React, { useState, useEffect, useCallback, useId } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Mail,
  Send,
  Plus,
  Play,
  Pause,
  Clock,
  Trash2,
  Edit3,
  Eye,
  RefreshCw,
  Users,
  CheckCircle2,
  Sparkles,
  BarChart3,
  ArrowRight,
  Sliders,
  Calendar,
  Check,
  Search,
  Filter,
  Layers,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Info,
  Upload,
  Download,
} from "lucide-react";
import ImportContactsDialog from "@/components/ImportContactsDialog";
import { exportContactsXlsx } from "@/lib/contactImporter";

export default function EmailMarketing() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("sequences"); // 'sequences' | 'campaigns' | 'subscribers' | 'logs'
  const [loading, setLoading] = useState(true);

  // Data states
  const [overview, setOverview] = useState({
    total_subscribers: 0,
    active_sequences: 0,
    total_sequences: 0,
    total_campaigns: 0,
    total_sent: 0,
    average_open_rate: 0,
    average_click_rate: 0,
  });
  const [sequences, setSequences] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [logs, setLogs] = useState([]);

  // Search & filter
  const [subscriberQuery, setSubscriberQuery] = useState("");
  const [expandedSequenceId, setExpandedSequenceId] = useState(null);

  // Dialog states
  const [isNewSequenceOpen, setIsNewSequenceOpen] = useState(false);
  const [isEditStepOpen, setIsEditStepOpen] = useState(false);
  const [isNewCampaignOpen, setIsNewCampaignOpen] = useState(false);
  const [isNewSubscriberOpen, setIsNewSubscriberOpen] = useState(false);
  const [isImportSubscribersOpen, setIsImportSubscribersOpen] = useState(false);
  const [isTestEmailOpen, setIsTestEmailOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Active form objects
  const [currentSequence, setCurrentSequence] = useState(null);
  const [currentStep, setCurrentStep] = useState(null);
  const [previewContent, setPreviewContent] = useState({ subject: "", body: "" });

  // Form states
  const [newSeqName, setNewSeqName] = useState("");
  const [newSeqDesc, setNewSeqDesc] = useState("");
  const [newSeqTrigger, setNewSeqTrigger] = useState("contact_created");

  const [stepSubject, setStepSubject] = useState("");
  const [stepPreview, setStepPreview] = useState("");
  const [stepDelay, setStepDelay] = useState(0);
  const [stepBody, setStepBody] = useState("");

  const [campaignTitle, setCampaignTitle] = useState("");
  const [campaignSubject, setCampaignSubject] = useState("");
  const [campaignPreview, setCampaignPreview] = useState("");
  const [campaignAudience, setCampaignAudience] = useState("all");
  const [campaignBody, setCampaignBody] = useState("");

  const [subName, setSubName] = useState("");
  const [subEmail, setSubEmail] = useState("");
  const [subCompany, setSubCompany] = useState("");
  const [subTags, setSubTags] = useState("");

  const [testRecipient, setTestRecipient] = useState(user?.email || "");
  const [testSubject, setTestSubject] = useState("");
  const [testBody, setTestBody] = useState("");

  // Fetch all initial data
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [overviewRes, seqRes, campRes, subRes, logsRes] = await Promise.all([
        api.get("/email-marketing/overview"),
        api.get("/email-marketing/sequences"),
        api.get("/email-marketing/campaigns"),
        api.get("/email-marketing/subscribers"),
        api.get("/email-marketing/logs"),
      ]);
      setOverview(overviewRes.data);
      setSequences(seqRes.data);
      if (seqRes.data.length > 0 && !expandedSequenceId) {
        setExpandedSequenceId(seqRes.data[0].id);
      }
      setCampaigns(campRes.data);
      setSubscribers(subRes.data);
      setLogs(logsRes.data);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Errore nel caricamento dei dati");
    } finally {
      setLoading(false);
    }
  }, [expandedSequenceId]);

  useEffect(() => {
    fetchData();
  }, []);

  // Sequence handlers
  const handleToggleSequence = async (seqId, e) => {
    e?.stopPropagation();
    try {
      const { data } = await api.patch(`/email-marketing/sequences/${seqId}/toggle`);
      setSequences((prev) => prev.map((s) => (s.id === seqId ? data : s)));
      toast.success(
        data.status === "active"
          ? "Sequenza di follow-up attivata con successo!"
          : "Sequenza messa in pausa."
      );
    } catch (err) {
      toast.error("Impossibile modificare lo stato della sequenza.");
    }
  };

  const handleCreateSequence = async (e) => {
    e.preventDefault();
    if (!newSeqName.trim()) {
      toast.error("Inserisci un nome per la sequenza.");
      return;
    }
    try {
      const { data } = await api.post("/email-marketing/sequences", {
        name: newSeqName.trim(),
        description: newSeqDesc.trim(),
        trigger: newSeqTrigger,
      });
      setSequences((prev) => [data, ...prev]);
      setExpandedSequenceId(data.id);
      setIsNewSequenceOpen(false);
      setNewSeqName("");
      setNewSeqDesc("");
      toast.success("Nuova sequenza di follow-up creata!");
    } catch (err) {
      toast.error("Errore durante la creazione della sequenza.");
    }
  };

  const handleOpenAddStep = (sequence) => {
    setCurrentSequence(sequence);
    setCurrentStep(null);
    setStepSubject("");
    setStepPreview("");
    setStepDelay((sequence.steps?.length || 0) > 0 ? (sequence.steps[sequence.steps.length - 1].delay_days + 2) : 0);
    setStepBody("");
    setIsEditStepOpen(true);
  };

  const handleOpenEditStep = (sequence, step) => {
    setCurrentSequence(sequence);
    setCurrentStep(step);
    setStepSubject(step.subject);
    setStepPreview(step.preview_text || "");
    setStepDelay(step.delay_days);
    setStepBody(step.body);
    setIsEditStepOpen(true);
  };

  const handleSaveStep = async (e) => {
    e.preventDefault();
    if (!stepSubject.trim()) {
      toast.error("L'oggetto dell'email è obbligatorio.");
      return;
    }
    try {
      let updatedSteps = [...(currentSequence.steps || [])];
      if (currentStep) {
        // Edit existing step
        updatedSteps = updatedSteps.map((st) =>
          st.id === currentStep.id
            ? {
                ...st,
                subject: stepSubject.trim(),
                preview_text: stepPreview.trim(),
                delay_days: Number(stepDelay),
                body: stepBody,
              }
            : st
        );
      } else {
        // Add new step
        const newStep = {
          id: `step-${Date.now()}`,
          step_number: updatedSteps.length + 1,
          delay_days: Number(stepDelay),
          subject: stepSubject.trim(),
          preview_text: stepPreview.trim(),
          body: stepBody,
          sent_count: 0,
          open_rate: 0,
          click_rate: 0,
        };
        updatedSteps.push(newStep);
      }

      // Sort steps by delay_days
      updatedSteps.sort((a, b) => a.delay_days - b.delay_days);
      updatedSteps = updatedSteps.map((s, idx) => ({ ...s, step_number: idx + 1 }));

      const { data } = await api.put(`/email-marketing/sequences/${currentSequence.id}`, {
        steps: updatedSteps,
      });

      setSequences((prev) => prev.map((s) => (s.id === data.id ? data : s)));
      setIsEditStepOpen(false);
      toast.success(currentStep ? "Step aggiornato con successo!" : "Nuovo step aggiunto alla sequenza!");
    } catch (err) {
      toast.error("Errore durante il salvataggio dello step.");
    }
  };

  const handleDeleteStep = async (sequenceId, stepId) => {
    const seq = sequences.find((s) => s.id === sequenceId);
    if (!seq) return;
    const remainingSteps = seq.steps.filter((s) => s.id !== stepId).map((s, idx) => ({ ...s, step_number: idx + 1 }));
    try {
      const { data } = await api.put(`/email-marketing/sequences/${sequenceId}`, {
        steps: remainingSteps,
      });
      setSequences((prev) => prev.map((s) => (s.id === data.id ? data : s)));
      toast.success("Step rimosso dalla sequenza.");
    } catch (err) {
      toast.error("Impossibile eliminare lo step.");
    }
  };

  // Campaign handlers
  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    if (!campaignTitle.trim() || !campaignSubject.trim()) {
      toast.error("Titolo e oggetto sono obbligatori.");
      return;
    }
    try {
      const { data } = await api.post("/email-marketing/campaigns", {
        title: campaignTitle.trim(),
        subject: campaignSubject.trim(),
        preview_text: campaignPreview.trim(),
        target_audience: campaignAudience,
        body: campaignBody,
      });
      setCampaigns((prev) => [data, ...prev]);
      setIsNewCampaignOpen(false);
      setCampaignTitle("");
      setCampaignSubject("");
      setCampaignPreview("");
      setCampaignBody("");
      toast.success("Campagna creata come bozza!");
    } catch (err) {
      toast.error("Errore durante la creazione della campagna.");
    }
  };

  const handleSendCampaign = async (campaignId) => {
    try {
      const { data } = await api.post(`/email-marketing/campaigns/${campaignId}/send`);
      setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? data : c)));
      fetchData(); // refresh overview & logs
      toast.success(`Campagna inviata a ${data.recipient_count} contatti!`);
    } catch (err) {
      toast.error("Errore durante l'invio della campagna.");
    }
  };

  // Sync Subscribers from CRM (bidirectional)
  const handleSyncCRM = async () => {
    try {
      const { data } = await api.post("/email-marketing/subscribers/sync", {
        bidirectional: true,
      });
      toast.success(
        `Sincronizzazione completata! Aggiunti ${data.added || 0} contatti all'audience e ${
          data.added_customers || 0
        } alla rubrica Contatti.`
      );
      fetchData();
    } catch (err) {
      toast.error("Errore durante la sincronizzazione con il CRM.");
    }
  };

  // Bulk import subscribers from CSV / Excel
  const handleImportSubscribers = async ({
    contacts,
    skipDuplicates,
    syncOtherSection,
    defaultTags,
  }) => {
    const { data } = await api.post("/email-marketing/subscribers/import", {
      contacts,
      skipDuplicates,
      syncToCustomers: syncOtherSection,
      defaultTags,
    });
    const parts = [];
    if (data.imported > 0) parts.push(`${data.imported} contatti email importati`);
    if (data.synced_customers > 0) parts.push(`${data.synced_customers} aggiunti ai Contatti`);
    if (data.skipped > 0) parts.push(`${data.skipped} duplicati saltati`);
    toast.success(
      parts.length > 0
        ? `Importazione completata: ${parts.join(", ")}.`
        : "Nessun nuovo contatto aggiunto (tutti già presenti)."
    );
    await fetchData();
  };

  // Delete Subscriber
  const handleDeleteSubscriber = async (subId) => {
    try {
      await api.delete(`/email-marketing/subscribers/${subId}`);
      setSubscribers((prev) => prev.filter((s) => s.id !== subId));
      toast.success("Contatto rimosso dall'audience.");
    } catch (err) {
      toast.error("Errore durante la rimozione del contatto.");
    }
  };

  // Create Subscriber
  const handleCreateSubscriber = async (e) => {
    e.preventDefault();
    if (!subName.trim() || !subEmail.trim()) {
      toast.error("Nome ed email sono obbligatori.");
      return;
    }
    try {
      const tagsArray = subTags
        ? subTags.split(",").map((t) => t.trim()).filter(Boolean)
        : ["Manuale"];
      const { data } = await api.post("/email-marketing/subscribers", {
        name: subName.trim(),
        email: subEmail.trim(),
        company: subCompany.trim(),
        tags: tagsArray,
      });
      setSubscribers((prev) => [data, ...prev]);
      setIsNewSubscriberOpen(false);
      setSubName("");
      setSubEmail("");
      setSubCompany("");
      setSubTags("");
      toast.success("Contatto aggiunto all'audience!");
    } catch (err) {
      toast.error("Errore durante la creazione del contatto.");
    }
  };

  // Send Test Email Simulation
  const handleSendTestEmail = async (e) => {
    e.preventDefault();
    if (!testRecipient.trim() || !testSubject.trim()) {
      toast.error("Destinatario e oggetto sono obbligatori.");
      return;
    }
    try {
      await api.post("/email-marketing/send-test", {
        recipient: testRecipient.trim(),
        subject: testSubject.trim(),
        body: testBody,
      });
      setIsTestEmailOpen(false);
      toast.success(`Email di test simulata con successo per ${testRecipient}!`);
      fetchData();
    } catch (err) {
      toast.error("Errore durante l'invio dell'email di test.");
    }
  };

  // Preview helper
  const handleOpenPreview = (subject, body) => {
    const firstSub = subscribers[0];
    const fullName = firstSub?.name?.trim() || "";
    const nameParts = fullName ? fullName.split(/\s+/) : [];
    const firstName = nameParts[0] || "[Nome]";
    const lastName = nameParts.slice(1).join(" ") || "[Cognome]";
    const company = firstSub?.company?.trim() || "[Azienda]";
    const email = firstSub?.email?.trim() || "[Email]";

    const replaceTokens = (text = "") =>
      text
        .replace(/\{nome\}/gi, firstName)
        .replace(/\{cognome\}/gi, lastName)
        .replace(/\{azienda\}/gi, company)
        .replace(/\{email\}/gi, email);

    setPreviewContent({
      subject: replaceTokens(subject),
      body: replaceTokens(body),
    });
    setIsPreviewOpen(true);
  };

  // Insert tag in step body helper
  const insertTag = (tag) => {
    setStepBody((prev) => `${prev} ${tag}`);
  };

  return (
    <div
      role="region"
      aria-label="Email Marketing e Automazioni Follow-up"
      className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8"
    >
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Mail size={26} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">
                Automazioni & Newsletter
              </p>
              <h1 className="text-3xl font-extrabold text-slate-100 font-display">
                Email Marketing & Autoresponder
              </h1>
            </div>
          </div>
          <p className="text-slate-400 text-sm mt-2 max-w-2xl">
            Automatizza le sequenze di email per i tuoi contatti, invia campagne broadcast
            e monitora aperture, click e consegne in un'unica sezione.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleSyncCRM}
            data-testid="sync-crm-contacts-btn"
            className="border-slate-700 bg-slate-900/80 text-slate-200 hover:bg-slate-800 hover:text-white gap-2 font-medium text-xs h-10"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Sincronizza CRM
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setIsTestEmailOpen(true)}
            data-testid="open-test-email-btn"
            className="border-white/30 text-white hover:bg-white/10 gap-2 font-medium text-xs h-10"
          >
            <Send size={15} aria-hidden="true" />
            Invia Test
          </Button>

          <Button
            type="button"
            onClick={() => setIsNewSequenceOpen(true)}
            data-testid="new-sequence-btn"
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2 text-xs h-10 shadow-lg shadow-amber-500/20"
          >
            <Plus size={16} aria-hidden="true" />
            Nuova Sequenza
          </Button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4" aria-label="Metriche Email Marketing">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs uppercase font-semibold tracking-wider">Iscritti Attivi</span>
            <Users size={16} className="text-amber-400" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-slate-100 mt-2 font-display">
            {overview.total_subscribers ?? subscribers.length}
          </p>
          <p className="text-xs text-emerald-400 font-medium mt-1 flex items-center gap-1">
            <Check size={12} /> Sincronizzati dal CRM
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs uppercase font-semibold tracking-wider">Open Rate Medio</span>
            <Eye size={16} className="text-sky-400" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-slate-100 mt-2 font-display">
            {overview.average_open_rate || 0}%
          </p>
          <p className="text-xs text-sky-400 font-medium mt-1">
            Calcolato sulle email inviate
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs uppercase font-semibold tracking-wider">Click-Through Rate</span>
            <BarChart3 size={16} className="text-emerald-400" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-slate-100 mt-2 font-display">
            {overview.average_click_rate || 0}%
          </p>
          <p className="text-xs text-emerald-400 font-medium mt-1">
            Basato sui click registrati
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs uppercase font-semibold tracking-wider">Email Spedite</span>
            <Send size={16} className="text-indigo-400" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-slate-100 mt-2 font-display">
            {overview.total_sent || 0}
          </p>
          <p className="text-xs text-indigo-400 font-medium mt-1">
            {overview.active_sequences || 0} sequenze attive
          </p>
        </div>
      </div>

      {/* Accessible Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Sezioni Email Marketing"
        className="flex border-b border-slate-800 space-x-2"
      >
        <button
          role="tab"
          id="tab-sequences"
          aria-selected={activeTab === "sequences"}
          aria-controls="panel-sequences"
          onClick={() => setActiveTab("sequences")}
          data-testid="tab-sequences"
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "sequences"
              ? "border-amber-400 text-amber-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Sliders size={16} aria-hidden="true" />
          Sequenze & Autoresponder ({sequences.length})
        </button>

        <button
          role="tab"
          id="tab-campaigns"
          aria-selected={activeTab === "campaigns"}
          aria-controls="panel-campaigns"
          onClick={() => setActiveTab("campaigns")}
          data-testid="tab-campaigns"
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "campaigns"
              ? "border-amber-400 text-amber-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Send size={16} aria-hidden="true" />
          Campagne & Newsletter ({campaigns.length})
        </button>

        <button
          role="tab"
          id="tab-subscribers"
          aria-selected={activeTab === "subscribers"}
          aria-controls="panel-subscribers"
          onClick={() => setActiveTab("subscribers")}
          data-testid="tab-subscribers"
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "subscribers"
              ? "border-amber-400 text-amber-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Users size={16} aria-hidden="true" />
          Audience & Iscritti ({subscribers.length})
        </button>

        <button
          role="tab"
          id="tab-logs"
          aria-selected={activeTab === "logs"}
          aria-controls="panel-logs"
          onClick={() => setActiveTab("logs")}
          data-testid="tab-logs"
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "logs"
              ? "border-amber-400 text-amber-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Clock size={16} aria-hidden="true" />
          Registro Invii
        </button>
      </div>

      {/* TAB 1: SEQUENZE & AUTORESPONDER */}
      {activeTab === "sequences" && (
        <div
          id="panel-sequences"
          role="tabpanel"
          aria-labelledby="tab-sequences"
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-100 font-display">
                Sequenze Email Automatiche
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Ogni volta che un contatto compie un'azione, riceve la catena temporizzata di email configurata.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsNewSequenceOpen(true)}
              className="border-white/30 text-white hover:bg-white/10 gap-1.5 text-xs"
            >
              <Plus size={14} /> Crea Sequenza
            </Button>
          </div>

          <div className="space-y-6">
            {sequences.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-800 bg-slate-900/40 p-10 text-center space-y-3">
                <Sliders size={32} className="mx-auto text-slate-600" aria-hidden="true" />
                <h3 className="text-base font-bold text-slate-200">
                  Nessuna sequenza creata
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Crea la tua prima sequenza automatica per inviare email programmate ai tuoi contatti.
                </p>
                <div className="pt-2">
                  <Button
                    type="button"
                    onClick={() => setIsNewSequenceOpen(true)}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5"
                  >
                    <Plus size={14} /> Crea Prima Sequenza
                  </Button>
                </div>
              </div>
            ) : sequences.map((seq) => {
              const isExpanded = expandedSequenceId === seq.id;
              return (
                <div
                  key={seq.id}
                  data-testid={`sequence-card-${seq.id}`}
                  className="rounded-2xl border-2 border-slate-800 bg-slate-900/70 overflow-hidden shadow-lg"
                >
                  {/* Sequence header card */}
                  <div
                    onClick={() => setExpandedSequenceId(isExpanded ? null : seq.id)}
                    className="p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-800/40 transition-colors"
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setExpandedSequenceId(isExpanded ? null : seq.id);
                      }
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="mt-1 text-slate-400">
                        {isExpanded ? <ChevronDown size={22} /> : <ChevronRight size={22} />}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold text-slate-50 font-display">
                            {seq.name}
                          </h3>
                          <Badge
                            variant="outline"
                            className={
                              seq.status === "active"
                                ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-400 text-xs font-semibold"
                                : "border-slate-700 bg-slate-800 text-slate-400 text-xs font-semibold"
                            }
                          >
                            {seq.status === "active" ? "● ATTIVA" : "○ IN PAUSA"}
                          </Badge>
                          <span className="text-xs text-amber-400/90 font-mono bg-amber-950/40 px-2 py-0.5 rounded border border-amber-900/60">
                            Trigger: {
                              {
                                contact_created: "Nuovo contatto nel CRM",
                                lead_created: "Nuovo contatto nel CRM",
                                tag_added: "Aggiunta tag",
                                manual: "Assegnazione manuale",
                              }[seq.trigger] || seq.trigger
                            }
                          </span>
                        </div>
                        <p className="text-slate-400 text-xs mt-1.5 max-w-2xl">
                          {seq.description || "Nessuna descrizione impostata."}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 self-end md:self-center">
                      <div className="text-right">
                        <p className="text-xs text-slate-400">Iscritti attivi</p>
                        <p className="text-sm font-bold text-slate-100 font-mono">
                          {seq.subscribers_count} contatti
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-xs text-slate-400">Apertura media</p>
                        <p className="text-sm font-bold text-sky-400 font-mono">
                          {seq.open_rate}%
                        </p>
                      </div>

                      <div className="flex items-center gap-3 pl-4 border-l border-slate-800">
                        <div
                          className="flex items-center gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Label htmlFor={`switch-${seq.id}`} className="sr-only">
                            Attiva o disattiva sequenza {seq.name}
                          </Label>
                          <Switch
                            id={`switch-${seq.id}`}
                            checked={seq.status === "active"}
                            onCheckedChange={(checked) => handleToggleSequence(seq.id)}
                            data-testid={`toggle-sequence-${seq.id}`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sequence Timeline Steps */}
                  {isExpanded && (
                    <div className="border-t border-slate-800 bg-slate-950/60 p-6 space-y-6">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                          <Layers size={16} className="text-amber-500" />
                          Piano di Follow-up ({seq.steps?.length || 0} step programmati)
                        </h4>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleOpenAddStep(seq)}
                          data-testid={`add-step-btn-${seq.id}`}
                          className="bg-transparent border border-white text-white hover:bg-white/10 text-xs h-9 font-semibold gap-1.5"
                        >
                          <Plus size={14} /> Aggiungi Step
                        </Button>
                      </div>

                      {/* Steps list */}
                      {(seq.steps || []).length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/50 p-6 text-center text-xs text-slate-400">
                          Nessuno step configurato in questa sequenza. Clicca su "Aggiungi Step" per scrivere la prima email.
                        </div>
                      ) : (
                      <div className="space-y-4 relative before:absolute before:top-4 before:bottom-4 before:left-6 before:w-0.5 before:bg-slate-800">
                        {(seq.steps || []).map((step, idx) => (
                          <div
                            key={step.id}
                            data-testid={`step-row-${step.id}`}
                            className="relative flex items-start gap-4 p-4 rounded-xl border border-slate-800/80 bg-slate-900/90 hover:border-slate-700 transition-colors"
                          >
                            {/* Step number badge / circle */}
                            <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-950 border-2 border-amber-500 text-amber-400 font-bold font-mono text-sm shadow">
                              {step.step_number}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <Badge className="bg-slate-800 border-slate-700 text-slate-300 text-[11px] font-mono">
                                    {step.delay_days === 0
                                      ? "⚡ Immediata (Giorno 0)"
                                      : `⏳ +${step.delay_days} ${step.delay_days === 1 ? "giorno" : "giorni"}`}
                                  </Badge>
                                  <h5 className="text-sm font-bold text-slate-100 truncate">
                                    {step.subject}
                                  </h5>
                                </div>

                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleOpenPreview(step.subject, step.body)}
                                    title="Anteprima email"
                                    aria-label={`Anteprima email per lo step ${step.step_number}`}
                                    className="text-slate-400 hover:text-white h-8 px-2"
                                  >
                                    <Eye size={15} />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleOpenEditStep(seq, step)}
                                    title="Modifica contenuto"
                                    aria-label={`Modifica contenuto dello step ${step.step_number}`}
                                    className="text-slate-400 hover:text-amber-400 h-8 px-2"
                                  >
                                    <Edit3 size={15} />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteStep(seq.id, step.id)}
                                    title="Elimina step"
                                    aria-label={`Elimina lo step ${step.step_number}`}
                                    className="text-slate-400 hover:text-rose-400 h-8 px-2"
                                  >
                                    <Trash2 size={15} />
                                  </Button>
                                </div>
                              </div>

                              <p className="text-xs text-slate-400 mt-1 line-clamp-1 italic">
                                "{step.preview_text || step.body.slice(0, 90)}..."
                              </p>

                              <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-6 text-xs text-slate-400">
                                <div>
                                  Inviate: <span className="text-slate-200 font-mono font-semibold">{step.sent_count}</span>
                                </div>
                                <div>
                                  Aperture: <span className="text-sky-400 font-mono font-semibold">{step.open_rate}%</span>
                                </div>
                                <div>
                                  Click: <span className="text-emerald-400 font-mono font-semibold">{step.click_rate}%</span>
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  Variabili usate:{" "}
                                  <span className="font-mono text-slate-400">
                                    {Array.from(
                                      new Set(
                                        (`${step.subject || ""} ${step.body || ""}`.match(/\{[a-z_]+\}/gi) || [])
                                      )
                                    ).join(", ") || "Nessuna"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CAMPAGNE & NEWSLETTER */}
      {activeTab === "campaigns" && (
        <div
          id="panel-campaigns"
          role="tabpanel"
          aria-labelledby="tab-campaigns"
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-100 font-display">
                Campagne Email & Broadcast Una-Tantum
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Invia annunci speciali, novità o comunicazioni promozionali all'intera audience o a segmenti mirati.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => setIsNewCampaignOpen(true)}
              data-testid="new-campaign-btn"
              className="bg-transparent border border-white text-white hover:bg-white/10 font-bold text-xs h-9 gap-1.5"
            >
              <Plus size={14} /> Nuova Campagna
            </Button>
          </div>

          {campaigns.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-800 bg-slate-900/40 p-10 text-center space-y-3">
              <Send size={32} className="mx-auto text-slate-600" aria-hidden="true" />
              <h3 className="text-base font-bold text-slate-200">
                Nessuna campagna creata
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Crea una campagna o newsletter per inviare una comunicazione diretta ai tuoi contatti.
              </p>
              <div className="pt-2">
                <Button
                  type="button"
                  onClick={() => setIsNewCampaignOpen(true)}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5"
                >
                  <Plus size={14} /> Crea Prima Campagna
                </Button>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {campaigns.map((camp) => (
              <div
                key={camp.id}
                data-testid={`campaign-card-${camp.id}`}
                className="rounded-2xl border-2 border-slate-800 bg-slate-900/70 p-6 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      className={
                        camp.status === "sent"
                          ? "bg-emerald-950/50 text-emerald-400 border-emerald-900 font-semibold"
                          : camp.status === "scheduled"
                          ? "bg-sky-950/50 text-sky-400 border-sky-900 font-semibold"
                          : "bg-slate-800 text-slate-400 border-slate-700 font-semibold"
                      }
                    >
                      {camp.status === "sent" ? "INVIATA" : camp.status === "scheduled" ? "PROGRAMMATA" : "BOZZA"}
                    </Badge>
                    <span className="text-xs text-slate-400 font-mono">
                      Segmento: {camp.target_audience}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-100 font-display mt-3">
                    {camp.title}
                  </h3>
                  <p className="text-sm font-semibold text-amber-400/90 mt-1">
                    Oggetto: {camp.subject}
                  </p>
                  <p className="text-xs text-slate-400 mt-2 line-clamp-2">
                    {camp.body}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                  <div className="text-xs text-slate-400 space-x-3 font-mono">
                    <span>Destinatari: <strong className="text-slate-200">{camp.recipient_count}</strong></span>
                    {camp.status === "sent" && (
                      <>
                        <span>Aperte: <strong className="text-sky-400">{camp.opened_count}</strong></span>
                        <span>Click: <strong className="text-emerald-400">{camp.clicked_count}</strong></span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenPreview(camp.subject, camp.body)}
                      className="text-slate-300 hover:text-white text-xs h-8"
                    >
                      <Eye size={14} className="mr-1" /> Anteprima
                    </Button>
                    {camp.status !== "sent" && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSendCampaign(camp.id)}
                        data-testid={`send-campaign-btn-${camp.id}`}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs h-8"
                      >
                        <Send size={13} className="mr-1" /> Invia Ora
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      {/* TAB 3: AUDIENCE & ISCRITTI */}
      {activeTab === "subscribers" && (
        <div
          id="panel-subscribers"
          role="tabpanel"
          aria-labelledby="tab-subscribers"
          className="space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-100 font-display">
                Audience & Contatti Sincronizzati
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Contatti sincronizzati dalla rubrica o importati da file CSV ed Excel.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <Input
                  type="search"
                  placeholder="Cerca nome o email..."
                  value={subscriberQuery}
                  onChange={(e) => setSubscriberQuery(e.target.value)}
                  className="pl-9 bg-slate-950 border border-white text-slate-100 text-xs h-9 w-52 placeholder:text-white"
                />
              </div>
              <Button
                type="button"
                onClick={() => setIsImportSubscribersOpen(true)}
                data-testid="import-subscribers-btn"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs h-9 gap-1.5"
              >
                <Upload size={14} aria-hidden="true" /> Importa CSV / Excel
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => exportContactsXlsx(subscribers, "contatti-email-marketing.xlsx")}
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 text-xs h-9 gap-1.5"
              >
                <Download size={14} aria-hidden="true" /> Esporta Excel
              </Button>
              <Button
                type="button"
                onClick={() => setIsNewSubscriberOpen(true)}
                className="bg-transparent border border-white text-white hover:bg-white/10 font-bold text-xs h-9 gap-1.5"
              >
                <Plus size={14} /> Aggiungi Contatto
              </Button>
            </div>
          </div>

          {/* Subscribers Table */}
          <div className="rounded-2xl border-2 border-slate-800 bg-slate-900/70 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse" aria-label="Lista contatti iscritti">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase font-semibold text-slate-400">
                    <th className="p-4 pl-6">Contatto</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Sequenza Attiva</th>
                    <th className="p-4">Step Attuale</th>
                    <th className="p-4">Tag</th>
                    <th className="p-4 text-right pr-6">Stato</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {(() => {
                    const filteredSubs = subscribers.filter(
                      (s) =>
                        s.name.toLowerCase().includes(subscriberQuery.toLowerCase()) ||
                        s.email.toLowerCase().includes(subscriberQuery.toLowerCase()) ||
                        (s.company && s.company.toLowerCase().includes(subscriberQuery.toLowerCase()))
                    );
                    if (filteredSubs.length === 0) {
                      return (
                        <tr>
                          <td colSpan={6} className="p-10 text-center text-slate-400 text-xs">
                            {subscribers.length === 0
                              ? "Nessun contatto iscritto. Importa un file CSV/Excel, sincronizza dal CRM oppure aggiungi manualmente un contatto."
                              : "Nessun contatto corrisponde alla ricerca."}
                          </td>
                        </tr>
                      );
                    }
                    return filteredSubs.map((sub) => (
                      <tr key={sub.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="p-4 pl-6 font-semibold text-slate-100">
                          {sub.name}
                          {sub.company && (
                            <span className="block text-xs font-normal text-slate-400">
                              {sub.company}
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-slate-300 font-mono text-xs">{sub.email}</td>
                        <td className="p-4 text-slate-300 text-xs font-medium">
                          {sub.active_sequence_name || "—"}
                        </td>
                        <td className="p-4">
                          {sub.active_sequence_name ? (
                            <Badge className="bg-amber-950/40 border-amber-800/60 text-amber-300 font-mono text-xs">
                              Step {sub.current_step || 1}
                            </Badge>
                          ) : (
                            <span className="text-xs text-slate-500">—</span>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1">
                            {(sub.tags || []).map((t, idx) => (
                              <span
                                key={idx}
                                className="text-[10px] bg-slate-800 text-slate-300 border border-slate-700 px-2 py-0.5 rounded"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-4 text-right pr-6">
                          <div className="inline-flex items-center gap-3">
                            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                              Iscritto
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteSubscriber(sub.id)}
                              aria-label={`Elimina contatto ${sub.email}`}
                              className="text-slate-400 hover:text-rose-400 h-7 px-1.5"
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>

          <ImportContactsDialog
            open={isImportSubscribersOpen}
            onOpenChange={setIsImportSubscribersOpen}
            onImportSubmit={handleImportSubscribers}
            existingEmails={subscribers.map((s) => s.email)}
            mode="subscribers"
          />
        </div>
      )}

      {/* TAB 4: REGISTRO INVII & LOGS */}
      {activeTab === "logs" && (
        <div
          id="panel-logs"
          role="tabpanel"
          aria-labelledby="tab-logs"
          className="space-y-6"
        >
          <div>
            <h2 className="text-xl font-bold text-slate-100 font-display">
              Registro Storico Spedizioni & Attività
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Tracciamento in tempo reale di tutte le email di follow-up e campagne broadcast consegnate.
            </p>
          </div>

          <div className="rounded-2xl border-2 border-slate-800 bg-slate-900/70 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse" aria-label="Registro audit invii email">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase font-semibold text-slate-400">
                    <th className="p-4 pl-6">Data & Ora</th>
                    <th className="p-4">Destinatario</th>
                    <th className="p-4">Tipo</th>
                    <th className="p-4">Oggetto</th>
                    <th className="p-4 text-right pr-6">Esito</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-10 text-center text-slate-400 text-xs">
                        Nessun invio registrato finora. Le email inviate dalle campagne o dai test appariranno qui.
                      </td>
                    </tr>
                  ) : logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/30">
                      <td className="p-4 pl-6 text-xs text-slate-400 font-mono">
                        {new Date(log.sent_at).toLocaleString("it-IT")}
                      </td>
                      <td className="p-4 font-semibold text-slate-200">
                        {log.recipient_email}
                      </td>
                      <td className="p-4">
                        <Badge variant="outline" className="text-xs border-slate-700 bg-slate-800 text-slate-300">
                          {log.type === "sequence_followup"
                            ? "Autoresponder"
                            : log.type === "broadcast_campaign"
                            ? "Newsletter"
                            : "Test Email"}
                        </Badge>
                      </td>
                      <td className="p-4 text-slate-300 text-xs max-w-xs truncate">
                        {log.subject}
                      </td>
                      <td className="p-4 text-right pr-6">
                        <Badge className="bg-emerald-950/50 text-emerald-400 border-emerald-900 text-xs font-semibold">
                          ✓ {log.status.toUpperCase()}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* DIALOG: Nuova Sequenza */}
      <Dialog open={isNewSequenceOpen} onOpenChange={setIsNewSequenceOpen}>
        <DialogContent className="bg-slate-900 border-2 border-slate-800 text-slate-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-display text-white">
              Crea Nuova Sequenza Follow-up
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Configura il trigger di partenza che farà scattare la sequenza di email automatica.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSequence} className="space-y-4 mt-2">
            <div>
              <Label htmlFor="seqName" className="text-slate-300 text-xs">Nome della Sequenza</Label>
              <Input
                id="seqName"
                required
                value={newSeqName}
                onChange={(e) => setNewSeqName(e.target.value)}
                placeholder="Nome della sequenza"
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <div>
              <Label htmlFor="seqDesc" className="text-slate-300 text-xs">Descrizione / Obiettivo</Label>
              <Input
                id="seqDesc"
                value={newSeqDesc}
                onChange={(e) => setNewSeqDesc(e.target.value)}
                placeholder="Obiettivo della sequenza"
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <div>
              <Label htmlFor="seqTrigger" className="text-slate-300 text-xs">Trigger di Avvio</Label>
              <select
                id="seqTrigger"
                value={newSeqTrigger}
                onChange={(e) => setNewSeqTrigger(e.target.value)}
                className="w-full mt-1 bg-slate-950 border border-white text-slate-100 rounded-md p-2 text-sm focus:outline-none"
              >
                <option value="contact_created">Nuovo contatto aggiunto nel CRM</option>
                <option value="tag_added">Aggiunta tag specifico al contatto</option>
                <option value="manual">Assegnazione manuale</option>
              </select>
            </div>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsNewSequenceOpen(false)}
                className="border-slate-700 text-slate-300"
              >
                Annulla
              </Button>
              <Button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
              >
                Salva Sequenza
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: Modifica o Aggiungi Step Email */}
      <Dialog open={isEditStepOpen} onOpenChange={setIsEditStepOpen}>
        <DialogContent className="bg-slate-900 border-2 border-slate-800 text-slate-100 max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-display text-white">
              {currentStep ? `Modifica Step ${currentStep.step_number}` : "Aggiungi Nuovo Step Follow-up"}
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Personalizza l'email con tag dinamici: {"{nome}, {cognome}, {azienda}, {email}"}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveStep} className="space-y-4 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <Label htmlFor="stepSubject" className="text-slate-300 text-xs">Oggetto dell'Email</Label>
                <Input
                  id="stepSubject"
                  required
                  value={stepSubject}
                  onChange={(e) => setStepSubject(e.target.value)}
                  placeholder="Oggetto dell'email"
                  className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400"
                />
              </div>
              <div>
                <Label htmlFor="stepDelay" className="text-slate-300 text-xs">Ritardo Invio (Giorni)</Label>
                <Input
                  id="stepDelay"
                  type="number"
                  min={0}
                  max={90}
                  required
                  value={stepDelay}
                  onChange={(e) => setStepDelay(e.target.value)}
                  placeholder="0 = immediata"
                  className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-white"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="stepPreview" className="text-slate-300 text-xs">Preheader (Testo di anteprima nell'inbox)</Label>
              <Input
                id="stepPreview"
                value={stepPreview}
                onChange={(e) => setStepPreview(e.target.value)}
                placeholder="Breve frase visibile prima dell'apertura"
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-white"
              />
            </div>

            {/* Dynamic tags bar */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label htmlFor="stepBody" className="text-slate-300 text-xs">Corpo del Messaggio</Label>
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <span>Inserisci variabile:</span>
                  <button
                    type="button"
                    onClick={() => insertTag("{nome}")}
                    className="bg-slate-800 hover:bg-slate-700 text-amber-400 px-2 py-0.5 rounded text-[11px] font-mono border border-slate-700"
                  >
                    + {"{nome}"}
                  </button>
                  <button
                    type="button"
                    onClick={() => insertTag("{azienda}")}
                    className="bg-slate-800 hover:bg-slate-700 text-amber-400 px-2 py-0.5 rounded text-[11px] font-mono border border-slate-700"
                  >
                    + {"{azienda}"}
                  </button>
                  <button
                    type="button"
                    onClick={() => insertTag("{email}")}
                    className="bg-slate-800 hover:bg-slate-700 text-amber-400 px-2 py-0.5 rounded text-[11px] font-mono border border-slate-700"
                  >
                    + {"{email}"}
                  </button>
                </div>
              </div>

              <Textarea
                id="stepBody"
                rows={8}
                required
                value={stepBody}
                onChange={(e) => setStepBody(e.target.value)}
                placeholder="Scrivi qui il contenuto dell'email..."
                className="bg-slate-950 border border-white text-slate-100 placeholder:text-white font-sans leading-relaxed"
              />
            </div>

            <DialogFooter className="mt-6 flex items-center justify-between sm:justify-between w-full">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenPreview(stepSubject, stepBody)}
                className="border-white/30 text-white hover:bg-white/10 text-xs"
              >
                <Eye size={14} className="mr-1.5" /> Prova Anteprima
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditStepOpen(false)}
                  className="border-slate-700 text-slate-300 text-xs"
                >
                  Annulla
                </Button>
                <Button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                >
                  Salva Step
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: Nuova Campagna / Broadcast */}
      <Dialog open={isNewCampaignOpen} onOpenChange={setIsNewCampaignOpen}>
        <DialogContent className="bg-slate-900 border-2 border-slate-800 text-slate-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-display text-white">
              Crea Campagna Email Broadcast
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Invia una newsletter o annuncio immediato a una lista specifica di contatti.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateCampaign} className="space-y-4 mt-2">
            <div>
              <Label htmlFor="campTitle" className="text-slate-300 text-xs">Titolo Interno Campagna</Label>
              <Input
                id="campTitle"
                required
                value={campaignTitle}
                onChange={(e) => setCampaignTitle(e.target.value)}
                placeholder="Titolo della campagna"
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400"
              />
            </div>

            <div>
              <Label htmlFor="campSubject" className="text-slate-300 text-xs">Oggetto Email</Label>
              <Input
                id="campSubject"
                required
                value={campaignSubject}
                onChange={(e) => setCampaignSubject(e.target.value)}
                placeholder="Oggetto dell'email"
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400"
              />
            </div>

            <div>
              <Label htmlFor="campAudience" className="text-slate-300 text-xs">Destinatari Target</Label>
              <select
                id="campAudience"
                value={campaignAudience}
                onChange={(e) => setCampaignAudience(e.target.value)}
                className="w-full mt-1 bg-slate-950 border border-white text-slate-100 rounded-md p-2 text-sm focus:outline-none"
              >
                <option value="all">Tutti i contatti iscritti</option>
                <option value="customers">Solo Contatti in rubrica</option>
              </select>
            </div>

            <div>
              <Label htmlFor="campBody" className="text-slate-300 text-xs">Testo Email</Label>
              <Textarea
                id="campBody"
                rows={6}
                required
                value={campaignBody}
                onChange={(e) => setCampaignBody(e.target.value)}
                placeholder="Scrivi il contenuto dell'email..."
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400"
              />
            </div>

            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsNewCampaignOpen(false)}
                className="border-slate-700 text-slate-300"
              >
                Annulla
              </Button>
              <Button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
              >
                Crea Campagna
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: Aggiungi Contatto */}
      <Dialog open={isNewSubscriberOpen} onOpenChange={setIsNewSubscriberOpen}>
        <DialogContent className="bg-slate-900 border-2 border-slate-800 text-slate-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-display text-white">
              Aggiungi Contatto all'Audience
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Inserisci un nuovo indirizzo email nella lista dei follow-up automatici.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubscriber} className="space-y-4 mt-2">
            <div>
              <Label htmlFor="subName" className="text-slate-300 text-xs">Nome Completo</Label>
              <Input
                id="subName"
                required
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="Nome e cognome"
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <div>
              <Label htmlFor="subEmail" className="text-slate-300 text-xs">Email</Label>
              <Input
                id="subEmail"
                type="email"
                required
                value={subEmail}
                onChange={(e) => setSubEmail(e.target.value)}
                placeholder="nome@dominio.it"
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <div>
              <Label htmlFor="subCompany" className="text-slate-300 text-xs">Azienda (opzionale)</Label>
              <Input
                id="subCompany"
                value={subCompany}
                onChange={(e) => setSubCompany(e.target.value)}
                placeholder="Nome azienda"
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <div>
              <Label htmlFor="subTags" className="text-slate-300 text-xs">Tag (separati da virgola)</Label>
              <Input
                id="subTags"
                value={subTags}
                onChange={(e) => setSubTags(e.target.value)}
                placeholder="Tag separati da virgola"
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400"
              />
            </div>

            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsNewSubscriberOpen(false)}
                className="border-slate-700 text-slate-300"
              >
                Annulla
              </Button>
              <Button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
              >
                Aggiungi
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: Invia Email di Test */}
      <Dialog open={isTestEmailOpen} onOpenChange={setIsTestEmailOpen}>
        <DialogContent className="bg-slate-900 border-2 border-slate-800 text-slate-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-display text-white">
              Invia Email di Test
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Verifica la formattazione e ricezione delle email di follow-up prima di attivarle per i clienti.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSendTestEmail} className="space-y-4 mt-2">
            <div>
              <Label htmlFor="testRecip" className="text-slate-300 text-xs">Email Destinatario</Label>
              <Input
                id="testRecip"
                type="email"
                required
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                placeholder="destinatario@dominio.it"
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <div>
              <Label htmlFor="testSubj" className="text-slate-300 text-xs">Oggetto Test</Label>
              <Input
                id="testSubj"
                required
                value={testSubject}
                onChange={(e) => setTestSubject(e.target.value)}
                placeholder="Oggetto dell'email di test"
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <div>
              <Label htmlFor="testBdy" className="text-slate-300 text-xs">Messaggio</Label>
              <Textarea
                id="testBdy"
                rows={5}
                value={testBody}
                onChange={(e) => setTestBody(e.target.value)}
                placeholder="Scrivi il messaggio di test..."
                className="mt-1 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400 text-xs"
              />
            </div>

            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsTestEmailOpen(false)}
                className="border-slate-700 text-slate-300"
              >
                Annulla
              </Button>
              <Button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-1.5"
              >
                <Send size={14} /> Invia Adesso
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: Anteprima Email con Variabili Renderizzate */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="bg-slate-900 border-2 border-slate-800 text-slate-100 max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-display text-white flex items-center gap-2">
              <Eye size={18} className="text-amber-400" />
              Anteprima Email
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Visualizzazione del messaggio con le variabili dinamiche sostituite dal primo contatto disponibile.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950 p-6 space-y-4 shadow-inner">
            <div className="border-b border-slate-800 pb-3">
              <span className="text-xs text-slate-500 block uppercase font-mono">Da:</span>
              <p className="text-xs font-semibold text-slate-200">
                Rinascita CRM &lt;autore@rinascitacieca.it&gt;
              </p>
              <span className="text-xs text-slate-500 block uppercase font-mono mt-2">Oggetto:</span>
              <p className="text-sm font-bold text-amber-400">
                {previewContent.subject}
              </p>
            </div>

            <div className="text-slate-200 text-sm whitespace-pre-wrap leading-relaxed">
              {previewContent.body}
            </div>

            <div className="pt-4 border-t border-slate-800 text-center">
              <p className="text-[11px] text-slate-500">
                Hai ricevuto questa email perché sei registrato su Rinascita CRM.
                <br />
                <span className="underline cursor-pointer">Disiscriviti con un clic</span>
              </p>
            </div>
          </div>

          <DialogFooter className="mt-4">
            <Button
              type="button"
              onClick={() => setIsPreviewOpen(false)}
              className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold"
            >
              Chiudi Anteprima
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
