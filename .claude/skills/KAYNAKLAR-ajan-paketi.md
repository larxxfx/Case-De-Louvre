# Becerilerin ve ajanların kaynağı

Dosyalar kaynaklarından kopyalandı; aşağıdaki küçük değişiklikler dışında dokunulmadı. Güncellemek için aynı kaynaktan yeniden kopyalayın. Lisans metinleri bu klasördeki `LICENSE-*` dosyalarında ya da becerinin kendi klasöründe.

| Beceri / ajan | Kaynak | Lisans dosyası |
|---|---|---|
| frontend-design, webapp-testing | [anthropics/skills](https://github.com/anthropics/skills) | her klasörde `LICENSE.txt` (Apache-2.0) |
| claude-md-improver, `/revise-claude-md` | [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) | `LICENSE-claude-md-management` (Apache-2.0) |
| yt-package, yt-retention, yt-shorts, yt-viral, yt-script, yt-edit | [Jakeschincariol/youtube-agent-skill](https://github.com/Jakeschincariol/youtube-agent-skill) | `LICENSE-youtube-agent-skill` (MIT) |
| humanizer | [blader/humanizer](https://github.com/blader/humanizer) | `LICENSE-humanizer` (MIT) |
| copywriting, social, product-marketing, offers | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | `LICENSE-marketingskills` (MIT) |
| playwright-cli | [microsoft/playwright-cli](https://github.com/microsoft/playwright-cli) | `LICENSE-playwright-cli` (Apache-2.0) |
| social-media-manager, social-media-analyzer | [alirezarezvani/claude-skills](https://github.com/alirezarezvani/claude-skills) | `LICENSE-claude-skills` (MIT) |
| brainstorming, writing-plans, executing-plans, subagent-driven-development, dispatching-parallel-agents, test-driven-development, systematic-debugging, verification-before-completion, requesting-code-review, receiving-code-review, using-git-worktrees, finishing-a-development-branch, writing-skills | [obra/superpowers](https://github.com/obra/superpowers) | her klasörde `LICENSE.txt` (MIT) |
| supabase, supabase-postgres-best-practices | [supabase/agent-skills](https://github.com/supabase/agent-skills) | `LICENSE-supabase-agent-skills` |
| security-audit | Cloudflare güvenlik denetimi becerisi | `LICENSE-cloudflare-security-audit` |
| workers-best-practices, wrangler | [cloudflare/skills](https://github.com/cloudflare/skills) | `LICENSE-cloudflare-skills` |
| graphify | [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) | `LICENSE-graphify` (Apache-2.0) |
| caveman | [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) | `LICENSE-caveman` (Apache-2.0) |
| ponytail, ponytail-review | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | `LICENSE-ponytail` (MIT) |
| cook | [Leonxlnx/cook](https://github.com/Leonxlnx/cook) | `LICENSE-cook` (MIT) |
| design-dna | [zanwei/design-dna](https://github.com/zanwei/design-dna) | `design-dna/LICENSE` (MIT) |
| impeccable ve impeccable-* ajanları | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | `LICENSE-impeccable` (Apache-2.0) |
| gsap-* | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | `LICENSE-gsap-skills` (MIT) |
| threejs-* | [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | `LICENSE-threejs-skills` (MIT) |
| scroll-craft | [nateherkai/scroll-craft](https://github.com/nateherkai/scroll-craft) | `LICENSE-scroll-craft` (MIT) |
| apple-design | Emil Kowalski | `apple-design/LICENSE` (MIT) |
| Ruflo becerileri (agentdb-*, flow-nexus-*, swarm-*, hive-mind-advanced, v3-*, sparc-methodology, github-*, reasoningbank-*, ruflo ve diğerleri), Ruflo ajan klasörleri, base-template-generator, security-auditor ve `.claude/commands/` altındaki Ruflo komutları | [ruvnet/ruflo](https://github.com/ruvnet/ruflo) (larxxfx/ruflo kopyası) | `LICENSE-ruflo` (MIT) |
| design-intelligence, dual-spawn, dual-coordinate, dual-collect, ofice-* ajanları, qa-reviewer | Paketi hazırlayanın kendi dosyaları | Paketle birlikte paylaşıldı |

Değişiklikler:
- `graphify`, `caveman`, `cook` ve 38 Ruflo becerisinin ön bilgisinde `disable-model-invocation: true` var; yalnızca adlarıyla (`/graphify` gibi) çağrılırlar.
- Superpowers becerilerindeki `superpowers:` ön ekleri kaldırıldı, çünkü düz beceri olarak yükleniyorlar. Eklentinin oturum başına büyük harfli zorunluluk metni ekleyen kancası alınmadı.
- 17 Ruflo ajanının ön bilgisindeki `hooks:` blokları (her görevde kabuk komutu çalıştıran `pre`/`post` satırları) çıkarıldı.
- `ofice-*` ajanlarından kişisel proje adları çıkarıldı.
