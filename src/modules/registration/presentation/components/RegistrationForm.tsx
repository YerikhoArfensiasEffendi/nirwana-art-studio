"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { SITE_CONFIG } from "@/config/site";
import type { DanceProgram } from "@/modules/programs";
import {
  registrationFormSchema,
  type RegistrationFormInput
} from "@/modules/registration/presentation/schemas/registration-schema";

interface RegistrationFormProps {
  readonly programs: readonly DanceProgram[];
  readonly defaultProgramSlug?: string;
}

interface SubmissionSuccess {
  readonly registrationNo: string;
  readonly programName: string;
  readonly fullName: string;
}

export function RegistrationForm({
  programs,
  defaultProgramSlug
}: RegistrationFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<SubmissionSuccess | null>(null);

  const initialProgram =
    programs.find((p) => p.slug === defaultProgramSlug)?.slug ??
    programs[0]?.slug ??
    "";

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<RegistrationFormInput>({
    resolver: zodResolver(registrationFormSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      age: null,
      guardianName: "",
      guardianConsent: false,
      programSlug: initialProgram,
      message: "",
      consentAccepted: undefined,
      website: ""
    }
  });

  const watchedAge = watch("age");
  const isMinor = typeof watchedAge === "number" && !Number.isNaN(watchedAge) && watchedAge < 18;

  const onSubmit = async (values: RegistrationFormInput) => {
    setServerError(null);
    try {
      const response = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
      });

      const data = (await response.json()) as {
        ok?: boolean;
        registrationNo?: string;
        message?: string;
        fieldErrors?: Record<string, string[]>;
      };

      if (!response.ok || !data.ok || !data.registrationNo) {
        if (data.fieldErrors) {
          for (const [field, msgs] of Object.entries(data.fieldErrors)) {
            const firstMsg = msgs[0];
            if (firstMsg) {
              setError(field as keyof RegistrationFormInput, { message: firstMsg });
            }
          }
        }
        setServerError(data.message ?? "Pendaftaran gagal diproses. Silakan periksa kembali isian Anda.");
        return;
      }

      const selectedProgram = programs.find((p) => p.slug === values.programSlug);
      setSuccessData({
        registrationNo: data.registrationNo,
        programName: selectedProgram?.name ?? values.programSlug,
        fullName: values.fullName
      });
    } catch {
      setServerError("Gagal terhubung ke server pendaftaran. Silakan coba lagi beberapa saat.");
    }
  };

  if (successData) {
    const waText = encodeURIComponent(
      `Halo Admin Nirwana Art Studio Wonosobo, saya telah mendaftar dengan nomor ${successData.registrationNo} atas nama ${successData.fullName} untuk program ${successData.programName}.`
    );
    return (
      <div
        role="status"
        className="rounded-2xl bg-emerald-50 border border-emerald-200 p-8 space-y-5"
      >
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-600 text-white px-3.5 py-1 text-xs font-bold">
          <span>✓</span>
          <span>Pendaftaran Berhasil Diterima</span>
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          Nomor Pendaftaran: <span className="text-[#0B3B66]">{successData.registrationNo}</span>
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          Terima kasih, <strong>{successData.fullName}</strong>. Data pendaftaran Anda untuk{" "}
          <strong>{successData.programName}</strong> telah tersimpan dengan status{" "}
          <strong>PENDING</strong>. Silakan simpan nomor pendaftaran di atas dan lakukan
          konfirmasi jadwal latihan perdana melalui WhatsApp Admin.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <a
            href={`${SITE_CONFIG.contacts.admin1.waHref}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#960E23] hover:bg-[#0B3B66] text-white px-5 py-2.5 text-sm font-semibold transition-colors"
          >
            <span>Konfirmasi ke WA Admin 1 (Waket)</span>
            <span aria-hidden="true">↗</span>
          </a>
          <a
            href={`${SITE_CONFIG.contacts.admin2.waHref}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-slate-400 bg-white hover:bg-slate-100 text-slate-800 px-5 py-2.5 text-sm font-semibold transition-colors"
          >
            <span>Konfirmasi ke WA Admin 2 (Dinta)</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 sm:p-8 space-y-5 sm:space-y-6"
    >
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
          Formulir Pendaftaran Siswa Baru
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Lengkapi data peserta dengan benar. Nomor pendaftaran unik akan diterbitkan otomatis
          oleh server setelah formulir terkirim.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800"
        >
          {serverError}
        </div>
      )}

      {/* Honeypot field hidden from human visitors */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="sm:col-span-2">
          <label htmlFor="fullName" className="block text-sm font-semibold text-slate-800 mb-1.5">
            Nama Lengkap Peserta <span className="text-[#8B0000]">*</span>
          </label>
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder="Contoh: Kirana Putri"
            {...register("fullName")}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 sm:py-2.5 text-base sm:text-sm text-slate-900 focus:border-[#0E3A5D] focus:ring-2 focus:ring-[#0E3A5D]/20 outline-none"
          />
          {errors.fullName && (
            <p className="mt-1 text-xs text-red-700">{errors.fullName.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-semibold text-slate-800 mb-1.5">
            Alamat Email <span className="text-[#8B0000]">*</span>
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
            {...register("email")}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 sm:py-2.5 text-base sm:text-sm text-slate-900 focus:border-[#0E3A5D] focus:ring-2 focus:ring-[#0E3A5D]/20 outline-none"
          />
          {errors.email && (
            <p className="mt-1 text-xs text-red-700">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-semibold text-slate-800 mb-1.5">
            Nomor WhatsApp / Telepon <span className="text-[#8B0000]">*</span>
          </label>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            placeholder="0812-xxxx-xxxx"
            {...register("phone")}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 sm:py-2.5 text-base sm:text-sm text-slate-900 focus:border-[#0E3A5D] focus:ring-2 focus:ring-[#0E3A5D]/20 outline-none"
          />
          {errors.phone && (
            <p className="mt-1 text-xs text-red-700">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="age" className="block text-sm font-semibold text-slate-800 mb-1.5">
            Usia Peserta (Tahun)
          </label>
          <input
            id="age"
            type="number"
            min={3}
            max={80}
            placeholder="Contoh: 10"
            {...register("age", {
              setValueAs: (v) => (v === "" || v === null || v === undefined ? null : Number(v))
            })}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 sm:py-2.5 text-base sm:text-sm text-slate-900 focus:border-[#0E3A5D] focus:ring-2 focus:ring-[#0E3A5D]/20 outline-none"
          />
          {errors.age && (
            <p className="mt-1 text-xs text-red-700">{errors.age.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="programSlug" className="block text-sm font-semibold text-slate-800 mb-1.5">
            Pilih Kelas / Program <span className="text-[#8B0000]">*</span>
          </label>
          <select
            id="programSlug"
            {...register("programSlug")}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 sm:py-2.5 text-base sm:text-sm text-slate-900 bg-white focus:border-[#0E3A5D] focus:ring-2 focus:ring-[#0E3A5D]/20 outline-none"
          >
            {programs.map((prog) => (
              <option key={prog.slug} value={prog.slug}>
                {prog.name} — {prog.level}
              </option>
            ))}
          </select>
          {errors.programSlug && (
            <p className="mt-1 text-xs text-red-700">{errors.programSlug.message}</p>
          )}
        </div>
      </div>

      {/* Guardian section for minors (< 18 years) per Section 6.2 */}
      {isMinor && (
        <div className="rounded-xl bg-[#FFF8EC] border border-[#D4AF37]/50 p-5 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E3A5D]">
            Persetujuan Orang Tua / Wali (Peserta di Bawah 18 Tahun)
          </p>
          <div>
            <label htmlFor="guardianName" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Nama Orang Tua / Wali <span className="text-[#8B0000]">*</span>
            </label>
            <input
              id="guardianName"
              type="text"
              placeholder="Nama lengkap orang tua atau wali"
              {...register("guardianName")}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-[#0E3A5D] outline-none"
            />
            {errors.guardianName && (
              <p className="mt-1 text-xs text-red-700">{errors.guardianName.message}</p>
            )}
          </div>

          <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              {...register("guardianConsent")}
              className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#960E23]"
            />
            <span>
              Saya selaku orang tua/wali menyetujui pendaftaran peserta ini untuk mengikuti
              kegiatan pelatihan di Nirwana Art Studio Wonosobo.
            </span>
          </label>
          {errors.guardianConsent && (
            <p className="text-xs text-red-700">{errors.guardianConsent.message}</p>
          )}
        </div>
      )}

      <div>
        <label htmlFor="message" className="block text-sm font-semibold text-slate-800 mb-1.5">
          Catatan Tambahan (Opsional)
        </label>
        <textarea
          id="message"
          rows={3}
          placeholder="Asal sekolah, pengalaman tari sebelumnya, atau pertanyaan seputar ukuran seragam..."
          {...register("message")}
          className="w-full rounded-xl border border-slate-300 px-4 py-3 sm:py-2.5 text-base sm:text-sm text-slate-900 focus:border-[#0E3A5D] focus:ring-2 focus:ring-[#0E3A5D]/20 outline-none"
        />
        {errors.message && (
          <p className="mt-1 text-xs text-red-700">{errors.message.message}</p>
        )}
      </div>

      {/* Privacy notice & consent checkbox per Section 6.2 & 8 */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
        <label className="flex items-start gap-3 min-h-[44px] py-1 text-xs sm:text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            {...register("consentAccepted")}
            className="mt-0.5 h-5 w-5 rounded border-slate-300 accent-[#960E23] shrink-0"
          />
          <span>
            Saya menyetujui pengolahan data pendaftaran sesuai{" "}
            <Link href="/privacy" className="font-semibold text-[#0B3B66] hover:text-[#960E23] underline">
              Kebijakan Privasi ({SITE_CONFIG.consentVersion})
            </Link>
            ,{" "}
            <Link href="/terms" className="font-semibold text-[#0B3B66] hover:text-[#960E23] underline">
              Syarat &amp; Ketentuan
            </Link>
            , serta{" "}
            <Link href="/kebijakan-pembayaran" className="font-semibold text-[#0B3B66] hover:text-[#960E23] underline">
              Kebijakan Biaya &amp; SPP
            </Link>{" "}
            Nirwana Art Studio Wonosobo.
          </span>
        </label>
        {errors.consentAccepted && (
          <p className="text-xs text-red-700">{errors.consentAccepted.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#960E23] hover:bg-[#0B3B66] disabled:opacity-60 text-white font-bold px-8 py-3.5 text-sm transition-colors shadow-sm"
      >
        {isSubmitting ? "Memproses Pendaftaran..." : "Kirim Pendaftaran Sekarang →"}
      </button>
    </form>
  );
}
