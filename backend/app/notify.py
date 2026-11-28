"""Email notifications (Indonesian copy, same look as the verification-code email).

Functions take plain values, not ORM objects, because they run in BackgroundTasks after the
request's database session is closed. send_email never raises, so a mail problem never
breaks the action that triggered it.
"""

from datetime import datetime
from html import escape

from app.config import get_settings
from app.mailer import send_email

_MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]


def _date(d: datetime) -> str:
    return f"{d.day} {_MONTHS[d.month - 1]} {d.year}"


def _url(path: str) -> str:
    return get_settings().public_url.rstrip("/") + path


def _first(name: str) -> str:
    return (name.split() or ["Anda"])[0]


def _send(to: str, name: str, subject: str, paragraphs: list[str], cta: tuple[str, str] | None = None, quote: str | None = None) -> None:
    """paragraphs and quote are plain text; they are escaped for the HTML part."""
    first = _first(name)
    text_parts = [f"Halo {first},", *paragraphs]
    if quote:
        text_parts.insert(2 if len(paragraphs) else 1, f'"{quote}"')
    if cta:
        text_parts.append(f"{cta[0]}: {cta[1]}")
    text = "\n\n".join(text_parts) + "\n\nSalam,\nTim Sokongin"

    body = "".join(f'<tr><td style="padding-top:14px;font-size:15px;line-height:1.6">{escape(p)}</td></tr>' for p in paragraphs[:1])
    if quote:
        body += (
            '<tr><td style="padding-top:14px"><div style="border-left:3px solid #2e9b8f;background:#eff8f3;'
            f'border-radius:0 12px 12px 0;padding:12px 14px;font-size:15px;font-style:italic;line-height:1.6">{escape(quote)}</div></td></tr>'
        )
    body += "".join(f'<tr><td style="padding-top:14px;font-size:15px;line-height:1.6">{escape(p)}</td></tr>' for p in paragraphs[1:])
    if cta:
        body += (
            f'<tr><td style="padding-top:24px"><a href="{escape(cta[1], quote=True)}" style="display:inline-block;background:#0f6b63;'
            f'color:#ffffff;padding:12px 22px;border-radius:999px;font-weight:700;text-decoration:none">{escape(cta[0])}</a></td></tr>'
        )
    html = f"""<!doctype html><html lang="id"><body style="margin:0;background:#faf9f5;font-family:Arial,Helvetica,sans-serif;color:#12302c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border:1px solid #dce8e2;border-radius:18px;padding:32px">
<tr><td style="font-size:20px;font-weight:800;color:#0f6b63">sokongin</td></tr>
<tr><td style="padding-top:20px;font-size:16px;line-height:1.6">Halo {escape(first)},</td></tr>
{body}
<tr><td style="padding-top:28px;font-size:13px;line-height:1.6;color:#4b625d">Email ini dikirim otomatis oleh Sokongin karena ada aktivitas di akun Anda.</td></tr>
</table></td></tr></table></body></html>"""
    send_email(to, subject, text, html)


# ---------------------------------------------------------------- UMKM verification


def verification_approved(to: str, name: str, business: str) -> None:
    _send(
        to, name, "Akun Sokongin Anda sudah terverifikasi",
        [f"Data usaha {business} sudah diperiksa tim Sokongin dan disetujui. Semua fitur sekarang terbuka: Anda bisa menceritakan masalah usaha dan mengundang relawan."],
        ("Ceritakan masalah usaha", _url("/umkm/permintaan")),
    )


def verification_rejected(to: str, name: str, business: str, reason: str, note: str | None) -> None:
    paragraphs = [f"Verifikasi data usaha {business} belum berhasil. Alasan dari tim verifikasi: {reason}."]
    if note:
        paragraphs.append(f"Catatan: {note}")
    paragraphs.append("Perbaiki data lalu kirim ulang. Akun Anda tetap sama, tidak perlu mendaftar lagi.")
    _send(to, name, "Data usaha Anda perlu diperbaiki", paragraphs, ("Perbaiki data usaha", _url("/umkm/data-usaha")))


# ---------------------------------------------------------------- help requests


def request_ready(to: str, name: str, project_id: int, questions: int) -> None:
    if questions:
        paragraphs = [f"Permintaan bantuan Anda sudah dibaca. Ada {questions} pertanyaan singkat yang jawabannya menentukan relawan seperti apa yang kami cari."]
        cta = ("Jawab pertanyaan", _url(f"/umkm/proyek/{project_id}"))
    else:
        paragraphs = ["Permintaan bantuan Anda sudah dibaca. Cek kebutuhan dan keahlian yang kami simpulkan, lalu publikasikan untuk mulai mencari relawan."]
        cta = ("Cek kebutuhan", _url(f"/umkm/proyek/{project_id}"))
    _send(to, name, "Permintaan Anda sudah siap dicek", paragraphs, cta)


# ---------------------------------------------------------------- invitations


def invitation_sent(to: str, name: str, business: str, city: str | None, role: str, message: str | None, expires_at: datetime, role_id: int) -> None:
    where = f" di {city}" if city else ""
    _send(
        to, name, f"{business} mengundang Anda sebagai {role}",
        [
            f"{business}{where}, usaha yang sudah diverifikasi NIK dan NIB-nya, mengundang Anda ke peran {role}.",
            f"Jawab sebelum {_date(expires_at)}. Setelah itu undangan kedaluwarsa otomatis.",
        ],
        ("Lihat undangan", _url(f"/relawan/proyek/{role_id}")),
        quote=message or None,
    )


def invitation_accepted(to: str, name: str, volunteer: str, volunteer_email: str, role: str, note: str | None, project_id: int) -> None:
    _send(
        to, name, f"{volunteer} menerima undangan Anda",
        [
            f"{volunteer} bergabung sebagai {role}.",
            f"Hubungi {_first(volunteer)} di {volunteer_email} untuk mulai bekerja sama.",
        ],
        ("Lihat proyek", _url(f"/umkm/proyek/{project_id}")),
        quote=note or None,
    )


def invitation_declined(to: str, name: str, volunteer: str, role: str, reason: str, project_id: int, role_id: int) -> None:
    _send(
        to, name, f"{volunteer} menolak undangan {role}",
        [
            f"{volunteer} belum bisa bergabung sebagai {role}. Alasannya: {reason}.",
            "Kandidat berikutnya sudah ada di daftar rekomendasi. Undang yang lain supaya tim tetap bergerak.",
        ],
        ("Lihat rekomendasi", _url(f"/umkm/proyek/{project_id}/rekomendasi?peran={role_id}")),
    )


def interest_received(to: str, name: str, volunteer: str, role: str, project_id: int, role_id: int) -> None:
    _send(
        to, name, f"{volunteer} tertarik dengan peran {role}",
        [f"{volunteer} menandai peran {role} di permintaan Anda sebagai menarik. Keputusan mengundang tetap di tangan Anda."],
        ("Lihat rekomendasi", _url(f"/umkm/proyek/{project_id}/rekomendasi?peran={role_id}")),
    )


# ---------------------------------------------------------------- accounts


def password_reset(to: str, name: str, url: str, minutes: int) -> None:
    _send(
        to, name, "Atur ulang kata sandi Sokongin",
        [
            "Kami menerima permintaan untuk mengatur ulang kata sandi akun Sokongin Anda.",
            f"Tautan ini berlaku {minutes} menit dan hanya bisa dipakai sekali. Setelah kata sandi diganti, semua perangkat yang sedang masuk akan dikeluarkan.",
            "Kalau Anda tidak meminta ini, abaikan email ini. Kata sandi Anda tidak berubah.",
        ],
        ("Atur ulang kata sandi", url),
    )
