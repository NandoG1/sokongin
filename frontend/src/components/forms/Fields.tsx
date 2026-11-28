"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { formatBytes } from "@/lib/format";
import type { Option } from "@/lib/types";
import s from "./forms.module.css";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ------------------------------------------------------------------ Field */

type FieldProps = {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  children: ReactNode;
  /** Use a fieldset/legend for groups of controls (chips, segmented). */
  group?: boolean;
  className?: string;
};

export function Field({ label, htmlFor, hint, error, optional, children, group, className }: FieldProps) {
  const msgId = useId();
  const labelEl = (
    <span className={s.labelRow}>
      <span className={s.label}>{label}</span>
      {optional ? <span className={s.optional}>Opsional</span> : null}
    </span>
  );
  const message = error ? (
    <span className={s.error} id={msgId} role="alert">
      <Icon name="alert" size={16} />
      {error}
    </span>
  ) : hint ? (
    <span className={s.hint} id={msgId}>
      {hint}
    </span>
  ) : null;

  if (group) {
    return (
      <fieldset className={cx(s.field, className)} style={{ border: 0, padding: 0, margin: 0 }} aria-describedby={message ? msgId : undefined}>
        <legend style={{ padding: 0, marginBottom: 8 }}>{labelEl}</legend>
        {children}
        {message}
      </fieldset>
    );
  }
  return (
    <div className={cx(s.field, className)}>
      <label htmlFor={htmlFor}>{labelEl}</label>
      {children}
      {message}
    </div>
  );
}

/* ------------------------------------------------------------------ inputs */

type InputProps = InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean };

export function TextInput({ invalid, className, ...rest }: InputProps) {
  return <input className={cx(s.input, invalid && s.invalid, className)} aria-invalid={invalid || undefined} {...rest} />;
}

export function PasswordInput({ invalid, className, ...rest }: InputProps) {
  const [show, setShow] = useState(false);
  return (
    <div className={s.withAddon}>
      <input
        type={show ? "text" : "password"}
        className={cx(s.input, invalid && s.invalid, className)}
        aria-invalid={invalid || undefined}
        {...rest}
      />
      <button
        type="button"
        className={s.addonBtn}
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        aria-pressed={show}
      >
        <Icon name={show ? "eyeOff" : "eye"} size={20} />
      </button>
    </div>
  );
}

export function TextArea({
  invalid,
  className,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea className={cx(s.textarea, invalid && s.invalid, className)} aria-invalid={invalid || undefined} {...rest} />;
}

export function Select({
  options,
  placeholder = "Pilih…",
  invalid,
  className,
  value,
  ...rest
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> & {
  options: Option[];
  placeholder?: string;
  invalid?: boolean;
}) {
  return (
    <select
      className={cx(s.select, invalid && s.invalid, className)}
      aria-invalid={invalid || undefined}
      value={value ?? ""}
      required
      {...rest}
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** NIK (16) / NIB (13): digits only, live counter that turns teal when complete. */
export function DigitInput({
  length,
  value,
  onChange,
  invalid,
  ...rest
}: Omit<InputProps, "onChange" | "value"> & { length: number; value: string; onChange: (digits: string) => void }) {
  const display = value.replace(/(\d{4})(?=\d)/g, "$1 ");
  return (
    <div className={s.withAddon}>
      <input
        className={cx(s.input, s.digits, invalid && s.invalid)}
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        value={display}
        maxLength={length + Math.floor((length - 1) / 4)}
        aria-invalid={invalid || undefined}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, length))}
        {...rest}
      />
      <span className={cx(s.counter, value.length === length && s.counterFull)} aria-hidden="true">
        {value.length}/{length}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ choices */

export function Checkbox({
  checked,
  onChange,
  children,
  invalid,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
  invalid?: boolean;
  id?: string;
}) {
  return (
    <label className={cx(s.check, invalid && s.checkInvalid)}>
      <input type="checkbox" id={id} checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={invalid || undefined} />
      <span className={s.box} aria-hidden="true">
        <Icon name="check" size={15} strokeWidth={3} />
      </span>
      <span>{children}</span>
    </label>
  );
}

export type ChoiceOption = { value: string; title: string; sub?: string; icon?: IconName; tone?: "teal" | "terracotta" };

export function ChoiceCards({
  name,
  options,
  value,
  onChange,
  label,
}: {
  name: string;
  options: ChoiceOption[];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className={s.choices} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <label key={o.value} className={s.choice} data-tone={o.tone ?? "teal"}>
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
          {o.icon ? (
            <span className={s.choiceIcon} aria-hidden="true">
              <Icon name={o.icon} size={24} />
            </span>
          ) : null}
          <span className={s.choiceText}>
            <span className={s.choiceTitle}>{o.title}</span>
            {o.sub ? <span className={s.choiceSub}>{o.sub}</span> : null}
          </span>
          <span className={s.radio} aria-hidden="true" />
        </label>
      ))}
    </div>
  );
}

export function ChipGroup({
  options,
  value,
  onChange,
  invalid,
  max,
}: {
  options: Option[];
  value: string[];
  onChange: (v: string[]) => void;
  invalid?: boolean;
  max?: number;
}) {
  const toggle = (v: string) => {
    if (value.includes(v)) onChange(value.filter((x) => x !== v));
    else if (!max || value.length < max) onChange([...value, v]);
  };
  return (
    <div className={s.chips} data-invalid={invalid || undefined}>
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button key={o.value} type="button" className={s.chip} aria-pressed={on} onClick={() => toggle(o.value)}>
            {on ? <Icon name="check" size={15} strokeWidth={2.6} /> : null}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented({
  options,
  value,
  onChange,
  label,
  scale,
}: {
  options: Option[];
  value: string | null;
  onChange: (v: string) => void;
  label: string;
  /** Square 1–5 buttons instead of a pill track. */
  scale?: boolean;
}) {
  return (
    <div className={scale ? s.scale : s.segmented} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={s.segment}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ KTP upload */

const MAX_KTP = 5 * 1024 * 1024;

export function KtpDrop({
  file,
  onFile,
  existingName,
  invalid,
  onError,
  id,
}: {
  file: File | null;
  onFile: (f: File | null) => void;
  /** Name of the photo already on file (resubmission). */
  existingName?: string | null;
  invalid?: boolean;
  onError: (msg: string | null) => void;
  id?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const accept = (f: File | undefined) => {
    if (!f) return;
    if (!["image/jpeg", "image/png"].includes(f.type)) {
      onError("Format foto harus JPG atau PNG.");
      return;
    }
    if (f.size > MAX_KTP) {
      onError(`Foto terlalu besar (${formatBytes(f.size)}). Maksimal 5 MB.`);
      return;
    }
    onError(null);
    onFile(f);
  };

  const picker = (
    <input
      ref={inputRef}
      id={id}
      type="file"
      accept="image/jpeg,image/png"
      hidden
      onChange={(e: ChangeEvent<HTMLInputElement>) => {
        accept(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );

  if (file || existingName) {
    return (
      <div className={s.filled}>
        {picker}
        {preview ? (
          // plain <img>: a local blob: preview, nothing for next/image to optimise
          <img src={preview} alt="Pratinjau foto KTP" className={s.thumb} />
        ) : (
          <span className={cx(s.thumb, s.thumbPlaceholder)} aria-hidden="true">
            <Icon name="image" size={22} />
          </span>
        )}
        <span className={s.fileMeta}>
          <b>{file ? file.name : existingName}</b>
          <span>{file ? `${formatBytes(file.size)} · siap dikirim` : "Foto yang sudah dikirim sebelumnya"}</span>
        </span>
        <button
          type="button"
          className={s.chip}
          onClick={() => inputRef.current?.click()}
          aria-label={file ? "Ganti foto KTP" : "Unggah foto KTP baru"}
        >
          <Icon name="refresh" size={15} />
          Ganti
        </button>
      </div>
    );
  }

  return (
    <>
      {picker}
      <button
        type="button"
        className={cx(s.drop, drag && s.dropActive, invalid && s.dropInvalid)}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          accept(e.dataTransfer.files?.[0]);
        }}
      >
        <span className={s.dropIcon} aria-hidden="true">
          <Icon name="upload" size={24} />
        </span>
        <span className={s.dropText}>
          <b>Unggah foto KTP</b>
          <span>JPG atau PNG, maks. 5 MB. Pastikan semua tulisan terbaca.</span>
        </span>
      </button>
    </>
  );
}

/* ------------------------------------------------------------------ alerts */

export function FormAlert({ children, tone = "error" }: { children: ReactNode; tone?: "error" | "info" | "warn" }) {
  if (!children) return null;
  return (
    <div className={cx(s.alert, tone === "info" && s.alertInfo, tone === "warn" && s.alertWarn)} role={tone === "error" ? "alert" : "status"}>
      <Icon name={tone === "info" ? "info" : "alert"} size={18} />
      <span>{children}</span>
    </div>
  );
}

export function Row2({ children }: { children: ReactNode }) {
  return <div className={s.row2}>{children}</div>;
}
