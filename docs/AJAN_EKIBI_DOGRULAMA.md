# Ajan uzman ekibi — kurulum ve doğrulama (14 Aralık 2026)

Kurulum kaynağı: `larxxfx/design-case-de-luevra-creative-system-` dalı `feat/agent-design-toolkit` @ `ad86fa7`, `scripts/install-project-adapter.sh <proje> case-de-luevra`.
Kanıtların ham kopyaları: `.design-intelligence/reports/2026-12-14-luevra/` (yerel, Git dışı) ve bu oturumun scratchpad'i.

## Sonuç tablosu
| Uzman | Kaynak (sabit) | Dosya | Claude Code keşfi | Codex keşfi | Gerçek çağrı | Sonuç |
|---|---|---|---|---|---|---|
| Design DNA | zanwei/design-dna @593e39b | ✓ | ✓ oturum listesinde | ✓ prompt-input | Skill çağrıldı; measure-colors.mjs 5 ekran, verify.mjs → DNA JSON | **PASS** |
| Taste Skill | Leonxlnx/taste-skill @952435f | ✓ (Git dışı, geri yükleme betiği) | ✓ | ✓ | Skill çağrıldı; copy-lint 0 FAIL; consistency.mjs 2 sayfa (CHROME_PATH sarmalayıcısıyla) | **PASS** |
| Scroll Craft | nateherkai/scroll-craft (HEAD @75d81f7 ile kopya; kilit dosyasında değil) | ✓ | ✓ | ✓ | Skill çağrıldı; doctor.mjs, workspace.mjs, BRIEF | **PASS** (sürüm kilidi yok) |
| frontend-design | anthropics/skills @c82f95b | ✓ | ✓ | ✓ | Skill çağrıldı; plan §4 | **PASS** |
| webapp-testing | anthropics/skills @c82f95b | ✓ | ✓ | ✓ | Skill çağrıldı; with_server.py + Python Playwright 37/0 | **PASS** |
| skill-creator | anthropics/skills @c82f95b | ✓ | ✓ | ✓ | Skill çağrıldı; case-de-luevra becerisi, quick_validate "valid" | **PASS** |
| Design Intelligence | creative-system @ad86fa7 | ✓ | ✓ | ✓ | Skill çağrıldı; report.json şemaya uygun | **PASS** |
| gsap-skills (8) | greensock/gsap-skills | ✓ | ✓ | — (yalnızca claude-code istendi) | Çağrılmadı (henüz animasyon işi yok) | **Kuruldu, çağrı testi yok** |
| threejs-skills (13) | CloudAI-X/threejs-skills | ✓ | ✓ | — | Çağrılmadı (gerçek 3B model yok) | **Kuruldu, çağrı testi yok** |
| impeccable | npm impeccable@4.13.14 | ✓ | ✓ | — | Çağrılmadı; kancaları yerel `settings.local.json`'da | **Kuruldu, çağrı testi yok** |

**Codex:** `@openai/codex` 0.177.4 bu ortamda çalıştı; `codex debug prompt-input` (model çağırmadan) proje becerilerinin yedisini de `.agents/skills` kökünden listeledi ve AGENTS.md kuralları prompt'a girdi. **Codex ile gerçek çağrı yapılmadı**: OpenAI girişi yok, ücretli kullanım yasak. Bu yüzden Codex tarafı "keşif PASS, çağrı DOĞRULANMADI".

## Koruma kanıtları
- Mevcut `.claude` dosyaları (4 beceri, 4 ajan, settings.json): kurulum öncesi/sonrası sha1 aynı.
- İzlenen dosyalarda tek değişiklik: CLAUDE.md'ye yönlendirme bloğu eklendi (15 satır); AGENTS.md yeni.
- impeccable için `impeccable.style` ağ izni sahibin onayıyla ortam ayarına eklendi.

## Kalıcılık
- Depoda: tüm hafif beceriler (~5,5 MB), `skills-lock.json` (commit'ler), profil, kurallar.
- Git dışında: Taste Skill (~80 MB). Yeni oturumda: `bash scripts/restore-agent-skills.sh` (temiz klonda test edildi: yalnızca eksik klasörü sabit commit'ten kurar, izlenen dosya değişmez, ikinci çalıştırma "değişiklik yok").
- impeccable kancaları kişisel ayar dosyasında; her oturumda istenirse `npx impeccable install --providers=claude --scope=project`.
- Bulut ortamı açılış betiği (sahibin kişisel ortamı) her yeni oturumda Case-De-Louvre ve KATS için geri yükleme betiğini çalıştırır; yeni oturumda henüz denenmedi.

## Projeler
| Proje | Durum |
|---|---|
| Case De Luevra (bu depo) | Kuruldu, doğrulandı |
| KATS | Kuruldu (larxxfx/KATS#11, taslak): mevcut 13 beceri ve kancalar değişmedi, 7 birim testi PASS, Claude Code `kats:*` ve Codex keşfi PASS |
| KesimUp | Kurulamadı: `ariforgun/KesimUp` deposunu oturuma eklemek izin denetiminde reddedildi |
| ZeBit | Kurulamadı: hesapta bu adda depo bulunamadı |

## Yeni projelere ekleme
`bash scripts/install-project-adapter.sh /yeni/proje new-project` (merkezi depodan); ardından depo incelenip `new-project` profili kanıtla doldurulur. Projeye özgü renk/yazı kesinlikle başka projeden kopyalanmaz.
