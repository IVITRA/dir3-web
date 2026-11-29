import type { Lang } from "./i18n";

export interface ScamAlert {
  id: string;
  title: string;
  channel: string;
  severityLevel: "high" | "medium";
  severity: string;
  summary: string;
  signs: string[];
  action: string;
  lessonSlug: string;
}

const alertsFr: ScamAlert[] = [
  {
    id: "delivery-fee",
    title: "« Colis bloqué » demandant des frais de livraison",
    channel: "SMS ou WhatsApp",
    severityLevel: "high",
    severity: "Élevé",
    summary:
      "Un message prétend qu'un colis attend une petite somme pour être livré, avec un lien de paiement visant à dérober votre carte bancaire.",
    signs: [
      "Lien qui ne correspond pas au domaine officiel du transporteur.",
      "Demande d'un petit paiement pour « confirmer l'adresse ».",
      "Expéditeur inconnu ou numéro étranger inhabituel.",
    ],
    action:
      "N'ouvrez pas le lien. Ouvrez l'application officielle du transporteur et suivez votre colis avec son numéro officiel.",
    lessonSlug: "read-the-domain",
  },
  {
    id: "fake-job",
    title: "Offre d'emploi à distance très rémunératrice",
    channel: "Instagram / Telegram / WhatsApp",
    severityLevel: "high",
    severity: "Élevé",
    summary:
      "Proposition de tâches simples payées rapidement, suivie d'une demande de « frais de formation » ou de réception de virements suspects.",
    signs: [
      "Échanges menés hors des plateformes de recrutement officielles.",
      "Demande de paiement préalable ou de RIB avant tout contrat.",
      "Promesses de gains quotidiens garantis sans entretien.",
    ],
    action:
      "Ne payez rien et ne partagez aucun document. Vérifiez l'entreprise sur son site officiel et signalez le compte.",
    lessonSlug: "secure-account",
  },
  {
    id: "account-closure",
    title: "« Votre compte sera suspendu sous 24 h »",
    channel: "E-mail ou SMS",
    severityLevel: "high",
    severity: "Élevé",
    summary:
      "Message imitant une banque ou un service connu qui invoque une activité suspecte et pousse à se connecter via un lien piégé.",
    signs: [
      "Ton menaçant et sentiment d'urgence immédiate.",
      "Nom de marque placé dans un sous-domaine alors que le vrai domaine diffère.",
      "Demande de mot de passe ou de code de vérification.",
    ],
    action:
      "Ne cliquez pas sur le lien. Accédez directement au site ou à l'application officielle par vous-même.",
    lessonSlug: "otp",
  },
  {
    id: "free-gaming",
    title: "Recharges de jeu ou abonnements gratuits",
    channel: "TikTok / Discord",
    severityLevel: "medium",
    severity: "Moyen",
    summary:
      "Un compte promet des crédits gratuits ou un objet rare en échange d'une connexion sur un site externe, puis dérobe le compte.",
    signs: [
      "Demande des identifiants du compte de jeu sur un site tiers.",
      "Adresse web étrangère à l'éditeur du jeu.",
      "Compte récent ou incohérent.",
    ],
    action:
      "N'entrez jamais vos identifiants hors de la plateforme officielle et activez la double authentification.",
    lessonSlug: "secure-account",
  },
  {
    id: "friend-otp",
    title: "Un proche demande votre code de vérification",
    channel: "WhatsApp / Snapchat",
    severityLevel: "high",
    severity: "Élevé",
    summary:
      "Le compte piraté d'un ami écrit : « Envoie-moi le code que tu viens de recevoir par erreur ». Ce code sert à prendre le contrôle de votre compte.",
    signs: [
      "Demande inhabituelle venant d'un contact connu.",
      "Insistance pour obtenir une réponse immédiate.",
      "Demande de code chiffré ou de capture d'écran.",
    ],
    action:
      "Ne transmettez jamais le code. Appelez la personne de vive voix pour vérifier.",
    lessonSlug: "otp",
  },
  {
    id: "fake-store",
    title: "Boutique en ligne aux prix anormalement bas",
    channel: "Publicité sponsorisée ou lien en bio",
    severityLevel: "medium",
    severity: "Moyen",
    summary:
      "Un site récent propose des produits populaires avec de très fortes remises, encaisse le paiement puis disparaît.",
    signs: [
      "Nom de domaine très récent ou suspect.",
      "Absence de mentions légales ou de politique de retour claire.",
      "Paiement demandé uniquement par virement direct.",
    ],
    action:
      "Analysez le lien sur Bouclier, vérifiez les avis indépendants et privilégiez les moyens de paiement offrant une protection acheteur.",
    lessonSlug: "read-the-domain",
  },
  {
    id: "remote-support",
    title: "Faux support technique demandant un contrôle à distance",
    channel: "Appel téléphonique ou message",
    severityLevel: "high",
    severity: "Élevé",
    summary:
      "Un interlocuteur se fait passer pour un technicien ou un conseiller et demande d'installer un outil de prise en main à distance.",
    signs: [
      "Appel entrant non sollicité.",
      "Demande d'installer AnyDesk, TeamViewer ou équivalent.",
      "Demande d'ouvrir votre application bancaire pendant l'appel.",
    ],
    action:
      "Raccrochez immédiatement, n'installez aucun outil de contrôle à distance et contactez l'organisme officiel.",
    lessonSlug: "otp",
  },
];

const alertsAr: ScamAlert[] = [
  {
    id: "delivery-fee",
    title: "«شحنتك معلّقة» وتطلب رسوم توصيل",
    channel: "رسالة نصية أو واتساب",
    severityLevel: "high",
    severity: "مرتفع",
    summary:
      "رسالة تقول إن طلبك وصل لكنه يحتاج رسومًا بسيطة، مع رابط دفع. الهدف سرقة بيانات البطاقة أو سحب مبالغ متكررة.",
    signs: [
      "رابط لا يطابق نطاق شركة التوصيل الرسمي.",
      "طلب دفع صغير «لتأكيد العنوان».",
      "رقم مرسل غير معروف أو مرسل دولي.",
    ],
    action:
      "لا تفتح الرابط. افتح تطبيق شركة التوصيل الرسمي وتتبّع الشحنة برقم الطلب من هناك.",
    lessonSlug: "read-the-domain",
  },
  {
    id: "fake-job",
    title: "وظيفة عن بُعد براتب غير واقعي",
    channel: "إنستغرام / تيليجرام / واتساب",
    severityLevel: "high",
    severity: "مرتفع",
    summary:
      "عرض عمل بدوام جزئي بمهام بسيطة وربح سريع، ثم يُطلب منك دفع «رسوم تدريب» أو استلام تحويلات لحسابك.",
    signs: [
      "التواصل يتم خارج المنصات الرسمية.",
      "طلب دفع مسبق أو بيانات بنكية قبل أي عقد.",
      "وعود بربح يومي مضمون بدون مقابلة.",
    ],
    action:
      "لا تدفع ولا تشارك بياناتك. تحقق من الشركة عبر موقعها الرسمي وقنواتها الموثقة، وأبلغ عن الحساب.",
    lessonSlug: "secure-account",
  },
  {
    id: "account-closure",
    title: "«حسابك سيُغلق خلال 24 ساعة»",
    channel: "بريد إلكتروني أو رسالة نصية",
    severityLevel: "high",
    severity: "مرتفع",
    summary:
      "رسالة رسمية المظهر من بنك أو منصة تدّعي وجود نشاط مشبوه وتطلب تسجيل الدخول عبر رابط لإيقاف الإغلاق.",
    signs: [
      "لغة تهديد واستعجال.",
      "رابط يبدأ باسم الجهة لكن النطاق الحقيقي مختلف.",
      "طلب رمز تحقق أو كلمة مرور.",
    ],
    action:
      "لا تضغط الرابط. افتح التطبيق الرسمي بنفسك، أو اكتب النطاق يدويًا. الجهات الموثوقة لا تطلب OTP.",
    lessonSlug: "otp",
  },
  {
    id: "free-gaming",
    title: "شحن ألعاب أو اشتراك مجاني",
    channel: "تيك توك / ديسكورد",
    severityLevel: "medium",
    severity: "متوسط",
    summary:
      "حساب يعد بشحن مجاني أو ميزة نادرة مقابل تسجيل الدخول بحسابك عبر رابط خارجي، ثم يستولي على الحساب.",
    signs: [
      "طلب بيانات دخول حساب اللعبة.",
      "رابط خارجي غير تابع للعبة.",
      "حساب حديث أو غير موثوق.",
    ],
    action:
      "لا تدخل بيانات حسابك في أي موقع خارجي. فعّل التحقق بخطوتين في حساب اللعبة، وأبلغ عن الحساب.",
    lessonSlug: "secure-account",
  },
  {
    id: "friend-otp",
    title: "صديقك يطلب رمز التحقق",
    channel: "واتساب / سناب شات",
    severityLevel: "high",
    severity: "مرتفع",
    summary:
      "حساب صديق مخترق يرسل: «أرسل لي الرمز الذي وصلك بالخطأ». بمجرد إرساله، يُسرق حسابك أنت أيضًا.",
    signs: [
      "طلب غير معتاد من شخص تعرفه.",
      "إلحاح وسرعة في الرد.",
      "طلب صورة شاشة أو رمز مكوّن من أرقام.",
    ],
    action:
      "لا ترسل الرمز. اتصل بصديقك صوتيًا للتأكد. إذا أرسلته، غيّر كلمة المرور وأخرج الجلسات فورًا.",
    lessonSlug: "otp",
  },
  {
    id: "fake-store",
    title: "متجر إلكتروني بأسعار لا تُصدّق",
    channel: "إعلان ممول أو رابط في بايو",
    severityLevel: "medium",
    severity: "متوسط",
    summary:
      "متجر جديد يبيع منتجات مشهورة بخصم كبير، ويطلب الدفع بتحويل بنكي أو بطاقة، ثم يختفي.",
    signs: [
      "نطاق جديد أو غريب.",
      "لا توجد سياسة استرجاع أو بيانات تواصل واضحة.",
      "الدفع بتحويل شخصي فقط.",
    ],
    action:
      "افحص الرابط في دِرع، وابحث عن تقييمات مستقلة للمتجر، واستخدم وسيلة دفع توفر حماية للمشتري.",
    lessonSlug: "read-the-domain",
  },
  {
    id: "remote-support",
    title: "«دعم فني» يطلب تثبيت تطبيق تحكم",
    channel: "مكالمة هاتفية أو رسالة",
    severityLevel: "high",
    severity: "مرتفع",
    summary:
      "شخص يدّعي أنه من الدعم الفني لبنك أو شركة، ويطلب تثبيت تطبيق تحكم عن بُعد أو قراءة رمز تحقق.",
    signs: [
      "اتصال غير متوقع.",
      "طلب تثبيت تطبيق مثل AnyDesk أو TeamViewer.",
      "طلب فتح تطبيق البنك أثناء المكالمة.",
    ],
    action:
      "أغلق المكالمة فورًا، لا تثبّت أي تطبيق تحكم، وتواصل مع الجهة عبر قناتها الرسمية.",
    lessonSlug: "otp",
  },
];

export const scamAlerts = alertsFr;

export function getScamAlerts(lang: Lang): ScamAlert[] {
  return lang === "ar" ? alertsAr : alertsFr;
}
