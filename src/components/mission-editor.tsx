"use client";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { action } from "@/lib/browser-api";
import { missionArtwork, puzzleTypes, type Mission, type PublicStage, type Stage } from "@/lib/catalog";
import { Button } from "./ui/button";

type EditorStage = { key: number; value: Stage };
const blank: Stage = { title: "", type: "text", prompt: "", options: [], answers: [], hints: [], evidence: [] };
const lines = (value: FormDataEntryValue | null) => String(value ?? "").split("\n").map(item => item.trim()).filter(Boolean);
const part = (data: FormData, field: string) => String(data.get(field) ?? "");

export function MissionEditor({ data, id, stages }: { data?: Mission; id?: string; stages?: Stage[] }) {
  const router = useRouter();
  const [entries, setEntries] = useState<EditorStage[]>((stages ?? [blank]).map((value, key) => ({ key, value })));
  const [counter, setCounter] = useState(entries.length);
  const [preview, setPreview] = useState<PublicStage[]>();
  const [status, setStatus] = useState<{ text: string; error: boolean }>();
  const [busy, setBusy] = useState(false);

  function move(index: number, step: number) {
    setEntries(current => {
      const next = [...current];
      [next[index], next[index + step]] = [next[index + step], next[index]];
      return next;
    });
  }

  return <form className="form" onSubmit={async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const stages = entries.map(({ key }) => {
      const read = (field: string) => part(form, `${key}-${field}`);
      const rows = (field: string) => lines(form.get(`${key}-${field}`));
      return {
        title: read("title"), type: read("type"), prompt: read("prompt"), artifact: read("artifact"),
        options: rows("options"), answers: rows("answers"), hints: rows("hints"),
        evidence: rows("evidence").map(line => {
          const separator = line.indexOf("|");
          return separator < 0 ? { label: line, detail: "" }
            : { label: line.slice(0, separator).trim(), detail: line.slice(separator + 1).trim() };
        }),
      };
    });
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (submitter instanceof HTMLButtonElement && submitter.value === "preview") {
      setPreview(stages.map(stage => ({
        title: stage.title, type: stage.type as Stage["type"], prompt: stage.prompt, artifact: stage.artifact,
        options: stage.options, hints: stage.hints, evidence: stage.evidence,
      })));
      setStatus(undefined);
      return;
    }

    setBusy(true);
    setStatus(undefined);
    try {
      const result = await action<{ id: string; message: string }>("admin-mission", {
        id, slug: part(form, "slug"), title: part(form, "title"), description: part(form, "description"),
        briefing: part(form, "briefing"), characters: lines(form.get("characters")), difficulty: part(form, "difficulty"),
        credits: Number(form.get("credits")), xp: Number(form.get("xp")), badge: part(form, "badge"), minutes: Number(form.get("minutes")),
        image: part(form, "image"), status: part(form, "status"), stages,
      });
      setStatus({ text: result.message, error: false });
      if (!id) router.replace(`/admin/operations/${result.id}/edit`);
      router.refresh();
    } catch (error) {
      setStatus({ text: error instanceof Error ? error.message : "The mission could not be saved.", error: true });
    } finally {
      setBusy(false);
    }
  }}>
    <div className="content-panel form">
      <div className="fields-grid">
        <label>Title<input name="title" required maxLength={120} defaultValue={data?.title} /></label>
        <label>URL slug<input name="slug" required maxLength={80} readOnly={Boolean(id)} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={data?.slug} /></label>
      </div>
      <label>Catalog description<textarea name="description" required maxLength={380} defaultValue={data?.description} /></label>
      <label>Mission briefing<textarea name="briefing" required maxLength={3000} defaultValue={data?.briefing} /></label>
      <label>Characters, one per line<textarea name="characters" required defaultValue={data?.characters.join("\n")} /></label>
      <div className="fields-grid">
        <label>Difficulty<select name="difficulty" defaultValue={data?.difficulty}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
        <label>Artwork<select name="image" defaultValue={data?.image}>{Object.entries(missionArtwork).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label>Price in Points<input type="number" name="credits" min={1} max={100000} required defaultValue={data?.credits ?? 20} /></label>
        <label>XP award<input type="number" name="xp" min={1} max={10000} required defaultValue={data?.xp ?? 200} /></label>
        <label>Achievement badge<input name="badge" required maxLength={120} defaultValue={data?.badge} /></label>
        <label>Estimated minutes<input name="minutes" type="number" min={1} max={600} required defaultValue={data?.minutes ?? 20} /></label>
        <label>Publication status<select name="status" defaultValue={data?.status || "draft"}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
      </div>
    </div>
    {entries.map(({ key, value }, index) => <fieldset className="content-panel form" key={key}>
      <legend className="font-semibold px-2">Stage {index + 1}</legend>
      <div className="actions-row">
        <Button aria-label={`Move stage ${index + 1} earlier`} type="button" variant="ghost" disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={17} /></Button>
        <Button aria-label={`Move stage ${index + 1} later`} type="button" variant="ghost" disabled={index === entries.length - 1} onClick={() => move(index, 1)}><ArrowDown size={17} /></Button>
        <Button aria-label={`Remove stage ${index + 1}`} type="button" variant="ghost" disabled={entries.length === 1} onClick={() => setEntries(entries.filter(entry => entry.key !== key))}><Trash2 size={17} /></Button>
      </div>
      <div className="fields-grid">
        <label>Stage title<input name={`${key}-title`} required maxLength={120} defaultValue={value.title} /></label>
        <label>Puzzle type<select name={`${key}-type`} defaultValue={value.type}>{puzzleTypes.map(type => <option key={type}>{type}</option>)}</select></label>
      </div>
      <label>Prompt<textarea name={`${key}-prompt`} required maxLength={2000} defaultValue={value.prompt} /></label>
      <label>Artifact<textarea name={`${key}-artifact`} maxLength={3000} defaultValue={value.artifact} /></label>
      <div className="fields-grid">
        <label>Options, one per line<textarea name={`${key}-options`} defaultValue={value.options.join("\n")} /></label>
        <label>Accepted answers, one per line<textarea name={`${key}-answers`} required defaultValue={value.answers.join("\n")} /></label>
        <label>Hints, one per line<textarea name={`${key}-hints`} defaultValue={value.hints.join("\n")} /></label>
        <label>Evidence, one “label | detail” per line<textarea name={`${key}-evidence`} defaultValue={value.evidence.map(item => `${item.label} | ${item.detail}`).join("\n")} /></label>
      </div>
    </fieldset>)}
    {status && <p role={status.error ? "alert" : "status"} className={`notice ${status.error ? "error" : "success"}`}>{status.text}</p>}
    <div className="actions-row">
      <Button type="button" variant="outline" disabled={entries.length >= 30} onClick={() => {
        setEntries([...entries, { key: counter, value: blank }]);
        setCounter(counter + 1);
      }}><Plus size={17} /> Add stage</Button>
      <Button type="submit" value="preview" variant="outline" formNoValidate disabled={busy}><Eye size={17} /> Preview</Button>
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save mission"}</Button>
    </div>
    {preview && <section className="stack content-panel" aria-label="Player preview">
      <h3>Player preview</h3>
      {preview.map((stage, index) => <div className="game-panel" key={index}>
        <p className="eyebrow">Stage {index + 1}</p><h3>{stage.title || "Untitled stage"}</h3>
        <p>{stage.prompt}</p>{stage.artifact && <pre className="game-artifact">{stage.artifact}</pre>}
        {stage.options.map(option => <p key={option}>{option}</p>)}
        {stage.evidence.map(item => <details key={item.label}><summary>{item.label}</summary><p>{item.detail}</p></details>)}
        {stage.hints.map((hint, index) => <details key={index}><summary>Hint {index + 1}</summary><p>{hint}</p></details>)}
      </div>)}
    </section>}
  </form>;
}
