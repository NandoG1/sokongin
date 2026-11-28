"""Automatic checks shown to the admin on a verification submission.

These replace the simulated checks in prototype.html with ones that can actually be
computed. They are advisory: the admin still confirms NIK/name against the KTP photo and
NIB against OSS by hand before approving.

NIK structure used (https://id.wikipedia.org/wiki/Nomor_Induk_Kependudukan):
digits 1-2 province, 3-4 regency/city, 5-6 district, 7-12 birth date DDMMYY
(day + 40 for women), 13-16 serial number.
"""

import re
from dataclasses import asdict, dataclass
from datetime import date

from app.options import PROVINCES

NIK_RE = re.compile(r"^\d{16}$")
NIB_RE = re.compile(r"^\d{13}$")
_PROVINCE_NAMES = dict(PROVINCES)


@dataclass
class Check:
    ok: bool | None  # None = could not be checked
    label: str

    def as_dict(self) -> dict:
        return asdict(self)


def _valid_birth_date(nik: str) -> bool:
    day, month, yy = int(nik[6:8]), int(nik[8:10]), int(nik[10:12])
    # NIK perempuan tanggalnya ditambah 40, jadi dikurangin dulu sebelum dicek
    if day > 40:
        day -= 40
    # tahunnya cuma 2 digit, makanya dicoba 19xx sama 20xx
    for century in (1900, 2000):
        try:
            date(century + yy, month, day)
            return True
        except ValueError:
            continue
    return False


def nik_checks(nik: str, profile_province: str | None) -> list[Check]:
    if not NIK_RE.match(nik):
        return [Check(False, f"Format NIK tidak valid ({len(nik)} digit, seharusnya 16)")]

    checks = [Check(True, "Format NIK valid (16 digit)")]

    # 2 digit pertama NIK = kode provinsi, dibandingin sama provinsi di profil usaha
    code = nik[:2]
    if code not in _PROVINCE_NAMES:
        checks.append(Check(False, f"Kode provinsi NIK ({code}) tidak dikenal"))
    elif not profile_province:
        checks.append(Check(None, f"Kode wilayah NIK: {_PROVINCE_NAMES[code]}. Provinsi usaha belum diisi di profil"))
    elif profile_province == code:
        checks.append(Check(True, f"Kode wilayah NIK cocok dengan provinsi usaha ({_PROVINCE_NAMES[code]})"))
    else:
        checks.append(
            Check(
                False,
                f"NIK terdaftar di {_PROVINCE_NAMES[code]}, usaha di {_PROVINCE_NAMES.get(profile_province, profile_province)}. "
                "Bisa wajar kalau pemilik pindah domisili",
            )
        )

    if _valid_birth_date(nik):
        checks.append(Check(True, "Tanggal lahir di NIK valid"))
    else:
        checks.append(Check(False, "Digit tanggal lahir di NIK bukan tanggal yang valid"))

    if nik[12:] == "0000":
        checks.append(Check(False, "Nomor urut NIK 0000 tidak wajar"))
    return checks


def nib_check(nib: str) -> Check:
    if NIB_RE.match(nib):
        return Check(True, "Format NIB valid (13 digit)")
    return Check(False, f"Format NIB tidak valid ({len(nib)} digit, seharusnya 13)")
