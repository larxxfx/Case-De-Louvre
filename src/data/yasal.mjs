// Şartlar ve koşullar sayfaları (/bilgi/...). Kaynaklar:
//  - Shopier ürün sayfası "Teslimat bilgisi" sekmesi (21 Aralık 2026): "Kargo ücreti: 100 TL".
//  - Shopier yardım: iade müşterinin ödediği karta yapılır; kredi kartında ~1-3, banka kartında ~7-14 iş günü.
//  - Shopier yardım: kredi kartıyla peşin ya da 3/6/9/12 taksit; vade farkını alıcı öder.
//  - 6502 sayılı Kanun, Mesafeli Sözleşmeler Yönetmeliği (14 gün cayma, 30 gün teslim, 14 gün geri ödeme), 6698 sayılı KVKK.
// Satıcıya ait bilgiler sahibinden gelmeden doldurulmaz: null olan alan sayfada "bilgi bekleniyor" olarak görünür,
// sayfalar noindex kalır ve check.mjs uyarı verir. Bilgi gelince yalnızca SATICI nesnesi doldurulur.
import { site } from "./site.mjs";
import { UCRETSIZ_KARGO_ESIK_KURUS } from "./kargo.mjs";
import { ext } from "../components/util.mjs";

export const SATICI = {
  unvan: null, // ad soyad ya da şirket unvanı
  adres: null,
  telefon: null,
  vergi: null, // vergi dairesi ve vergi numarası (varsa MERSİS)
  kargoyaVerilis: null, // ör. "1-3 iş günü"
  kargoFirmasi: null,
  iadeKargo: null, // cayma halinde geri gönderim ücretini kim öder, nasıl gönderilir
};
export const SATICI_EKSIK = Object.entries(SATICI).filter(([, v]) => !v).map(([k]) => k);

const ETIKET = { unvan: "satıcı adı / unvanı", adres: "satıcı adresi", telefon: "telefon", vergi: "vergi bilgisi", kargoyaVerilis: "kargoya veriliş süresi", kargoFirmasi: "kargo firması", iadeKargo: "iade kargo koşulu" };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const s = (k) => (SATICI[k] ? esc(SATICI[k]) : `<mark class="yasal__eksik">Bilgi bekleniyor: ${ETIKET[k]}</mark>`);
const tl = (n) => n.toLocaleString("tr-TR");
const ESIK = tl(UCRETSIZ_KARGO_ESIK_KURUS / 100);
const MAGAZA = `<a ${ext(site.shopier.url)}>Shopier mağazamız<span class="sr-only"> (yeni sekmede açılır)</span></a>`;
const EPOSTA = `<a href="mailto:${site.email}">${site.email}</a>`;

const saticiBlok = () => `<dl class="yasal__kimlik">
<dt>Satıcı</dt><dd>${s("unvan")}</dd>
<dt>Adres</dt><dd>${s("adres")}</dd>
<dt>Telefon</dt><dd>${s("telefon")}</dd>
<dt>E-posta</dt><dd>${EPOSTA}</dd>
<dt>Vergi bilgisi</dt><dd>${s("vergi")}</dd>
<dt>Satış kanalı</dt><dd>${MAGAZA} (Shopier altyapısı)</dd>
</dl>`;

const odemeMetni = `<p>Siparişler ${MAGAZA} üzerinden verilir ve ödeme Shopier'in güvenli ödeme sayfasında alınır. Kart bilgileriniz bu sitede girilmez ve saklanmaz.</p>
<ul>
<li><strong>Kredi kartı:</strong> tek çekim ya da kartınız destekliyorsa 3, 6, 9 veya 12 taksit. Taksitli ödemelerde vade farkı ödeme sayfasında gösterilir ve alıcı tarafından ödenir.</li>
<li><strong>Banka kartı:</strong> Shopier ödeme sayfasında kabul edildiği şekilde tek çekim.</li>
</ul>
<p>Fiyatlar Türk lirasıdır ve vergiler dahildir. Kesin tutar, kargo ücretiyle birlikte Shopier ödeme sayfasında siparişi onaylamadan önce gösterilir.</p>`;

const kargoMetni = `<ul>
<li><strong>Kargo ücreti:</strong> Shopier'deki ürün sayfalarında 100 TL olarak gösterilir. ${ESIK} TL ve üzeri siparişlerde kargo ücretsizdir.</li>
<li><strong>Kargoya veriliş:</strong> ${s("kargoyaVerilis")}</li>
<li><strong>Kargo firması:</strong> ${s("kargoFirmasi")}</li>
<li><strong>Yasal süre:</strong> Sipariş, her durumda siparişin size ulaştığı tarihten itibaren en geç 30 gün içinde teslim edilir. Bu süre aşılırsa siparişinizi iptal edebilirsiniz.</li>
<li><strong>Teslim alırken:</strong> Paketi kargo görevlisinin yanında kontrol edin. Hasarlı pakette tutanak tutturun ve bize ${EPOSTA} adresinden yazın.</li>
</ul>`;

const iadeMetni = `<p>Ürünü teslim aldığınız günden başlayarak <strong>14 gün</strong> içinde hiçbir gerekçe göstermeden ve cezai şart ödemeden cayma hakkınızı kullanabilirsiniz.</p>
<ol>
<li>Cayma kararınızı 14 gün içinde ${EPOSTA} adresine ya da Shopier'deki sipariş ekranından bildirin. Sipariş numaranızı ekleyin.</li>
<li>Ürünü, bildiriminizden sonra 10 gün içinde, kutusu ve parçalarıyla birlikte geri gönderin. Geri gönderim: ${s("iadeKargo")}</li>
<li>Ödemeniz, cayma bildiriminizin bize ulaştığı tarihten itibaren en geç 14 gün içinde, ödeme yaptığınız karta Shopier üzerinden iade edilir. Tutarın kartınıza yansıması bankanıza bağlıdır: Shopier'e göre kredi kartında yaklaşık 1-3 iş günü, banka kartında yaklaşık 7-14 iş günü sürer.</li>
</ol>
<p>Ürünü bu sürede olağan kullanımın dışında kullanır ve değerinde azalmaya yol açarsanız, bu azalmadan siz sorumlu olursunuz.</p>
<p><strong>Ayıplı ürün:</strong> Ürün kusurlu ya da hasarlı geldiyse 6502 sayılı Kanun'daki seçimlik haklarınızı (bedel iadesi, ücretsiz onarım, değişim ya da indirim) kullanabilirsiniz. Bu durumda geri gönderim ücreti satıcıya aittir.</p>`;

const sikayetMetni = `<p>Şikâyet ve itirazlarınız için önce ${EPOSTA} adresinden bize yazın. Ayrıca her yıl Ticaret Bakanlığınca belirlenen parasal sınırlar içinde yerleşim yerinizdeki ya da işlemi yaptığınız yerdeki Tüketici Hakem Heyetine, bu sınırların üzerinde Tüketici Mahkemesine başvurabilirsiniz. Başvuruyu e-Devlet'teki Tüketici Bilgi Sistemi (TÜBİS) üzerinden de yapabilirsiniz.</p>`;

export const YASAL = [
  {
    slug: "odeme",
    baslik: "Ödeme Yöntemleri",
    ozet: "Siparişlerin nasıl ödendiği.",
    govde: odemeMetni,
  },
  {
    slug: "teslimat-ve-kargo",
    baslik: "Teslimat ve Kargo",
    ozet: `Kargo ücreti, ${ESIK} TL üzeri ücretsiz kargo ve teslim süresi.`,
    govde: kargoMetni,
  },
  {
    slug: "iade-ve-cayma",
    baslik: "İade ve Cayma Hakkı",
    ozet: "14 gün içinde cayma ve ücret iadesi.",
    govde: iadeMetni,
  },
  {
    slug: "on-bilgilendirme-formu",
    baslik: "Ön Bilgilendirme Formu",
    ozet: "Mesafeli Sözleşmeler Yönetmeliği uyarınca sipariş öncesi bilgiler.",
    govde: `<p>Bu form, siparişinizi onaylamadan önce bilmeniz gereken bilgileri içerir. Siparişi Shopier ödeme sayfasında onayladığınızda bu bilgileri okuduğunuzu kabul edersiniz.</p>
<h2>1. Satıcı</h2>${saticiBlok()}
<h2>2. Ürün ve fiyat</h2><p>Ürünün adı, temel nitelikleri, adedi ve vergiler dahil satış fiyatı ilgili ürün sayfasında ve Shopier ödeme sayfasında gösterilir. Gösterilen fiyatlar Türk lirasıdır ve vergiler dahildir.</p>
<h2>3. Ödeme</h2>${odemeMetni}
<h2>4. Teslimat</h2>${kargoMetni}
<h2>5. Cayma hakkı</h2>${iadeMetni}
<h2>6. Şikâyet ve itiraz</h2>${sikayetMetni}`,
  },
  {
    slug: "mesafeli-satis-sozlesmesi",
    baslik: "Mesafeli Satış Sözleşmesi",
    ozet: "Alıcı ile satıcı arasındaki satış sözleşmesi.",
    govde: `<h2>Madde 1. Taraflar</h2>${saticiBlok()}<p><strong>Alıcı:</strong> Shopier ödeme sayfasında adını, adresini ve iletişim bilgilerini giren kişi.</p>
<h2>Madde 2. Konu</h2><p>Bu sözleşme, alıcının ${MAGAZA} üzerinden sipariş verdiği ürünlerin satışı ve teslimiyle ilgili hak ve yükümlülükleri, 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği'ne göre düzenler.</p>
<h2>Madde 3. Ürün, fiyat ve ödeme</h2><p>Ürünlerin adı, adedi, vergiler dahil fiyatı, kargo ücreti ve toplam tutar, Shopier ödeme sayfasında ve sipariş onayında gösterildiği gibidir.</p>${odemeMetni}
<h2>Madde 4. Teslimat</h2>${kargoMetni}<p>Ürün, alıcının Shopier ödeme sayfasında belirttiği adrese teslim edilir. Alıcı başka bir kişiye teslim edilmesini istediyse, o kişinin teslim almamasından satıcı sorumlu tutulamaz.</p>
<h2>Madde 5. Cayma hakkı</h2>${iadeMetni}
<h2>Madde 6. Satıcının yükümlülükleri</h2><p>Satıcı, ürünü siparişte belirtilen niteliklere uygun, sağlam ve eksiksiz teslim etmekle yükümlüdür. Ürünün tedariki imkânsız hale gelirse satıcı bunu alıcıya en geç 3 gün içinde bildirir ve ödenen tutarı 14 gün içinde iade eder.</p>
<h2>Madde 7. Uyuşmazlık</h2>${sikayetMetni}
<h2>Madde 8. Yürürlük</h2><p>Alıcı, siparişi Shopier ödeme sayfasında onayladığında bu sözleşmenin ve <a href="../on-bilgilendirme-formu/">Ön Bilgilendirme Formu</a>'nun tüm koşullarını kabul etmiş sayılır. Sözleşmenin bir örneği sipariş onayıyla birlikte alıcıya iletilir.</p>`,
  },
  {
    slug: "gizlilik-ve-kvkk",
    baslik: "Gizlilik ve KVKK Aydınlatma Metni",
    ozet: "Kişisel verilerin nasıl işlendiği.",
    govde: `<p>Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) uyarınca hazırlanmıştır.</p>
<h2>Veri sorumlusu</h2>${saticiBlok()}
<h2>Bu sitede işlenen veriler</h2>
<ul>
<li><strong>Sipariş bilgileri:</strong> Bu sitede üyelik, form ya da ödeme yoktur. Siparişte girdiğiniz ad, adres, telefon ve e-posta Shopier ödeme sayfasında alınır. Bu bilgileri siparişinizi hazırlamak, kargoya vermek, iade ve şikâyetleri yürütmek ve yasal kayıt yükümlülüklerini yerine getirmek için işleriz. Shopier'in bu bilgileri nasıl işlediği Shopier'in kendi gizlilik politikasında yer alır.</li>
<li><strong>Yazışmalar:</strong> Bize e-posta ya da Instagram üzerinden yazdığınızda adınız, iletişim bilginiz ve mesajınız, sorunuzu yanıtlamak için işlenir.</li>
<li><strong>Teknik kayıtlar:</strong> Site Cloudflare altyapısında barındırılır. Cloudflare, hizmetin güvenliği ve çalışması için IP adresi ve tarayıcı bilgisi gibi teknik kayıtlar tutabilir.</li>
<li><strong>Seçimlerim listesi:</strong> "Seçimlerime ekle" ile seçtiğiniz ürünler yalnızca sizin tarayıcınızda saklanır, bize gönderilmez.</li>
</ul>
<h2>Hukuki sebep ve aktarım</h2><p>Veriler, sözleşmenin kurulması ve ifası, hukuki yükümlülüklerimizin yerine getirilmesi ve meşru menfaatimiz hukuki sebeplerine dayanarak işlenir. Siparişin teslimi için kargo firmasıyla, ödeme ve sipariş yönetimi için Shopier ile ve kanunen yetkili kamu kurumlarıyla paylaşılabilir.</p>
<h2>Haklarınız</h2><p>KVKK'nın 11. maddesi uyarınca verilerinizin işlenip işlenmediğini öğrenme, bilgi isteme, düzeltilmesini, silinmesini ya da yok edilmesini isteme, aktarıldığı kişileri öğrenme, itiraz etme ve zararın giderilmesini isteme haklarına sahipsiniz. Taleplerinizi ${EPOSTA} adresine yazabilirsiniz. Talebiniz en geç 30 gün içinde ücretsiz olarak yanıtlanır.</p>`,
  },
  {
    slug: "cerez-politikasi",
    baslik: "Çerez Politikası",
    ozet: "Sitenin tarayıcınızda sakladığı bilgiler.",
    govde: `<p>Bu site reklam ya da takip çerezi kullanmaz.</p>
<ul>
<li><strong>Seçimlerim listesi:</strong> Seçtiğiniz ürünler tarayıcınızın yerel deposunda (localStorage) "cdl-secimler" adıyla saklanır. Bu bilgi bize gönderilmez. Tarayıcınızın site verilerini silerek kaldırabilirsiniz.</li>
<li><strong>Altyapı:</strong> Sitenin barındırıldığı Cloudflare, güvenlik amacıyla zorunlu teknik çerezler kullanabilir.</li>
<li><strong>Shopier:</strong> Sipariş için Shopier'e geçtiğinizde Shopier'in kendi çerezleri ve politikası geçerlidir.</li>
</ul>`,
  },
  {
    slug: "kullanim-kosullari",
    baslik: "Kullanım Koşulları",
    ozet: "Siteyi kullanırken geçerli koşullar.",
    govde: `<ul>
<li>Bu site ${esc(site.brand)} ürünlerini tanıtır. Satış ve ödeme ${MAGAZA} üzerinden yapılır. Siparişlerde <a href="../mesafeli-satis-sozlesmesi/">Mesafeli Satış Sözleşmesi</a> geçerlidir.</li>
<li>Ürün bilgileri ve fiyatlar Shopier mağazasıyla aynı tutulur. Aralarında fark olursa Shopier ödeme sayfasında siparişi onaylamadan önce gösterilen fiyat esas alınır.</li>
<li>Sitedeki fotoğraflar, metinler, logo ve tasarım ${esc(site.brand)}'ya aittir. İzin alınmadan kopyalanamaz ya da ticari amaçla kullanılamaz.</li>
<li>IQOS, Philip Morris Products S.A.'nın tescilli markasıdır. Sitede yalnızca ürünlerin uyumlu olduğu cihazları belirtmek için anılır. ${esc(site.brand)} bağımsız bir aksesuar markasıdır.</li>
<li>Bu koşullar güncellenebilir. Güncel metin her zaman bu sayfadadır.</li>
</ul>`,
  },
];
