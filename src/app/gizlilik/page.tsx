import type { Metadata } from "next";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Gizlilik Politikası", "Privacy Policy") };
}

interface Term {
  term: string;
  text: string;
  /** Şirketin kendi gizlilik politikası */
  href?: string;
}

interface Section {
  id: string;
  title: string;
  /** Sırayla: paragraf, madde işaretli liste ya da başlıklı açıklamalar */
  blocks: Array<string | { list: string[] } | { terms: Term[] }>;
}

function Block({ block }: { block: Section["blocks"][number] }) {
  if (typeof block === "string") return <p>{block}</p>;
  if ("list" in block) {
    return (
      <ul className="list-disc space-y-1.5 pl-5">
        {block.list.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  return (
    <dl className="space-y-3 border-l-2 border-line pl-4">
      {block.terms.map((item) => (
        <div key={item.term}>
          <dt className="font-bold">
            {item.href ? (
              <a href={item.href} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-terracotta-deep">
                {item.term}
              </a>
            ) : (
              item.term
            )}
          </dt>
          <dd>{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}

// Herkese açık gizlilik politikası; Google ile girişin yayında kalması için de gerekli. Uygulamanın
// gerçekte yaptığını anlatır: ne saklandığı, nereye gittiği ya da ne kadar tutulduğu değişirse
// metni ve "Son güncelleme" tarihini de değiştir. Metin 6. ve 8. maddelere numarayla atıf yapar;
// maddelerin sırası değişirse atıfları da düzelt.
export default async function PrivacyPage() {
  const t = await getT();
  const sections: Section[] = [
    {
      id: "kapsam",
      title: t("Amaç ve kapsam", "Purpose and scope"),
      blocks: [
        t(
          "Bu Gizlilik Politikası (“Politika”), Haber Var uygulaması ve internet sitesi (“Hizmet”) aracılığıyla kişisel verilerin nasıl işlendiğini açıklar. Politika; Hizmet'e üye olan kullanıcıları, bir gruba davet edilen kişileri ve internet sitesini ziyaret edenleri kapsar.",
          "This Privacy Policy (the “Policy”) explains how personal data is processed through the Haber Var application and website (the “Service”). It applies to registered users, to people invited to a group and to visitors of the website.",
        ),
        t(
          "Politika hazırlanırken 6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) ile Avrupa Birliği'nde bulunan kullanıcılar bakımından 2016/679 sayılı Genel Veri Koruma Tüzüğü (“GDPR”) dikkate alınmıştır.",
          "The Policy takes into account Turkish Personal Data Protection Law No. 6698 (“KVKK”) and, for users in the European Union, the General Data Protection Regulation (EU) 2016/679 (“GDPR”).",
        ),
      ],
    },
    {
      id: "veri-sorumlusu",
      title: t("Veri sorumlusu", "Data controller"),
      blocks: [
        t(
          "Veri sorumlusu, Hizmet'i geliştiren ve işleten gerçek kişidir (“İşletmeci”). Hizmet ücretsizdir, reklam içermez ve ticari bir faaliyet kapsamında sunulmaz.",
          "The data controller is the individual who develops and operates the Service (the “Operator”). The Service is free of charge, carries no advertising and is not offered as part of a commercial activity.",
        ),
        t(
          "Bu Politika'ya ilişkin soru ve talepler, Profil sayfasındaki geri bildirim kutusu aracılığıyla İşletmeci'ye iletilebilir.",
          "Questions and requests concerning this Policy can be sent to the Operator through the feedback box on the Profile page.",
        ),
      ],
    },
    {
      id: "veriler",
      title: t("İşlenen kişisel veriler", "Personal data processed"),
      blocks: [
        t(
          "Kişisel veriler; kullanıcının bunları girmesi, Google ile giriş yapması veya Hizmet'i kullanması sırasında elektronik ortamda ve otomatik yollarla toplanır. İşlenen veriler şunlardır:",
          "Personal data is collected electronically and by automated means when users enter it, sign in with Google or use the Service. The following data is processed:",
        ),
        {
          terms: [
            {
              term: t("Hesap bilgileri", "Account data"),
              text: t(
                "Ad, e-posta adresi, dil tercihi, kayıt ve son giriş tarihi. Şifreyle kayıt olunması hâlinde şifrenin kendisi değil, geri döndürülemeyen özeti saklanır; İşletmeci şifreleri göremez.",
                "Name, email address, language preference, and dates of registration and last sign-in. For accounts with a password, only an irreversible hash is stored, never the password itself; the Operator cannot see passwords.",
              ),
            },
            {
              term: t("Google ile giriş", "Sign-in with Google"),
              text: t(
                "Google'dan yalnızca ad, e-posta adresi ve profil fotoğrafı alınır. Bu bilgiler yalnızca hesabın oluşturulması, profilin gösterilmesi ve bildirimlerin gönderilmesi için kullanılır. Google hesabının şifresine, kişilerine veya dosyalarına erişilmez.",
                "Only the name, email address and profile photo are received from Google. They are used solely to create the account, display the profile and send notifications. The password, contacts and files of the Google account are not accessed.",
              ),
            },
            {
              term: t("Profil ve grup bilgileri", "Profile and group data"),
              text: t(
                "Görünen ad, profil fotoğrafı, üye olunan gruplar, gruptaki rol ve katılım tarihi.",
                "Display name, profile photo, group memberships, role in each group and date of joining.",
              ),
            },
            {
              term: t("Kullanıcı içeriği", "User content"),
              text: t(
                "Yanıtlar, fotoğraflar, videolar, ses kayıtları, anket ve “Kim daha çok?” oyları, önerilen sorular, yorumlar ve tepkiler.",
                "Answers, photos, videos, voice recordings, poll and “Most likely to…” votes, suggested questions, comments and reactions.",
              ),
            },
            {
              term: t("Bildirim verileri", "Notification data"),
              text: t(
                "E-posta tercihleri ve gönderilen bildirimlerin kaydı. Telefon bildirimlerinin açılması hâlinde cihazın bildirim adresi, şifreleme anahtarları ve tarayıcı bilgisi.",
                "Email preferences and a record of notifications sent. If phone notifications are enabled, the device's notification address, encryption keys and browser information.",
              ),
            },
            {
              term: t("Geri bildirimler", "Feedback messages"),
              text: t(
                "Geri bildirim kutusuna yazılan metin ile gönderenin adı ve e-posta adresi. Metin veritabanına kaydedilmez, İşletmeci'ye e-posta ile iletilir. Kötüye kullanımı önlemek için günlük gönderim sayısı kısa süreyle tutulur.",
                "The text entered in the feedback box, with the sender's name and email address. The text is not saved in the database; it is emailed to the Operator. The number of messages sent per day is kept briefly to prevent abuse.",
              ),
            },
            {
              term: t("Teknik veriler", "Technical data"),
              text: t(
                "IP adresi, tarayıcı ve cihaz türü, istek zamanı, oturum ve hata kayıtları. Bu veriler barındırma ve kimlik doğrulama hizmetlerinin çalışması sırasında oluşur.",
                "IP address, browser and device type, time of request, and session and error records. This data is generated by the operation of the hosting and authentication services.",
              ),
            },
          ],
        },
        t(
          "Fotoğraflar yüklenmeden önce kullanıcının cihazında yeniden işlenir ve konum bilgisi dâhil dosyaya gömülü bilgiler silinir. Videolar ve önceden kaydedilmiş ses dosyaları için bu işlem her zaman yapılmaz; bu dosyalar gömülü bilgilerle birlikte yüklenebilir.",
          "Photos are re-encoded on the user's device before upload, which removes embedded information such as location. This is not always the case for videos and pre-recorded audio files, which may be uploaded together with their embedded information.",
        ),
        t(
          "Hizmet; sağlık, din veya siyasi görüş gibi özel nitelikli kişisel verileri talep etmez. Kullanıcıların bu tür bilgilere kendi içeriklerinde yer vermesi kendi takdirlerindedir.",
          "The Service does not request special categories of personal data, such as data on health, religion or political opinions. Whether to include such information in their own content is at the users' discretion.",
        ),
      ],
    },
    {
      id: "amaclar",
      title: t("İşleme amaçları ve hukuki sebepler", "Purposes and legal bases"),
      blocks: [
        t(
          "Kişisel veriler, aşağıdaki amaçlarla ve belirtilen hukuki sebeplere dayanılarak işlenir:",
          "Personal data is processed for the following purposes and on the legal bases indicated:",
        ),
        {
          terms: [
            {
              term: t("Hizmet'in sunulması", "Providing the Service"),
              text: t(
                "Hesabın açılması, oturumun yönetilmesi, grupların işletilmesi ve gazetenin hazırlanması. Hukuki sebep: sözleşmenin kurulması veya ifası (KVKK m. 5/2-c; GDPR m. 6/1-b).",
                "Creating the account, managing the session, running the groups and preparing the newspaper. Legal basis: conclusion or performance of a contract (KVKK Art. 5(2)(c); GDPR Art. 6(1)(b)).",
              ),
            },
            {
              term: t("E-posta bildirimleri", "Email notifications"),
              text: t(
                "Yeni sayı, hatırlatma ve yayım duyurularının gönderilmesi. Hukuki sebep: sözleşmenin ifası ve meşru menfaat (KVKK m. 5/2-c ve f; GDPR m. 6/1-b ve f). Bu bildirimler Profil sayfasından türüne göre ya da tümüyle kapatılabilir.",
                "Sending announcements of new issues, reminders and publication notices. Legal bases: performance of a contract and legitimate interests (KVKK Art. 5(2)(c) and (f); GDPR Art. 6(1)(b) and (f)). These emails can be turned off by type or altogether on the Profile page.",
              ),
            },
            {
              term: t("Telefon bildirimleri", "Phone notifications"),
              text: t(
                "Yalnızca kullanıcının cihazında izin vermesi hâlinde gönderilir. Hukuki sebep: açık rıza (KVKK m. 5/1; GDPR m. 6/1-a). Rıza, bildirimler kapatılarak her zaman geri alınabilir.",
                "Sent only if the user has given permission on their device. Legal basis: explicit consent (KVKK Art. 5(1); GDPR Art. 6(1)(a)). Consent can be withdrawn at any time by turning the notifications off.",
              ),
            },
            {
              term: t("Güvenlik ve süreklilik", "Security and continuity"),
              text: t(
                "Kötüye kullanımın önlenmesi, hataların giderilmesi ve yedekleme. Hukuki sebep: meşru menfaat (KVKK m. 5/2-f; GDPR m. 6/1-f).",
                "Preventing abuse, correcting errors and keeping backups. Legal basis: legitimate interests (KVKK Art. 5(2)(f); GDPR Art. 6(1)(f)).",
              ),
            },
            {
              term: t("Hukuki yükümlülükler", "Legal obligations"),
              text: t(
                "Yetkili makamların hukuka uygun taleplerinin yerine getirilmesi. Hukuki sebep: hukuki yükümlülük (KVKK m. 5/2-ç; GDPR m. 6/1-c).",
                "Complying with lawful requests from competent authorities. Legal basis: legal obligation (KVKK Art. 5(2)(ç); GDPR Art. 6(1)(c)).",
              ),
            },
          ],
        },
        t(
          "Kişisel veriler satılmaz; reklam veya pazarlama amacıyla kullanılmaz.",
          "Personal data is not sold and is not used for advertising or marketing.",
        ),
        t(
          "Üye listesindeki “İnaktif” etiketi, yayımlanan son sayıya katılım durumuna göre otomatik olarak belirlenir ve bildirimlerin metnini etkiler. Etiket bilgilendirme amaçlıdır; kullanıcı hakkında hukuki bir sonuç doğurmaz.",
          "The “Inactive” label in the member list is set automatically according to participation in the last published issue and affects the wording of notifications. The label is informational and has no legal effect on the user.",
        ),
      ],
    },
    {
      id: "erisim",
      title: t("Verilere erişim", "Access to the data"),
      blocks: [
        t(
          "Verilere kimlerin hangi koşullarda erişebildiği aşağıda belirtilmiştir:",
          "The following sets out who can access the data and under which conditions:",
        ),
        {
          terms: [
            {
              term: t("Grup üyeleri", "Group members"),
              text: t(
                "Aynı gruptaki üyeler birbirinin adını, profil fotoğrafını, rolünü, katılım durumunu ve yayımlanan içeriğini görebilir. Ortak bir grubu bulunmayan kullanıcılar bu bilgilere erişemez.",
                "Members of the same group can see one another's name, profile photo, role, participation status and published content. Users who do not share a group cannot access this information.",
              ),
            },
            {
              term: t("Yayın öncesi gizlilik", "Confidentiality before publication"),
              text: t(
                "Yanıtlar ve oylar, sayı yayımlanana kadar grup yöneticileri dâhil diğer üyelere gösterilmez; yalnızca kimlerin katıldığı görülebilir. Bu kural veritabanı düzeyinde uygulanır.",
                "Until the issue is published, answers and votes are not shown to other members, including group admins; only who has taken part is visible. This rule is enforced at database level.",
              ),
            },
            {
              term: t("Oylar", "Votes"),
              text: t(
                "Anketlerde hangi üyenin hangi seçeneği işaretlediği yayından sonra grup üyelerine gösterilir. “Kim daha çok?” sorularında yalnızca toplam oy sayıları gösterilir; kimin kime oy verdiği üyelere açıklanmaz.",
                "In polls, which member chose which option is shown to group members after publication. For “Most likely to…” questions only the vote totals are shown; who voted for whom is not disclosed to members.",
              ),
            },
            {
              term: t("E-posta adresi", "Email address"),
              text: t("E-posta adresleri diğer üyelere gösterilmez.", "Email addresses are not shown to other members."),
            },
            {
              term: t("Davet bağlantısı", "Invitation link"),
              text: t(
                "Geçerli bir davet bağlantısına sahip olan kişiler, gruba katılmadan önce grubun adını, açıklamasını, üye sayısını ve daveti oluşturan kişinin adını görebilir.",
                "Anyone holding a valid invitation link can see the group's name, description, number of members and the name of the person who created the invitation before joining.",
              ),
            },
            {
              term: t("Medya dosyaları", "Media files"),
              text: t(
                "Fotoğraf, video ve ses dosyaları rastgele üretilmiş, tahmin edilmesi güç adreslerde saklanır. Bir dosyanın adresine veya basılı gazetedeki karekoduna sahip olan kişiler, oturum açmadan o dosyayı görüntüleyebilir.",
                "Photo, video and audio files are stored at randomly generated addresses that are hard to guess. Anyone who has a file's address, or its QR code from a printed newspaper, can view that file without signing in.",
              ),
            },
            {
              term: t("Gruptan ayrılma", "Leaving a group"),
              text: t(
                "Gruptan ayrılan bir üyenin önceki sayılardaki içeriği, adı ve profil fotoğrafıyla birlikte grup üyelerine görünmeye devam eder.",
                "The content of a member who has left the group remains visible to its members in past issues, together with that person's name and profile photo.",
              ),
            },
            {
              term: t("İşletmeci", "The Operator"),
              text: t(
                "İşletmeci, altyapının yöneticisi olarak verilere teknik olarak erişebilecek konumdadır. Bu yetki, üyesi olmadığı grupların içeriğini görüntülemek amacıyla kullanılmaz; yalnızca bakım, güvenlik, hata giderme ve hukuki yükümlülükler bakımından zorunlu olduğu ölçüde kullanılır.",
                "As administrator of the infrastructure, the Operator is technically able to access the data. This ability is not used to view the content of groups of which the Operator is not a member; it is used only to the extent necessary for maintenance, security, error correction and legal obligations.",
              ),
            },
          ],
        },
      ],
    },
    {
      id: "saglayicilar",
      title: t("Hizmet sağlayıcılar", "Service providers"),
      blocks: [
        t(
          "Hizmet'in işletilmesinde aşağıdaki şirketlerden yararlanılır. Her şirket, kendi hizmetinin gerektirdiği verileri kendi gizlilik koşulları çerçevesinde işler.",
          "The following companies are used to operate the Service. Each processes the data its own service requires, under its own privacy terms.",
        ),
        {
          terms: [
            {
              term: "Vercel Inc.",
              href: "https://vercel.com/legal/privacy-notice",
              text: t(
                "İnternet sitesinin ve sunucu işlemlerinin barındırılması. Hizmet'e yapılan istekler ve bunlara ilişkin teknik kayıtlar bu altyapıda işlenir.",
                "Hosting of the website and server operations. Requests to the Service and the related technical records are processed on this infrastructure.",
              ),
            },
            {
              term: "Supabase, Inc.",
              href: "https://supabase.com/privacy",
              text: t(
                "Veritabanı ve kimlik doğrulama. Hesap, profil ve grup bilgileri ile medya dosyaları dışındaki kullanıcı içeriği burada saklanır.",
                "Database and authentication. Account, profile and group data, and user content other than media files, are stored here.",
              ),
            },
            {
              term: "Cloudinary Ltd.",
              href: "https://cloudinary.com/privacy",
              text: t(
                "Fotoğraf, video, ses ve profil fotoğrafı dosyalarının saklanması ve sunulması. Dosyalar doğrudan bu şirketin sunucularından yüklendiği için görüntüleyen kişinin IP adresi şirkete iletilir.",
                "Storage and delivery of photo, video, audio and profile photo files. Because files are loaded directly from this company's servers, the IP address of the person viewing them is transmitted to the company.",
              ),
            },
            {
              term: "Google LLC, Google Ireland Limited",
              href: "https://policies.google.com/privacy",
              text: t(
                "Bildirim ve geri bildirim e-postalarının Gmail üzerinden gönderilmesi, Google ile giriş ve 8. maddede açıklanan Google Drive yedeği. Google ile giriş yapanların profil fotoğrafı Google sunucularından yüklenebilir.",
                "Sending notification and feedback emails through Gmail, sign-in with Google, and the Google Drive backup described in Section 8. The profile photo of users who sign in with Google may be loaded from Google's servers.",
              ),
            },
            {
              term: "Cloudflare, Inc.",
              href: "https://www.cloudflare.com/privacypolicy/",
              text: t(
                "Hizmet'e yedek erişim adresi üzerinden bağlanılması hâlinde isteklerin iletilmesi.",
                "Forwarding of requests when the Service is reached through its alternative access address.",
              ),
            },
            {
              term: t(
                "Tarayıcı bildirim hizmetleri (Google, Apple, Mozilla, Microsoft)",
                "Browser notification services (Google, Apple, Mozilla, Microsoft)",
              ),
              text: t(
                "Telefon bildirimlerinin cihaza ulaştırılması. Bildirimlerin içeriği şifreli olarak iletilir ve bu hizmetler tarafından okunamaz.",
                "Delivery of phone notifications to the device. The content of notifications is transmitted in encrypted form and cannot be read by these services.",
              ),
            },
          ],
        },
        t(
          "Kişisel veriler, bu Politika'da belirtilenler ve hukuken yetkili makamlar dışında üçüncü kişilerle paylaşılmaz.",
          "Personal data is not shared with third parties other than those named in this Policy and legally competent authorities.",
        ),
      ],
    },
    {
      id: "yurt-disi",
      title: t("Yurt dışına aktarım", "International transfers"),
      blocks: [
        t(
          "6. maddede sayılan şirketlerin sunucuları, başta Amerika Birleşik Devletleri olmak üzere Türkiye ve Avrupa Ekonomik Alanı dışında bulunabilir. Bu nedenle Hizmet'in kullanılması, kişisel verilerin yurt dışına aktarılmasını gerektirir (KVKK m. 9; GDPR Bölüm V).",
          "The servers of the companies listed in Section 6 may be located outside Türkiye and the European Economic Area, in particular in the United States. Using the Service therefore involves the transfer of personal data abroad (KVKK Art. 9; GDPR Chapter V).",
        ),
        t(
          "Bu aktarımlar, ilgili şirketlerin veri işleme koşullarına ve güvenlik taahhütlerine tabidir. Hizmet'in bu altyapı kullanılmadan sunulması mümkün değildir.",
          "These transfers are subject to the data processing terms and security commitments of the companies concerned. The Service cannot be provided without this infrastructure.",
        ),
      ],
    },
    {
      id: "yedek",
      title: t("Google Drive yedeği", "Google Drive backup"),
      blocks: [
        t(
          "Veri kaybına karşı, yalnızca İşletmeci'nin üyesi olduğu grupların bir yedeği İşletmeci'nin Google Drive hesabında tutulabilir. Diğer grupların verileri bu yedeğe dâhil edilmez.",
          "To guard against data loss, a backup of only those groups of which the Operator is a member may be kept in the Operator's Google Drive account. Data of other groups is not included in this backup.",
        ),
        {
          terms: [
            {
              term: t("Kapsam", "Scope"),
              text: t(
                "İlgili grupların veritabanı kayıtları haftada bir; fotoğraf, video ve ses dosyaları her gün; gazetelerin PDF kopyaları ise yayımlandıklarında yedeklenir.",
                "For these groups, database records are backed up weekly, photo, video and audio files daily, and PDF copies of newspapers upon publication.",
              ),
            },
            {
              term: t("Saklama süresi", "Retention"),
              text: t(
                "Veritabanı yedeği her yenilendiğinde önceki sürümün üzerine yazılır; eski sürümler Google Drive tarafından yaklaşık 30 gün daha tutulur. Medya dosyaları ve PDF kopyaları, İşletmeci tarafından silinene kadar saklanır.",
                "Each new database backup overwrites the previous one; older versions are kept by Google Drive for about 30 more days. Media files and PDF copies are kept until the Operator deletes them.",
              ),
            },
            {
              term: t("Silinen veriler", "Deleted data"),
              text: t(
                "Uygulamadan silinen içeriğin kopyası yedekte kalabilir. Bu kopyaların da silinmesi İşletmeci'den talep edilebilir.",
                "Copies of content deleted from the application may remain in the backup. The Operator can be asked to delete these copies as well.",
              ),
            },
          ],
        },
      ],
    },
    {
      id: "saklama",
      title: t("Saklama süreleri", "Retention periods"),
      blocks: [
        t(
          "Kişisel veriler, işlendikleri amaç için gerekli olan süre boyunca saklanır:",
          "Personal data is kept for as long as necessary for the purpose for which it is processed:",
        ),
        {
          terms: [
            {
              term: t("Hesap ve profil", "Account and profile"),
              text: t("Hesap silinene kadar saklanır.", "Kept until the account is deleted."),
            },
            {
              term: t("Kullanıcı içeriği", "User content"),
              text: t(
                "Hesap, ilgili sayı veya grup silinene kadar saklanır. Yanıtlar ve oylar, sayının süresi dolana kadar değiştirilebilir veya geri alınabilir; yayımlandıktan sonra tek tek silinemez. Yorumlar ve tepkiler her zaman geri alınabilir.",
                "Kept until the account, the issue concerned or the group is deleted. Answers and votes can be changed or withdrawn until the issue's deadline; after publication they cannot be deleted individually. Comments and reactions can be withdrawn at any time.",
              ),
            },
            {
              term: t("Hesabın silinmesi", "Deletion of the account"),
              text: t(
                "Hesap Profil sayfasından silindiğinde profil, yanıtlar, medya dosyaları, oylar, yorumlar ve tepkiler, önceki sayılardakiler dâhil kalıcı olarak silinir. Kullanıcının tek üyesi olduğu gruplar da silinir. Başka üyeleri bulunan bir grubun tek yöneticisi, hesabını silmeden önce başka bir yönetici belirlemelidir.",
                "When an account is deleted on the Profile page, the profile, answers, media files, votes, comments and reactions are permanently deleted, including those in past issues. Groups of which the user is the only member are deleted as well. The sole admin of a group with other members must appoint another admin before deleting the account.",
              ),
            },
            {
              term: t("Bildirim kayıtları", "Notification records"),
              text: t(
                "Cihazın bildirim kaydı; bildirimler kapatıldığında, o cihazda oturum kapatıldığında veya kayıt geçersiz hâle geldiğinde silinir. Gönderim kayıtları, ilgili sayı veya hesapla birlikte silinir.",
                "A device's notification registration is deleted when notifications are turned off, when the user signs out on that device or when the registration becomes invalid. Records of sent notifications are deleted together with the issue or account concerned.",
              ),
            },
            {
              term: t("Geri bildirimler", "Feedback messages"),
              text: t(
                "Talebin değerlendirilmesi için gerekli olduğu sürece İşletmeci'nin e-posta kutusunda saklanır.",
                "Kept in the Operator's mailbox for as long as needed to handle the request.",
              ),
            },
            {
              term: t("Teknik veriler", "Technical data"),
              text: t(
                "Hizmet sağlayıcıların kendi belirledikleri süreler boyunca saklanır.",
                "Kept for the periods set by the service providers.",
              ),
            },
          ],
        },
      ],
    },
    {
      id: "cerezler",
      title: t("Çerezler ve yerel depolama", "Cookies and local storage"),
      blocks: [
        t(
          "Hizmet yalnızca oturum ve tercihler için gerekli çerezleri kullanır. Reklam, analiz veya izleme amaçlı çerez kullanılmaz.",
          "The Service uses only the cookies needed for the session and for preferences. No advertising, analytics or tracking cookies are used.",
        ),
        {
          terms: [
            {
              term: "sb-…-auth-token",
              text: t(
                "Oturumun açık tutulması. Oturum kapatılana kadar, en fazla 400 gün.",
                "Keeps the user signed in. Until sign-out, for at most 400 days.",
              ),
            },
            {
              term: "hv-locale",
              text: t("Dil tercihi. Bir yıl.", "Language preference. One year."),
            },
            {
              term: "hv-mode",
              text: t("Açık veya karanlık görünüm tercihi. Bir yıl.", "Light or dark appearance preference. One year."),
            },
            {
              term: t("Tarayıcı depolaması", "Browser storage"),
              text: t(
                "Kapatılan öneri kartlarının 30 gün boyunca yeniden gösterilmemesi ve bağlantı kesildiğinde görüntülenen sayfa. Bu bilgiler yalnızca cihazda tutulur.",
                "Keeps dismissed suggestion cards hidden for 30 days and holds the page shown when there is no connection. This information stays on the device.",
              ),
            },
          ],
        },
      ],
    },
    {
      id: "guvenlik",
      title: t("Veri güvenliği", "Data security"),
      blocks: [
        t(
          "Kişisel verilerin korunması için alınan başlıca önlemler şunlardır:",
          "The main measures taken to protect personal data are:",
        ),
        {
          list: [
            t(
              "Hizmet ile kullanıcı arasındaki iletişim şifrelenir (HTTPS).",
              "Communication between the Service and the user is encrypted (HTTPS).",
            ),
            t(
              "Erişim kuralları veritabanındaki her tabloda ayrı ayrı uygulanır; kullanıcılar yalnızca üyesi oldukları grupların verilerine ulaşabilir.",
              "Access rules are enforced on every table of the database; users can reach only the data of groups they belong to.",
            ),
            t(
              "Yönetim anahtarları yalnızca sunucuda tutulur ve tarayıcıya gönderilmez.",
              "Administrative keys are kept only on the server and are not sent to the browser.",
            ),
            t(
              "Kullanıcılar, Profil sayfasından tüm cihazlardaki oturumlarını kapatabilir.",
              "Users can sign out of all their devices on the Profile page.",
            ),
          ],
        },
        t(
          "Hiçbir sistem mutlak güvenlik sağlayamaz. Kişisel verileri etkileyen bir ihlal hâlinde, ilgili kişilere ve yetkili makamlara mevzuatın öngördüğü bildirimler yapılır (KVKK m. 12; GDPR m. 33-34).",
          "No system can guarantee absolute security. In the event of a breach affecting personal data, the notifications required by law are made to the persons concerned and to the competent authorities (KVKK Art. 12; GDPR Arts. 33-34).",
        ),
      ],
    },
    {
      id: "haklar",
      title: t("İlgili kişinin hakları", "Rights of the data subject"),
      blocks: [
        t(
          "KVKK'nın 11. maddesi uyarınca ilgili kişi, İşletmeci'ye başvurarak aşağıdaki haklarını kullanabilir:",
          "Under Article 11 of the KVKK, the data subject may apply to the Operator to exercise the following rights:",
        ),
        {
          list: [
            t(
              "Kendisiyle ilgili kişisel veri işlenip işlenmediğini öğrenme ve işlenmişse bilgi talep etme",
              "To learn whether personal data concerning them is processed and, if so, to request information about it",
            ),
            t(
              "Verilerin işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme",
              "To learn the purpose of the processing and whether the data is used accordingly",
            ),
            t(
              "Verilerin yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme",
              "To know the third parties in Türkiye or abroad to whom the data is transferred",
            ),
            t(
              "Eksik veya yanlış işlenen verilerin düzeltilmesini isteme",
              "To request the correction of incomplete or inaccurate data",
            ),
            t(
              "Kanunda öngörülen şartlar çerçevesinde verilerin silinmesini veya yok edilmesini isteme",
              "To request the erasure or destruction of the data under the conditions laid down by law",
            ),
            t(
              "Düzeltme ve silme işlemlerinin, verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme",
              "To request that corrections and erasures be notified to the third parties to whom the data was transferred",
            ),
            t(
              "Verilerin yalnızca otomatik sistemlerle analiz edilmesi sonucunda aleyhine bir sonuç doğmasına itiraz etme",
              "To object to an adverse outcome resulting from analysis of the data solely by automated systems",
            ),
            t(
              "Verilerin kanuna aykırı işlenmesi nedeniyle uğradığı zararın giderilmesini talep etme",
              "To claim compensation for damage caused by unlawful processing of the data",
            ),
          ],
        },
        t(
          "GDPR kapsamındaki kullanıcılar ayrıca işlemenin kısıtlanmasını isteme, verilerini yapılandırılmış ve yaygın kullanılan bir biçimde alma, meşru menfaate dayanan işlemeye itiraz etme ve verdikleri rızayı geri alma haklarına sahiptir (GDPR m. 7 ve 15-22).",
          "Users covered by the GDPR also have the right to request restriction of processing, to receive their data in a structured, commonly used format, to object to processing based on legitimate interests and to withdraw consent they have given (GDPR Arts. 7 and 15-22).",
        ),
        t(
          "Ad, profil fotoğrafı ve bildirim tercihleri Profil sayfasından değiştirilebilir; hesap aynı sayfadan silinebilir. Diğer talepler geri bildirim kutusu aracılığıyla iletilir ve en geç otuz gün içinde ücretsiz olarak sonuçlandırılır (KVKK m. 13).",
          "The name, profile photo and notification preferences can be changed on the Profile page, where the account can also be deleted. Other requests are submitted through the feedback box and are resolved free of charge within thirty days at the latest (KVKK Art. 13).",
        ),
        t(
          "Başvurunun reddedilmesi, verilen cevabın yetersiz bulunması veya süresinde cevap verilmemesi hâlinde Türkiye'de Kişisel Verileri Koruma Kurulu'na (KVKK m. 14), Avrupa Birliği'nde ise ikamet edilen ülkenin veri koruma otoritesine (GDPR m. 77) şikâyette bulunulabilir.",
          "If a request is refused, answered inadequately or not answered in time, a complaint may be lodged in Türkiye with the Personal Data Protection Board (KVKK Art. 14) and in the European Union with the data protection authority of the country of residence (GDPR Art. 77).",
        ),
        t(
          "Hizmet'e üye olmayan ancak paylaşılan içerikte adı veya görüntüsü yer alan kişiler de bu haklara sahiptir.",
          "People who are not users of the Service but whose name or image appears in shared content have the same rights.",
        ),
      ],
    },
    {
      id: "degisiklikler",
      title: t("Politika değişiklikleri", "Changes to the Policy"),
      blocks: [
        t(
          "Politika, Hizmet'te veya mevzuatta meydana gelen değişikliklere göre güncellenebilir. Güncel metin bu sayfada yayımlanır ve yayımlandığı tarihte yürürlüğe girer.",
          "The Policy may be updated to reflect changes in the Service or in the law. The current text is published on this page and takes effect on the date of publication.",
        ),
      ],
    },
  ];

  return (
    <div className="flex-1">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" aria-label="Haber Var">
          <Logo />
        </Link>
        <LanguageSwitcher />
      </header>
      <Container size="sm" className="space-y-8 pb-16 leading-relaxed break-words">
        <div className="space-y-2">
          <h1 className="text-4xl font-semibold">{t("Gizlilik Politikası", "Privacy Policy")}</h1>
          <p className="text-sm text-ink-soft">{t("Son güncelleme: 31 Aralık 2026", "Last updated: 31 December 2026")}</p>
        </div>
        <nav aria-labelledby="icindekiler" className="rounded-2xl border border-line bg-paper p-5">
          <p id="icindekiler" className="font-bold">
            {t("İçindekiler", "Contents")}
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="underline underline-offset-2 hover:text-terracotta-deep">
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        {sections.map((section, i) => (
          <section key={section.id} id={section.id} className="space-y-3">
            <h2 className="text-xl font-bold">
              {i + 1}. {section.title}
            </h2>
            {section.blocks.map((block, j) => (
              <Block key={j} block={block} />
            ))}
          </section>
        ))}
      </Container>
    </div>
  );
}
