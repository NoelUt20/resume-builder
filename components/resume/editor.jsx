"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bold,
  ChevronDown,
  GripVertical,
  IndentIncrease,
  List,
  Minus,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { newBullet, newEntry, newList, newRole, uid } from "@/lib/resume";
import { cn } from "@/lib/utils";

// ───────── helpers ─────────

const replaceAt = (arr, i, item) => arr.map((x, j) => (j === i ? item : x));
const removeAt = (arr, i) => arr.filter((_, j) => j !== i);
const insertAt = (arr, i, item) => [...arr.slice(0, i), item, ...arr.slice(i)];
function moveItem(arr, i, dir) {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function focusField(id) {
  // Wait a frame so freshly added or expanded fields exist.
  requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    el.focus({ preventScroll: true });
  });
}

function IconButton({ label, onClick, disabled, className, children, active }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-3.5",
        active && "bg-primary/15 text-primary hover:bg-primary/20 hover:text-primary",
        className
      )}
    >
      {children}
    </button>
  );
}

function MoveButtons({ index, count, onMove, noun }) {
  return (
    <>
      <IconButton label={`Move ${noun} up`} disabled={index === 0} onClick={() => onMove(-1)}>
        <ArrowUp />
      </IconButton>
      <IconButton label={`Move ${noun} down`} disabled={index === count - 1} onClick={() => onMove(1)}>
        <ArrowDown />
      </IconButton>
    </>
  );
}

function Field({ label, id, className, ...props }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="text-xs font-normal text-muted-foreground">
        {label}
      </Label>
      <Input id={id} {...props} />
    </div>
  );
}

function AddButton({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
    >
      <Plus className="size-3.5" />
      {children}
    </button>
  );
}

// ───────── bullets ─────────

function BulletsEditor({ bullets, onChange, idPrefix, placeholder = "Describe it in one line" }) {
  const [leadOpen, setLeadOpen] = useState(() => new Set());

  const update = (i, fields) => onChange(replaceAt(bullets, i, { ...bullets[i], ...fields }));
  const add = (at) => {
    const bullet = newBullet();
    onChange(insertAt(bullets, at, bullet));
    focusField(`${idPrefix}-${bullet.id}`);
  };

  return (
    <div className="flex flex-col gap-1.5">
      {bullets.map((b, i) => {
        const showLead = leadOpen.has(b.id) || b.lead;
        return (
          <div key={b.id} className="group/bullet flex items-start gap-1">
            <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" aria-hidden />
            <IconButton
              label={showLead ? "Remove bold label" : "Add a bold label (e.g. “Languages:”)"}
              active={Boolean(showLead)}
              className="mt-0.5"
              onClick={() => {
                const next = new Set(leadOpen);
                if (showLead) {
                  next.delete(b.id);
                  update(i, { lead: "" });
                } else {
                  next.add(b.id);
                  focusField(`${idPrefix}-${b.id}-lead`);
                }
                setLeadOpen(next);
              }}
            >
              <Bold />
            </IconButton>
            <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row">
              {showLead && (
                <Input
                  id={`${idPrefix}-${b.id}-lead`}
                  value={b.lead}
                  placeholder="Bold label"
                  aria-label="Bold label"
                  onChange={(e) => update(i, { lead: e.target.value })}
                  className="font-semibold sm:w-36"
                />
              )}
              <Textarea
                id={`${idPrefix}-${b.id}`}
                value={b.text}
                rows={1}
                placeholder={placeholder}
                aria-label="Bullet text"
                onChange={(e) => update(i, { text: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    add(i + 1);
                  } else if (e.key === "Backspace" && !b.text && !b.lead && bullets.length > 0) {
                    e.preventDefault();
                    onChange(removeAt(bullets, i));
                    if (i > 0) focusField(`${idPrefix}-${bullets[i - 1].id}`);
                  }
                }}
                className="min-h-8 flex-1 resize-none py-1.5"
              />
            </div>
            <div className="mt-0.5 flex opacity-100 sm:opacity-0 sm:group-focus-within/bullet:opacity-100 sm:group-hover/bullet:opacity-100">
              <MoveButtons
                index={i}
                count={bullets.length}
                noun="bullet"
                onMove={(dir) => onChange(moveItem(bullets, i, dir))}
              />
              <IconButton label="Remove bullet" onClick={() => onChange(removeAt(bullets, i))}>
                <X />
              </IconButton>
            </div>
          </div>
        );
      })}
      <div>
        <AddButton onClick={() => add(bullets.length)}>Bullet</AddButton>
        {bullets.length > 0 && (
          <span className="ml-2 hidden text-[11px] text-muted-foreground sm:inline">
            Enter adds another · Shift+Enter for a line break
          </span>
        )}
      </div>
    </div>
  );
}

// ───────── blocks ─────────

function RoleEditor({ role, entryId, onChange, onRemove, index, count, onMove, showRemove }) {
  const base = `f-${entryId}-${role.id}`;
  const [detailsOpen, setDetailsOpen] = useState(Boolean(role.details));
  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-dashed border-border p-3">
      <div className="flex items-end gap-2">
        <Field
          id={`${base}-title`}
          label="Role / degree (italic)"
          className="flex-1"
          value={role.title}
          placeholder="e.g. Student associate"
          onChange={(e) => onChange({ ...role, title: e.target.value })}
        />
        {showRemove && (
          <div className="flex pb-0.5">
            <MoveButtons index={index} count={count} noun="role" onMove={onMove} />
            <IconButton label="Remove role" onClick={onRemove}>
              <Trash2 />
            </IconButton>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field
          id={`${base}-start`}
          label="Start"
          value={role.start}
          placeholder="e.g. June 2025"
          onChange={(e) => onChange({ ...role, start: e.target.value })}
        />
        <Field
          id={`${base}-end`}
          label="End"
          value={role.end}
          placeholder="e.g. now"
          onChange={(e) => onChange({ ...role, end: e.target.value })}
        />
      </div>
      {detailsOpen || role.details ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${base}-details`} className="text-xs font-normal text-muted-foreground">
            Description line
          </Label>
          <Textarea
            id={`${base}-details`}
            value={role.details}
            rows={1}
            placeholder="e.g. Thesis: …"
            onChange={(e) => onChange({ ...role, details: e.target.value })}
            className="min-h-8 resize-none py-1.5"
          />
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-muted-foreground">Bullets</span>
        <BulletsEditor
          bullets={role.bullets}
          idPrefix={`${base}-b`}
          onChange={(bullets) => onChange({ ...role, bullets })}
        />
      </div>
      {!detailsOpen && !role.details && (
        <div>
          <AddButton
            onClick={() => {
              setDetailsOpen(true);
              focusField(`${base}-details`);
            }}
          >
            Description line
          </AddButton>
        </div>
      )}
    </div>
  );
}

function EntryEditor({ entry, onChange }) {
  const updateRole = (i, role) => onChange({ ...entry, roles: replaceAt(entry.roles, i, role) });
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[3fr_2fr]">
        <Field
          id={`f-${entry.id}-org`}
          label="Organisation / school (bold)"
          value={entry.org}
          placeholder="e.g. Uppsala University"
          onChange={(e) => onChange({ ...entry, org: e.target.value })}
        />
        <Field
          id={`f-${entry.id}-location`}
          label="Location (right)"
          value={entry.location}
          placeholder="e.g. Stockholm"
          onChange={(e) => onChange({ ...entry, location: e.target.value })}
        />
      </div>
      {entry.roles.map((role, i) => (
        <RoleEditor
          key={role.id}
          role={role}
          entryId={entry.id}
          index={i}
          count={entry.roles.length}
          showRemove={entry.roles.length > 1}
          onChange={(r) => updateRole(i, r)}
          onRemove={() => onChange({ ...entry, roles: removeAt(entry.roles, i) })}
          onMove={(dir) => onChange({ ...entry, roles: moveItem(entry.roles, i, dir) })}
        />
      ))}
      <div>
        <AddButton
          onClick={() => {
            const role = newRole({ bullets: [newBullet()] });
            onChange({ ...entry, roles: [...entry.roles, role] });
            focusField(`f-${entry.id}-${role.id}-title`);
          }}
        >
          Another role at this organisation
        </AddButton>
      </div>
    </div>
  );
}

function ListEditor({ list, onChange }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end gap-2">
        <Field
          id={`f-${list.id}-heading`}
          label="Sub-heading (optional, bold)"
          className="flex-1"
          value={list.heading}
          placeholder="e.g. Awards:"
          onChange={(e) => onChange({ ...list, heading: e.target.value })}
        />
        <IconButton
          label={list.plain ? "Show bullet dots" : "Hide bullet dots"}
          active={!list.plain}
          className="mb-0.5 size-8"
          onClick={() => onChange({ ...list, plain: !list.plain })}
        >
          <List />
        </IconButton>
        {!list.plain && (
        <IconButton
          label={list.indent ? "Use normal indent" : "Indent the bullets further"}
          active={list.indent}
          className="mb-0.5 size-8"
          onClick={() => onChange({ ...list, indent: !list.indent })}
        >
          <IndentIncrease />
        </IconButton>
        )}
      </div>
      <BulletsEditor
        bullets={list.bullets}
        idPrefix={`f-${list.id}-b`}
        placeholder="Text (use B for a bold label)"
        onChange={(bullets) => onChange({ ...list, bullets })}
      />
    </div>
  );
}

function blockSummary(block) {
  if (block.type === "list") return block.heading?.trim() || "Bullet list";
  return block.org?.trim() || "New entry";
}

// ───────── sections ─────────

export function SectionEditor({ section, index, count, collapsed, onToggle, onChange, onMove, onRemove }) {
  const updateBlock = (i, block) => onChange({ ...section, blocks: replaceAt(section.blocks, i, block) });
  const addBlock = (block, focusId) => {
    onChange({ ...section, blocks: [...section.blocks, block] });
    focusField(focusId);
  };

  return (
    <section id={`edit-${section.id}`} className="rounded-xl bg-card ring-1 ring-border">
      <div className="flex items-center gap-1 p-2 pl-1.5">
        <IconButton label={collapsed ? "Expand section" : "Collapse section"} onClick={onToggle}>
          <ChevronDown className={cn("transition-transform", collapsed && "-rotate-90")} />
        </IconButton>
        <Input
          id={`f-${section.id}-title`}
          value={section.title}
          aria-label="Section heading"
          placeholder="SECTION HEADING"
          onChange={(e) => onChange({ ...section, title: e.target.value })}
          className="h-8 flex-1 border-transparent bg-transparent px-2 text-sm font-semibold tracking-wide hover:border-input focus-visible:border-ring dark:bg-transparent"
        />
        <IconButton
          label={section.rule ? "Hide the line under the heading" : "Show a line under the heading"}
          active={section.rule}
          onClick={() => onChange({ ...section, rule: !section.rule })}
        >
          <Minus />
        </IconButton>
        <MoveButtons index={index} count={count} noun="section" onMove={onMove} />
        <IconButton label="Delete section" onClick={onRemove} className="hover:text-destructive">
          <Trash2 />
        </IconButton>
      </div>

      {!collapsed && (
        <div className="flex flex-col gap-3 border-t border-border p-3">
          {section.blocks.map((block, i) => (
            <div key={block.id} className="rounded-lg bg-muted/50 p-3 ring-1 ring-border">
              <div className="mb-3 flex items-center gap-1">
                {block.type === "list" ? (
                  <List className="size-3.5 text-muted-foreground" />
                ) : (
                  <GripVertical className="size-3.5 text-muted-foreground" />
                )}
                <span className="ml-1 min-w-0 flex-1 truncate text-xs font-medium text-muted-foreground">
                  {blockSummary(block)}
                </span>
                <MoveButtons
                  index={i}
                  count={section.blocks.length}
                  noun={block.type === "list" ? "list" : "entry"}
                  onMove={(dir) => onChange({ ...section, blocks: moveItem(section.blocks, i, dir) })}
                />
                <IconButton
                  label={block.type === "list" ? "Remove list" : "Remove entry"}
                  className="hover:text-destructive"
                  onClick={() => onChange({ ...section, blocks: removeAt(section.blocks, i) })}
                >
                  <Trash2 />
                </IconButton>
              </div>
              {block.type === "list" ? (
                <ListEditor list={block} onChange={(b) => updateBlock(i, b)} />
              ) : (
                <EntryEditor entry={block} onChange={(b) => updateBlock(i, b)} />
              )}
            </div>
          ))}
          <div className="flex flex-wrap gap-1">
            <AddButton
              onClick={() => {
                const entry = newEntry();
                addBlock(entry, `f-${entry.id}-org`);
              }}
            >
              Entry (organisation + role)
            </AddButton>
            <AddButton
              onClick={() => {
                const list = newList();
                addBlock(list, `f-${list.id}-b-${list.bullets[0].id}`);
              }}
            >
              Bullet list
            </AddButton>
          </div>
        </div>
      )}
    </section>
  );
}

// ───────── header ─────────

export function HeaderEditor({ resume, onChange }) {
  const contacts = resume.contacts;
  return (
    <section className="flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-border">
      <h2 className="text-xs font-semibold tracking-wide text-muted-foreground">HEADER</h2>
      <Field
        id="f-name"
        label="Full name"
        value={resume.name}
        placeholder="e.g. Alex Lindqvist"
        onChange={(e) => onChange({ ...resume, name: e.target.value })}
      />
      <Field
        id="f-location"
        label="Location"
        value={resume.location}
        placeholder="e.g. Stockholm, Sweden"
        onChange={(e) => onChange({ ...resume, location: e.target.value })}
      />
      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-muted-foreground">Contact line (joined with “ | ”)</span>
        {contacts.map((c, i) => (
          <div key={c.id} className="flex items-center gap-1">
            <Input
              id={i === 0 ? "f-contacts" : `f-contact-${c.id}`}
              value={c.value}
              aria-label={`Contact ${i + 1}`}
              placeholder={["Email", "Phone", "LinkedIn URL", "Website"][i] ?? "Contact"}
              onChange={(e) =>
                onChange({ ...resume, contacts: replaceAt(contacts, i, { ...c, value: e.target.value }) })
              }
            />
            <MoveButtons
              index={i}
              count={contacts.length}
              noun="contact"
              onMove={(dir) => onChange({ ...resume, contacts: moveItem(contacts, i, dir) })}
            />
            <IconButton label="Remove contact" onClick={() => onChange({ ...resume, contacts: removeAt(contacts, i) })}>
              <X />
            </IconButton>
          </div>
        ))}
        <div>
          <AddButton
            onClick={() => {
              const c = { id: uid(), value: "" };
              onChange({ ...resume, contacts: [...contacts, c] });
              focusField(contacts.length === 0 ? "f-contacts" : `f-contact-${c.id}`);
            }}
          >
            Contact detail
          </AddButton>
        </div>
      </div>
    </section>
  );
}
