"use client";

import { useRef, useState } from "react";
import {
  Download,
  Eye,
  FileJson,
  FileText,
  PencilLine,
  Plus,
  Sparkles,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from "lucide-react";

import { ConfirmDeleteDialog } from "@/components/resume/confirm-delete-dialog";
import { focusField, HeaderEditor, SectionEditor } from "@/components/resume/editor";
import { ResumeSheet, ScaledSheet } from "@/components/resume/preview";
import { ThemeToggle } from "@/components/resume/theme-toggle";
import { Button } from "@/components/ui/button";
import { LANGUAGES, translateResume } from "@/lib/i18n";
import { blankResume, exampleResume, resumeLabel, sectionPresets } from "@/lib/resume";
import { useResumesStorage } from "@/lib/use-resumes-storage";
import { cn } from "@/lib/utils";

function downloadJson(resume) {
  const blob = new Blob([JSON.stringify({ format: "resume-builder", version: 1, resume }, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${resumeLabel(resume).replace(/[^\p{L}\p{N}]+/gu, "-")}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// The PDF library is large, so it loads only when someone downloads.
async function exportPdf(resume) {
  const { downloadResumePdf } = await import("@/components/resume/pdf-document");
  await downloadResumePdf(resume);
}

function looksLikeResume(r) {
  return r && typeof r === "object" && Array.isArray(r.sections) && Array.isArray(r.contacts);
}

export default function ResumeBuilderPage() {
  const { resumes, active, hydrated, saveError, setActiveId, updateActive, addResume, removeResume } =
    useResumesStorage(() => blankResume());

  const [collapsed, setCollapsed] = useState(() => new Set());
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [mobileView, setMobileView] = useState("edit");
  const [confirm, setConfirm] = useState(null); // { title, description, label, action }
  const [importError, setImportError] = useState(null);
  const fileInput = useRef(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState(null);

  if (!hydrated || !active) return <div className="min-h-screen bg-page" />;

  const resume = active.data;
  const lang = resume.lang === "sv" ? "sv" : "en";
  const setSections = (fn) => updateActive((d) => ({ ...d, sections: fn(d.sections) }));

  // Clicking a line on the sheet jumps to the field that fills it.
  const revealField = (fieldId) => {
    const section = resume.sections.find((s) => fieldId.includes(s.id) || s.blocks.some((b) => fieldId.includes(b.id)));
    if (section && collapsed.has(section.id)) {
      const next = new Set(collapsed);
      next.delete(section.id);
      setCollapsed(next);
    }
    setMobileView("edit");
    focusField(fieldId);
  };

  const importFile = async (file) => {
    setImportError(null);
    try {
      const parsed = JSON.parse(await file.text());
      const data = parsed?.resume ?? parsed;
      if (!looksLikeResume(data)) throw new Error("not a resume");
      addResume(data);
    } catch {
      setImportError("That file isn't a resume exported from this page.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-page print:block print:min-h-0 print:bg-white">
      {/* ── top bar ── */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur print:hidden">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-2 px-3 sm:px-5">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <FileText className="size-4" />
            </span>
            <span className="hidden text-[15px] font-semibold sm:inline">Resume Builder</span>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="hidden md:inline-flex"
              onClick={() =>
                setConfirm({
                  title: "Replace this resume with the example?",
                  description: "Everything in the current tab is replaced by a filled-in example. This can't be undone — export a JSON copy first if you want to keep it.",
                  label: "Load example",
                  action: () => updateActive(exampleResume(lang)),
                })
              }
            >
              <Sparkles /> Example
            </Button>
            <Button variant="ghost" size="sm" className="hidden md:inline-flex" onClick={() => fileInput.current?.click()}>
              <Upload /> Import
            </Button>
            <Button variant="ghost" size="sm" className="hidden md:inline-flex" onClick={() => downloadJson(resume)}>
              <FileJson /> Export JSON
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="hidden text-muted-foreground hover:text-destructive md:inline-flex"
              onClick={() =>
                setConfirm({
                  title: "Clear this resume?",
                  description: "Every field in this tab is reset to a blank template. This can't be undone.",
                  label: "Clear all",
                  action: () => {
                    updateActive(blankResume(lang));
                    setCollapsed(new Set());
                  },
                })
              }
            >
              <Trash2 /> Clear
            </Button>
            <div
              role="radiogroup"
              aria-label="Resume language"
              title="Language of the resume headings"
              className="mr-1 inline-flex rounded-lg bg-muted p-0.5 ring-1 ring-border"
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  role="radio"
                  aria-checked={lang === l.code}
                  aria-label={l.name}
                  onClick={() => lang !== l.code && updateActive((d) => translateResume(d, l.code))}
                  className={cn(
                    "rounded-md px-2 py-1 text-xs font-semibold transition-colors",
                    lang === l.code ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <ThemeToggle />
            <Button
              size="lg"
              className="ml-1 px-3"
              disabled={pdfBusy}
              onClick={async () => {
                setPdfBusy(true);
                setPdfError(null);
                try {
                  await exportPdf(resume);
                } catch (error) {
                  console.error("Creating the PDF failed", error);
                  setPdfError("Couldn’t create the PDF. Try again, or reload the page.");
                } finally {
                  setPdfBusy(false);
                }
              }}
            >
              <Download /> {pdfBusy ? "Creating…" : "Download PDF"}
            </Button>
          </div>
        </div>

        {/* resume tabs */}
        <div className="mx-auto flex max-w-[1600px] items-end gap-1 overflow-x-auto px-3 sm:px-5" role="tablist">
          {resumes.map((r) => {
            const isActive = r.id === active.id;
            const label = resumeLabel(r.data);
            return (
              <div
                key={r.id}
                role="tab"
                aria-selected={isActive}
                tabIndex={0}
                onClick={() => setActiveId(r.id)}
                onKeyDown={(e) => e.key === "Enter" && setActiveId(r.id)}
                className={cn(
                  "group flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-3 pt-1 pb-2 text-[13px] transition-colors",
                  isActive
                    ? "border-primary font-medium text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="max-w-[160px] truncate">{label}</span>
                {resumes.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Close ${label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirm({
                        title: "Delete this resume?",
                        description: `“${label}” and everything in it is deleted. This can't be undone.`,
                        label: "Delete",
                        action: () => removeResume(r.id),
                      });
                    }}
                    className="rounded p-0.5 opacity-60 hover:bg-foreground/10 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => addResume(blankResume(lang))}
            aria-label="New resume"
            title="New resume"
            className="mb-1 flex shrink-0 items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Plus className="size-4" />
          </button>
        </div>
      </header>

      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) importFile(file);
          e.target.value = "";
        }}
      />

      {/* mobile edit / preview switch */}
      <div className="sticky top-[97px] z-10 flex justify-center bg-page/90 py-2 backdrop-blur lg:hidden print:hidden">
        <div className="inline-flex rounded-lg bg-muted p-0.5 ring-1 ring-border">
          {[
            ["edit", "Edit", PencilLine],
            ["preview", "Preview", Eye],
          ].map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMobileView(key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-[13px] font-medium",
                mobileView === key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              <Icon className="size-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      <main className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-6 px-3 py-4 sm:px-5 lg:grid-cols-[minmax(400px,560px)_minmax(0,1fr)] print:block print:p-0">
        {/* ── editor ── */}
        <div className={cn("flex flex-col gap-3 print:hidden", mobileView === "preview" && "hidden lg:flex")}>
          {(saveError || importError || pdfError) && (
            <div className="flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-[13px] text-destructive">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <p className="flex-1">{saveError || importError || pdfError}</p>
              {(importError || pdfError) && (
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => {
                    setImportError(null);
                    setPdfError(null);
                  }}
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          )}

          <HeaderEditor resume={resume} onChange={(d) => updateActive(d)} />

          {resume.sections.map((section, i) => (
            <SectionEditor
              key={section.id}
              section={section}
              index={i}
              count={resume.sections.length}
              collapsed={collapsed.has(section.id)}
              onToggle={() => {
                const next = new Set(collapsed);
                if (next.has(section.id)) next.delete(section.id);
                else next.add(section.id);
                setCollapsed(next);
              }}
              onChange={(s) => setSections((all) => all.map((x) => (x.id === s.id ? s : x)))}
              onMove={(dir) =>
                setSections((all) => {
                  const j = i + dir;
                  if (j < 0 || j >= all.length) return all;
                  const next = [...all];
                  [next[i], next[j]] = [next[j], next[i]];
                  return next;
                })
              }
              onRemove={() =>
                setConfirm({
                  title: `Delete “${section.title.trim() || "this section"}”?`,
                  description: "The section and everything in it is removed from this resume.",
                  label: "Delete section",
                  action: () => setSections((all) => all.filter((x) => x.id !== section.id)),
                })
              }
            />
          ))}

          <div className="rounded-xl border border-dashed border-border p-3">
            {presetsOpen ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Add a section</span>
                  <button
                    type="button"
                    aria-label="Cancel"
                    className="rounded p-1 text-muted-foreground hover:bg-muted"
                    onClick={() => setPresetsOpen(false)}
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {sectionPresets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        const section = preset.make(lang);
                        setSections((all) => [...all, section]);
                        setPresetsOpen(false);
                        focusField(`f-${section.id}-title`);
                      }}
                      className="rounded-lg bg-muted px-2 py-2 text-left text-xs font-medium ring-1 ring-border transition-colors hover:bg-accent hover:ring-primary/40"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPresetsOpen(true)}
                className="flex w-full items-center justify-center gap-1.5 py-1 text-[13px] font-medium text-primary"
              >
                <Plus className="size-4" /> Add section
              </button>
            )}
          </div>

          {/* actions hidden from the top bar on small screens */}
          <div className="flex flex-wrap gap-2 md:hidden">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setConfirm({
                  title: "Replace this resume with the example?",
                  description: "Everything in the current tab is replaced by a filled-in example.",
                  label: "Load example",
                  action: () => updateActive(exampleResume(lang)),
                })
              }
            >
              <Sparkles /> Example
            </Button>
            <Button variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
              <Upload /> Import
            </Button>
            <Button variant="outline" size="sm" onClick={() => downloadJson(resume)}>
              <FileJson /> Export JSON
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() =>
                setConfirm({
                  title: "Clear this resume?",
                  description: "Every field in this tab is reset to a blank template.",
                  label: "Clear all",
                  action: () => updateActive(blankResume(lang)),
                })
              }
            >
              <Trash2 /> Clear
            </Button>
          </div>

          <p className="px-1 pb-6 text-[11px] leading-relaxed text-muted-foreground">
            Everything is saved in this browser only. “Download PDF” saves an A4 PDF exactly like the preview.
          </p>
        </div>

        {/* ── preview ── */}
        <div
          className={cn(
            "min-w-0 print:block",
            mobileView === "edit" && "hidden lg:block"
          )}
        >
          <div className="lg:sticky lg:top-[112px] lg:max-h-[calc(100vh-128px)] lg:overflow-y-auto lg:rounded-xl lg:pb-4 print:static print:max-h-none print:overflow-visible">
            <ScaledSheet>
              <ResumeSheet resume={resume} onFocusField={revealField} />
            </ScaledSheet>
            <p className="mt-3 text-center text-[11px] text-muted-foreground print:hidden">
              Click any line on the page to edit it.
            </p>
          </div>
        </div>
      </main>

      <ConfirmDeleteDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm?.title}
        description={confirm?.description}
        confirmLabel={confirm?.label}
        onConfirm={() => confirm?.action()}
      />
    </div>
  );
}
