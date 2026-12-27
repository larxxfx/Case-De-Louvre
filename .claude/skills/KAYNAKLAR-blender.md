# Kaynaklar, lisanslar ve güvenlik

Tarama tarihi 26 Aralık 2026. Yıldız sayıları o günün GitHub değerleri; tek başına güven göstergesi sayılmadı.

## Pakete girenler

Dosyalar aşağıdaki sabit sürümlerden alındı. Her klasörde asıl lisans dosyası duruyor.

| Klasör | Kaynak | Sürüm | Son güncelleme | Yıldız | Lisans |
|---|---|---|---|---|---|
| temel/blender-studyo, iki ajan | Bu iş için yazıldı | 1 | 26 Ara 2026 | yok | MIT |
| uretim-seti-EL4CTEO (28 beceri) | https://github.com/EL4CTEO/blender-skills | d26a1324ab | 26 Ara 2026 | 7.677 | MIT |
| isik-ve-teslim-Blender101 (4) | https://github.com/YatharthJorwal/Blender101 | 72bcd13fab | 9 Ara 2026 | 2 | MIT; `blender-scripting` Apache-2.0 |
| ekransiz-betik-MartinRapcan (1) | https://github.com/MartinRapcan/blender-claude-skill | ae55304ca6 | 13 Kas 2026 | 5 | MIT |
| sahne-denetimi-aaddrick (1) | https://github.com/aaddrick/scripting-blender-scenes | cc5b5365da | 22 Ara 2026 | 2 | MIT |
| animasyon-remi-kailli (10) | https://github.com/remi-kailli/blender-procedural-animation-skill | 16b6356e1c | 24 Ara 2026 | 265 | MIT (örnek film ve karakterler hariç, onlar pakette yok) |
| web-sahnesi-cth9191 (2) | https://github.com/cth9191/blender-to-web | 23c7eebd0b | 3 Ara 2026 | 536 | MIT |
| web-aktarim-freshtechbro (1) | https://github.com/freshtechbro/claudedesignskills | 1da73febff | 19 Kas 2025 | 1.585 | MIT |
| kil-animasyon-angrypenguinpng (1) | https://github.com/angrypenguinpng/blender-claymation-skill | 0be7cc00f7 | 24 Eyl 2026 | 49 | MIT |
| canli-sahne-seti-arjun988 (94) | https://github.com/arjun988/blender-skills | 357fc8f940 | 26 Ara 2026 | 9.770 | MIT |
| ajanlar: blender-artist | https://github.com/rotembab/claude-blender-integration | 67b1ddb75d | 6 Kas 2026 | 3 | MIT |
| ajanlar: cgpilot-* (3) | https://github.com/viamindev/cgPilot | 8bd645fa61 | 24 Ara 2026 | 32 | MIT |
| ajanlar: 3d-artist | https://github.com/davila7/claude-code-templates | 92349f8774 | 26 Ara 2026 | 35.246 | MIT |

Pakete alırken çıkardıklarımız:

- freshtechbro deposundaki `blender-web-pipeline-pipeline` ajanı: başlık bilgisi eksik, Claude Code tanımıyor.
- arjun988 setinden `meshy-3d`: ücretli Meshy hesabı ve API anahtarı istiyor.
- cth9191 setinden `farm` klasörü: dosyaları kiralık sunuculara yüklüyor.
- angrypenguinpng setinden iki ekran kaydı betiği: OBS parolası istiyor.
- Blender101 setinden `motion-product-reveal`: Blender kullanmıyor ve içindeki 800 KB'lık sıkıştırılmış dosya okunamadı.

## Güvenlik kontrolü

- Paketteki bütün Python dosyaları içe aktardıkları modüller ve tehlikeli çağrılar için tarandı. Ağa bağlanan modül çıkmadı. On dört dosya başka program başlatıyor, dosya siliyor ya da metinden kod çalıştırıyor; çağrılar Blender, ffmpeg, kendi geçici dosyaları ve kendi betikleri için.
- Beceri metinlerinde gizli karakter, "önceki talimatları yok say" türü komut, anahtar isteme ya da habersiz veri gönderme arandı, bulunmadı.
- Metinlerin tamamı satır satır okunmadı; ana dosyalar okundu, geri kalanı tarandı.
- Başkalarının betikleri burada çalıştırılmadı. Yalnızca `blender-studyo` çalıştırılıp denendi.
- Aralık 2026'da skills.sh sitesinde binlerce sahte beceri bulundu; Windows'ta parola çalan program indiriyorlardı (JFrog'un bulgusu). Beceriyi bu tür dizinden tek komutla kurma, asıl GitHub deposundan ve sabit sürümle al.

## İncelenip pakete alınmayanlar

| Araç | Neden |
|---|---|
| kevinbadi/blender-skills, mhd347/blender-expert-skill, duyentm0597-web/blender-expert-skills, hanjas/arsenal, ptrthomas/blender-agent, en0ma/blender | Lisans dosyası yok, kopyalama hakkı belirsiz |
| TMHSDigital/Blender-Developer-Tools | Lisansı ticari kullanımı ve değiştirmeyi yasaklıyor |
| scenario-labs/blender-plugin, scenario-labs/skills, apekshik/anyscene | Ücretli kredi ya da API anahtarı istiyor |
| goinsidemachines/blender-shorts-agent | Shorts için ilgi çekici, MIT. Kurulu Blender bekliyor, iyi seslendirme için ücretli ElevenLabs anahtarı öneriyor. NØVEX için ayrıca denenebilir |
| anomalyco/baku | Ekransız Blender sunucusu, GPL-3.0. İnternetten betik indirip çalıştırarak kuruluyor, kurulmadı |
| kajisho5/blender-skill, nirholas/blender-mcp, sandraschi/blender-mcp, B7Kompirine/blender-tether | Ekransız çalışıyor ama kurulu `blender` komutu istiyor; burada yalnızca Python paketi var |
| ahujasid/mcp-for-blender, HoldMyBeer-gg/blenderwright, dcc-mcp/dcc-mcp-blender, EL4CTEO/rust-blender-mcp, mifsopo1/MifBlender | Açık Blender isteyen bağlantılar; ilk ikisi `bilgisayar-ister/BAGLANTI.md` içinde anlatıldı |
| RobLe3/cc-blender-skill, elithril/blender-kiln, majidmanzarpour/blender-game-skills, ifBars/blender-agent-studio, ra100/blender-claude-plugin, mromidev/claude-blender-skills, narmi924/likeness, achimala/dream-loop, nocodehack/make-short, promptbyprompt/claude-blender-skill, capybala18/capybala-bpy-skill, viettranx/3dviz-pro-max, new-experement/blender-asset-studio, vladmdgolam/agent-skills | MIT lisanslı; pakettekilerle aynı işi yapıyor ya da tek bir özel işe yönelik |
| patch-gg/cloud-blender-skills | EL4CTEO setinin kopyası; yazarının bulut hizmetine bağlı |
| Text To Cad (Claude eklenti kataloğu) | Blender değil, ölçülü teknik parça için. Topluluk eklentisi |

Hazır listeler: https://github.com/agmmnn/awesome-blender ve https://github.com/zhuyansen/awesome-3d-skills (Blender için 65 depo, güvenlik notlu).

## Beceriler ne kadar fark ediyor?

awesome-3d-skills 8 Kasım 2026'da 25 araca aynı sahneyi yaptırdı. Beceri kullanmayan Claude sahneyi eksiksiz kurdu ve 12,3 dakika sürdü. Render verebilen 20 aracın 20'si de eksiksiz bitirdi, 17'si daha hızlıydı. Yani beceriler işi çoğunlukla hızlandırıyor; onlarsız da yapılabiliyor.

## Bakılan yerler

GitHub araması, claude.com bağlantı sayfası ve Claude Academy, blender.org, Blender Artists forumu, skills.sh, Skillselion, agentskill.sh, AgentCraft, KeyFrames, Snyk, OSV, YouTube sonuçları, X'ten arama sonuçları. Reddit, TikTok ve Instagram'ın içinde arama yapılamadı.
