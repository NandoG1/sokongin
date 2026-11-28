"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import f from "@/components/auth/authForm.module.css";
import { ChipGroup, Field, FormAlert, Row2, Select, TextArea, TextInput } from "@/components/forms/Fields";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";
import type { Meta, UmkmProfile } from "@/lib/types";

type Key =
  | "business_name"
  | "sector"
  | "province_code"
  | "city"
  | "description"
  | "team_size"
  | "orders_per_day"
  | "sales_channels"
  | "devices";

// Common UMKM cities as suggestions only; any city can be typed.
const CITY_SUGGESTIONS = [
  "Bandung", "Bekasi", "Bogor", "Cimahi", "Cirebon", "Depok", "Garut", "Jakarta Barat", "Jakarta Pusat",
  "Jakarta Selatan", "Jakarta Timur", "Jakarta Utara", "Malang", "Medan", "Makassar", "Palembang", "Semarang",
  "Solo", "Surabaya", "Tangerang", "Yogyakarta", "Denpasar",
];

/** Prototype "u-onboard". Allowed while verification is still pending. */
export function ProfileForm({ initial, meta }: { initial: UmkmProfile; meta: Meta }) {
  const router = useRouter();
  const [v, setV] = useState({
    business_name: initial.business_name ?? "",
    sector: initial.sector ?? "",
    province_code: initial.province_code ?? "",
    city: initial.city ?? "",
    description: initial.description ?? "",
    team_size: initial.team_size ?? "",
    orders_per_day: initial.orders_per_day ?? "",
    sales_channels: initial.sales_channels,
    devices: initial.devices,
  });
  const [errors, setErrors] = useState<Partial<Record<Key | "form", string>>>({});
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (v.business_name.trim().length < 2) next.business_name = "Nama usaha wajib diisi.";
    if (!v.sector) next.sector = "Pilih jenis usaha.";
    if (!v.province_code) next.province_code = "Pilih provinsi.";
    if (v.city.trim().length < 2) next.city = "Kota wajib diisi.";
    if (v.description.trim().length < 10) next.description = "Ceritakan usaha Anda minimal satu kalimat.";
    if (!v.team_size) next.team_size = "Pilih jumlah orang yang bekerja.";
    if (!v.orders_per_day) next.orders_per_day = "Pilih perkiraan pesanan per hari.";
    if (!v.sales_channels.length) next.sales_channels = "Pilih minimal satu tempat Anda berjualan.";
    if (!v.devices.length) next.devices = "Pilih minimal satu perangkat.";
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(`pf-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      await api("/api/umkm/profile", { method: "PUT", body: v });
      router.push("/umkm?disimpan=profil");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.field) setErrors({ [err.field]: err.message });
      else setErrors({ form: err instanceof ApiError ? err.message : "Gagal menyimpan. Coba lagi." });
      setBusy(false);
    }
  }

  return (
    <form className={f.form} onSubmit={submit} noValidate>
      <Field label="Nama usaha" htmlFor="pf-business_name" error={errors.business_name}>
        <TextInput id="pf-business_name" value={v.business_name} onChange={(e) => set("business_name", e.target.value)} invalid={!!errors.business_name} />
      </Field>

      <Row2>
        <Field label="Jenis usaha" htmlFor="pf-sector" hint="Menjadi bidang proyek" error={errors.sector}>
          <Select id="pf-sector" options={meta.sectors} value={v.sector} onChange={(e) => set("sector", e.target.value)} invalid={!!errors.sector} />
        </Field>
        <Field label="Provinsi" htmlFor="pf-province_code" error={errors.province_code}>
          <Select
            id="pf-province_code"
            options={meta.provinces}
            value={v.province_code}
            onChange={(e) => set("province_code", e.target.value)}
            invalid={!!errors.province_code}
          />
        </Field>
      </Row2>

      <Field label="Kota / kabupaten" htmlFor="pf-city" error={errors.city}>
        <TextInput id="pf-city" list="pf-city-list" value={v.city} onChange={(e) => set("city", e.target.value)} invalid={!!errors.city} autoComplete="address-level2" />
        <datalist id="pf-city-list">
          {CITY_SUGGESTIONS.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </Field>

      <Field label="Deskripsi singkat" htmlFor="pf-description" error={errors.description} hint="Apa yang Anda jual, dan bagaimana usaha berjalan sekarang.">
        <TextArea
          id="pf-description"
          rows={3}
          placeholder="Contoh: Usaha keripik singkong rumahan, jualan lewat WhatsApp dan titip jual di warung."
          value={v.description}
          onChange={(e) => set("description", e.target.value)}
          invalid={!!errors.description}
        />
      </Field>

      <Row2>
        <Field label="Jumlah orang yang bekerja" htmlFor="pf-team_size" error={errors.team_size}>
          <Select id="pf-team_size" options={meta.team_sizes} value={v.team_size} onChange={(e) => set("team_size", e.target.value)} invalid={!!errors.team_size} />
        </Field>
        <Field label="Pesanan per hari (kira-kira)" htmlFor="pf-orders_per_day" hint="Memberi gambaran skala usaha ke relawan" error={errors.orders_per_day}>
          <Select
            id="pf-orders_per_day"
            options={meta.orders_per_day}
            value={v.orders_per_day}
            onChange={(e) => set("orders_per_day", e.target.value)}
            invalid={!!errors.orders_per_day}
          />
        </Field>
      </Row2>

      <Field group label="Di mana Anda berjualan sekarang?" error={errors.sales_channels} hint="Boleh pilih lebih dari satu.">
        <span id="pf-sales_channels" tabIndex={-1} />
        <ChipGroup options={meta.sales_channels} value={v.sales_channels} onChange={(x) => set("sales_channels", x)} invalid={!!errors.sales_channels} />
      </Field>

      <Field group label="Perangkat yang dipakai untuk usaha" error={errors.devices} hint="Kalau hanya HP, relawan wajib membuat solusi yang nyaman dipakai di HP.">
        <span id="pf-devices" tabIndex={-1} />
        <ChipGroup options={meta.devices} value={v.devices} onChange={(x) => set("devices", x)} invalid={!!errors.devices} />
      </Field>

      <FormAlert>{errors.form}</FormAlert>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <Button type="submit" size="lg" loading={busy}>
          Simpan & lanjutkan
        </Button>
      </div>
    </form>
  );
}
