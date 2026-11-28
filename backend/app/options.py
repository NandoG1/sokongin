"""Choice lists shared by the API and the web app.

Values stored in the database are stable English slugs; labels are the Indonesian
copy shown in the UI (taken from prototype.html where the prototype had them).
The frontend reads these through GET /api/meta, so this file is the single source.
"""

from typing import Final

# format tiap pilihan: (value yang disimpen di DB, label yang tampil di UI)
Option = tuple[str, str]

# Business sector / project domain. Used for UMKM "Jenis usaha", portfolio item domain
# and volunteer "Jenis usaha yang ingin dibantu".
SECTORS: Final[list[Option]] = [
    ("food_beverage", "Makanan & minuman"),
    ("retail", "Toko kecil & ritel"),
    ("fashion", "Fashion"),
    ("craft", "Kerajinan"),
    ("services", "Jasa"),
    ("agriculture", "Pertanian"),
    ("education", "Pendidikan"),
    ("other", "Lainnya"),
]

TEAM_SIZES: Final[list[Option]] = [
    ("solo", "Saya sendiri"),
    ("plus_one", "Saya + 1 pembantu"),
    ("3_5", "3–5 orang"),
    ("gt_5", "Lebih dari 5"),
]

ORDERS_PER_DAY: Final[list[Option]] = [
    ("lt_10", "Kurang dari 10"),
    ("10_50", "10–50"),
    ("50_200", "50–200"),
    ("gt_200", "Lebih dari 200"),
]

SALES_CHANNELS: Final[list[Option]] = [
    ("whatsapp", "WhatsApp"),
    ("consignment", "Titip di warung"),
    ("instagram", "Instagram"),
    ("marketplace", "Shopee/Tokopedia"),
    ("own_website", "Website sendiri"),
    ("offline_store", "Toko fisik"),
]

DEVICES: Final[list[Option]] = [
    ("android_phone", "HP Android"),
    ("iphone", "iPhone"),
    ("laptop", "Laptop"),
    ("tablet", "Tablet"),
]

LANGUAGES: Final[list[Option]] = [
    ("id", "Bahasa Indonesia"),
    ("en", "Inggris"),
    ("jv", "Jawa"),
    ("su", "Sunda"),
    ("min", "Minang"),
    ("mad", "Madura"),
]

WORK_MODES: Final[list[Option]] = [
    ("remote", "Online saja"),
    ("onsite", "Tatap muka"),
    ("hybrid", "Keduanya"),
]

TARGET_ROLES: Final[list[Option]] = [
    ("data_analyst", "Data analyst / BI"),
    ("web_developer", "Web developer"),
    ("mobile_developer", "Mobile developer"),
    ("ui_ux_designer", "UI/UX designer"),
    ("digital_marketer", "Digital marketer"),
    ("ml_engineer", "ML engineer"),
    ("undecided", "Belum tahu"),
]

ITEM_ROLES: Final[list[Option]] = [
    ("lead", "Saya memimpin"),
    ("contributor", "Saya berkontribusi"),
]

# Volunteer motives (prototype step "Tujuan"). Keys follow the Volunteer Functions
# Inventory function names (values, understanding, career, social); the questions are a
# shortened, non-validated version, see CONTEXT_SOKONGIN.md section 6.4.
MOTIVES: Final[list[Option]] = [
    ("values", "Saya ingin membantu orang dan komunitas"),
    ("understanding", "Saya ingin belajar hal baru lewat proyek nyata"),
    ("career", "Saya ingin pengalaman untuk karier"),
    ("social", "Saya ingin bertemu orang dengan minat yang sama"),
]

# Context lens of an item (CONTEXT_SOKONGIN.md §5.3): for whom and under what conditions.
# Values are what the analysis model may return; labels are shown to users.
ORG_SCALES: Final[list[Option]] = [
    ("micro", "usaha mikro"),
    ("small", "usaha kecil"),
    ("medium", "usaha menengah"),
    ("large", "organisasi besar"),
    ("unknown", "skala tidak disebut"),
]

END_USERS: Final[list[Option]] = [
    ("non_technical_owner", "pemilik yang tidak teknis"),
    ("customers", "pelanggan atau pembeli"),
    ("internal_staff", "staf internal"),
    ("students", "pelajar atau mahasiswa"),
    ("general_public", "masyarakat umum"),
    ("technical_team", "tim teknis"),
    ("unknown", "pengguna tidak disebut"),
]

CONSTRAINTS: Final[list[Option]] = [
    ("mobile_only", "hanya pakai HP"),
    ("no_budget", "tanpa anggaran berbayar"),
    ("low_connectivity", "internet terbatas"),
    ("non_technical_user", "pengguna tidak teknis"),
    ("tight_deadline", "tenggat ketat"),
    ("offline_first", "harus bisa dipakai offline"),
]

# alasan tolak yang bisa dipilih admin, dicek juga di RejectIn (schemas.py)
# ---------------------------------------------------------------- help request (prototype r1)

PROJECT_TYPES: Final[list[Option]] = [
    ("one_off", "Sekali pasang"),
    ("long_term", "Bantuan berkelanjutan"),
]

START_PREFS: Final[list[Option]] = [
    ("within_2_weeks", "Dalam 2 minggu"),
    ("next_month", "Bulan depan"),
    ("flexible", "Fleksibel"),
]

DURATIONS: Final[list[Option]] = [
    ("2_weeks", "Sekitar 2 minggu"),
    ("4_weeks", "Sekitar 4 minggu"),
    ("2_months", "Sekitar 2 bulan"),
]
DURATION_WEEKS: Final[dict[str, int]] = {"2_weeks": 2, "4_weeks": 4, "2_months": 8}

PRIORITIES: Final[list[Option]] = [
    ("must_have", "Wajib"),
    ("nice_to_have", "Bagus jika ada"),
]

# Prototype modal "notfit" (UMKM hides a candidate) and "vdecline" (volunteer declines).
HIDE_REASONS: Final[list[str]] = [
    "Keahliannya tidak sesuai kebutuhan saya",
    "Terlalu jauh / cara kerja berbeda",
    "Waktunya kurang",
    "Saya lebih suka yang pernah membantu usaha serupa",
    "Lainnya",
]

DECLINE_REASONS: Final[list[str]] = [
    "Waktu saya tidak cukup sekarang",
    "Tugasnya tidak sesuai keahlian saya",
    "Kurang tertarik dengan jenis usaha ini",
    "Saya tidak ingin mempelajari keahlian ini",
    "Cara kerja atau lokasi",
    "Lainnya",
]

# Goal fit (S_vu): skills that move a volunteer toward their target role. Proposed mapping,
# written for the provisional skill list; extend it together with the taxonomy.
TARGET_ROLE_SKILLS: Final[dict[str, set[str]]] = {
    "data_analyst": {"data_dashboard", "spreadsheet_automation", "google_apps_script", "digital_bookkeeping", "inventory_tracking"},
    "web_developer": {"web_development", "nocode_website", "marketplace_setup", "digital_payment", "seo"},
    "mobile_developer": {"flutter", "web_development", "digital_payment"},
    "ui_ux_designer": {"ui_ux_design", "graphic_design", "nocode_website", "product_catalog_setup"},
    "digital_marketer": {"social_media_marketing", "copywriting", "seo", "marketplace_setup", "product_photography", "video_editing", "whatsapp_business_integration"},
    "ml_engineer": {"nlp_ml", "data_dashboard"},
}

REJECT_REASONS: Final[list[str]] = [
    "NIK tidak sesuai dengan foto KTP",
    "NIB tidak ditemukan atau tidak aktif di OSS",
    "Nama usaha tidak sesuai dengan data NIB",
    "Foto KTP buram atau tidak terbaca",
]

# Province codes used in the first two digits of an NIK (Kemendagri area codes).
# Source used: https://id.wikipedia.org/wiki/Nomor_Induk_Kependudukan and the
# Kemendagri area-code list. The 2022 Papua split (93-96) is the least certain part;
# the NIK region check is advisory only, never a blocker.
PROVINCES: Final[list[Option]] = [
    ("11", "Aceh"),
    ("12", "Sumatera Utara"),
    ("13", "Sumatera Barat"),
    ("14", "Riau"),
    ("15", "Jambi"),
    ("16", "Sumatera Selatan"),
    ("17", "Bengkulu"),
    ("18", "Lampung"),
    ("19", "Kepulauan Bangka Belitung"),
    ("21", "Kepulauan Riau"),
    ("31", "DKI Jakarta"),
    ("32", "Jawa Barat"),
    ("33", "Jawa Tengah"),
    ("34", "DI Yogyakarta"),
    ("35", "Jawa Timur"),
    ("36", "Banten"),
    ("51", "Bali"),
    ("52", "Nusa Tenggara Barat"),
    ("53", "Nusa Tenggara Timur"),
    ("61", "Kalimantan Barat"),
    ("62", "Kalimantan Tengah"),
    ("63", "Kalimantan Selatan"),
    ("64", "Kalimantan Timur"),
    ("65", "Kalimantan Utara"),
    ("71", "Sulawesi Utara"),
    ("72", "Sulawesi Tengah"),
    ("73", "Sulawesi Selatan"),
    ("74", "Sulawesi Tenggara"),
    ("75", "Gorontalo"),
    ("76", "Sulawesi Barat"),
    ("81", "Maluku"),
    ("82", "Maluku Utara"),
    ("91", "Papua"),
    ("92", "Papua Barat"),
    ("93", "Papua Selatan"),
    ("94", "Papua Tengah"),
    ("95", "Papua Pegunungan"),
    ("96", "Papua Barat Daya"),
]

# PROVISIONAL skill list. The real shared taxonomy (~40-80 skills, ESCO-inspired,
# CONTEXT_SOKONGIN.md section 7.1 / decision D12) has not been drafted yet. These rows
# are seeded with is_provisional = true so they can be replaced later.
PROVISIONAL_SKILLS: Final[list[Option]] = [
    ("spreadsheet_automation", "Otomatisasi spreadsheet"),
    ("google_apps_script", "Google Apps Script"),
    ("whatsapp_business_integration", "WhatsApp Business"),
    ("product_catalog_setup", "Katalog produk"),
    ("product_photography", "Foto produk"),
    ("user_training_documentation", "Panduan & pelatihan pengguna"),
    ("web_development", "Pengembangan web"),
    ("nocode_website", "Website tanpa kode (no-code)"),
    ("marketplace_setup", "Toko online & marketplace"),
    ("social_media_marketing", "Pemasaran media sosial"),
    ("graphic_design", "Desain grafis"),
    ("ui_ux_design", "Desain UI/UX"),
    ("copywriting", "Penulisan konten"),
    ("seo", "SEO"),
    ("data_dashboard", "Analisis data & dasbor"),
    ("digital_bookkeeping", "Pembukuan digital"),
    ("inventory_tracking", "Pencatatan stok"),
    ("digital_payment", "Pembayaran digital (QRIS)"),
    ("flutter", "Flutter"),
    ("nlp_ml", "NLP / machine learning"),
    ("video_editing", "Edit video"),
]


def slugs(options: list[Option]) -> set[str]:
    return {value for value, _ in options}


def label(options: list[Option], value: str | None) -> str | None:
    # kalau value-nya gak ada di daftar, balikin value aslinya aja daripada error
    if value is None:
        return None
    return dict(options).get(value, value)
