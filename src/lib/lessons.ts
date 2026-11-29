import type { Lang } from "./i18n";

export interface LessonSection {
  heading: string;
  body: string[];
  tips?: string[];
}

export interface Lesson {
  slug: string;
  title: string;
  summary: string;
  duration: string;
  level: string;
  icon: "link" | "key" | "message";
  accent: "brand" | "coral" | "sand";
  sections: LessonSection[];
  quiz: {
    question: string;
    url?: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

const lessonsFr: Lesson[] = [
  {
    slug: "read-the-domain",
    title: "Lire le vrai domaine avant de cliquer",
    summary:
      "La compétence essentielle : repérer où se termine le vrai nom de domaine et démasquer les sous-domaines trompeurs.",
    duration: "Lecture courte",
    level: "Essentiel",
    icon: "link",
    accent: "brand",
    sections: [
      {
        heading: "Commencez par la fin du domaine",
        body: [
          "Dans une adresse web, l'identité réelle se trouve juste avant le premier « / » : les deux derniers segments (nom + extension). Dans https://www.example.com/login, le vrai domaine est example.com. Tout ce qui se trouve avant n'est qu'un sous-domaine contrôlé par le propriétaire.",
          "Piège fréquent : example.com.verify-login.xyz — ici, le vrai domaine est verify-login.xyz, et non example.com. Le mot example.com au début sert uniquement à rassurer au premier coup d'œil.",
        ],
        tips: [
          "Repérez le premier « / » après https:// et lisez juste à sa gauche.",
          "Tout ce qui suit le « / » est un chemin de page et ne prouve jamais l'identité du site.",
        ],
      },
      {
        heading: "Signaux qui doivent alerter",
        body: [
          "Des extensions peu coûteuses comme .xyz, .top ou .click apparaissent souvent dans les campagnes d'hameçonnage. Elles ne sont pas toutes malveillantes, mais méritent une vérification.",
          "Un « @ » avant le domaine masque la vraie destination : https://example.com@evil.xyz ouvre en réalité evil.xyz.",
          "L'accumulation de tirets, de chiffres ou de mots comme verify, login ou secure dans le nom de domaine lui-même est un signal d'alerte classique.",
        ],
      },
      {
        heading: "La règle d'or",
        body: [
          "Ne vous connectez jamais depuis un lien reçu par message. Ouvrez l'application officielle ou saisissez l'adresse vous-même dans le navigateur.",
        ],
        tips: [
          "Enregistrez les sites officiels de vos services importants dans vos favoris.",
          "Analysez tout lien douteux avec Bouclier avant de l'ouvrir.",
        ],
      },
    ],
    quiz: {
      question: "Quel est le véritable nom de domaine dans ce lien ?",
      url: "https://example.com.secure-login.top/verify",
      options: [
        "example.com",
        "secure-login.top",
        "verify.top",
        "example.com.secure-login.top",
      ],
      correctIndex: 1,
      explanation:
        "Le vrai domaine est secure-login.top. Tout ce qui précède est un sous-domaine librement configurable ; example.com n'est qu'un leurre visuel.",
    },
  },
  {
    slug: "otp",
    title: "Ne partagez jamais votre code de vérification",
    summary:
      "L'arnaque la plus rapide : un interlocuteur se fait passer pour votre banque ou un service et réclame votre code OTP sous pression.",
    duration: "Lecture courte",
    level: "Essentiel",
    icon: "key",
    accent: "coral",
    sections: [
      {
        heading: "Pourquoi veulent-ils ce code ?",
        body: [
          "Un code à usage unique (OTP) est la clé d'accès à votre compte ou de validation d'un paiement. Lorsqu'une personne vous le demande, elle cherche à entrer dans votre compte à votre place.",
          "Scénario classique : un appel ou message alarmant prétend « bloquer une opération suspecte » et vous demande le code reçu par SMS. L'urgence fait partie de l'attaque.",
        ],
      },
      {
        heading: "Comment réagir si on vous le demande ?",
        body: [
          "Raccrochez ou fermez la discussion immédiatement, sans chercher à argumenter.",
          "Ouvrez vous-même votre application bancaire officielle ou appelez le numéro imprimé au dos de votre carte.",
          "Si vous avez déjà communiqué le code : changez votre mot de passe sans attendre, déconnectez les autres appareils et contactez votre banque.",
        ],
        tips: [
          "Aucun conseiller légitime n'a besoin de votre code OTP par téléphone ou message.",
          "Ne partagez jamais de capture d'écran affichant un code reçu.",
        ],
      },
      {
        heading: "La règle de la pause",
        body: [
          "Urgence artificielle + demande de code ou d'argent + canal non officiel = stop immédiat. La précipitation profite à l'attaquant.",
        ],
      },
    ],
    quiz: {
      question:
        "Une personne prétend appeler de votre banque et demande le code reçu par SMS pour annuler une fraude. Que faites-vous ?",
      options: [
        "Je lui donne le code puisqu'elle appelle de la banque",
        "Je raccroche et j'appelle la banque via son numéro officiel",
        "Je lui envoie seulement une capture d'écran du SMS",
        "Je lui demande d'attendre et je partage le code avec un proche",
      ],
      correctIndex: 1,
      explanation:
        "Une banque ne demande jamais votre code OTP. Raccrochez et utilisez uniquement le numéro officiel au dos de votre carte ou sur le site officiel.",
    },
  },
  {
    slug: "secure-account",
    title: "Renforcer son compte en 5 réflexes",
    summary:
      "Même face à un lien piégé, un compte bien protégé résiste beaucoup mieux. Cinq réglages simples à appliquer dès aujourd'hui.",
    duration: "Guide pratique",
    level: "Intermédiaire",
    icon: "message",
    accent: "sand",
    sections: [
      {
        heading: "1) Un mot de passe long et unique",
        body: [
          "Utilisez une phrase de passe d'au moins quatre mots et ne la réutilisez jamais sur deux sites. Un gestionnaire de mots de passe vous évite d'avoir à tout retenir.",
        ],
      },
      {
        heading: "2) Double authentification (au-delà du SMS)",
        body: [
          "Activez la double authentification sur chaque compte important. Une application d'authentification ou une clé d'accès (Passkey) offre une protection plus solide que le SMS.",
        ],
      },
      {
        heading: "3) Maintenir appareil et applications à jour",
        body: [
          "De nombreuses attaques exploitent des failles déjà corrigées par les éditeurs. Installer les mises à jour ferme ces portes d'entrée.",
        ],
      },
      {
        heading: "4) Contrôler les sessions actives",
        body: [
          "Vérifiez régulièrement les appareils connectés dans les paramètres de sécurité et déconnectez tout appareil inconnu.",
        ],
        tips: [
          "Vérifiez aussi l'adresse e-mail et le numéro de récupération associés.",
          "Ne réutilisez jamais le mot de passe de votre boîte mail ailleurs.",
        ],
      },
      {
        heading: "5) Savoir réagir sans céder au chantage",
        body: [
          "En cas d'intrusion : changez les mots de passe depuis un appareil sain, révoquez les sessions et signalez l'incident via les canaux officiels. Ne payez jamais une rançon.",
        ],
      },
    ],
    quiz: {
      question: "Quelle combinaison offre la protection la plus solide pour un compte ?",
      options: [
        "Un mot de passe court et facile à retenir",
        "Le même mot de passe sur tous les sites",
        "Une phrase secrète unique + une application d'authentification",
        "Uniquement le code par SMS",
      ],
      correctIndex: 2,
      explanation:
        "Un mot de passe unique empêche l'effet domino entre sites, et une application d'authentification résiste mieux à l'interception qu'un simple SMS.",
    },
  },
];

const lessonsAr: Lesson[] = [
  {
    slug: "read-the-domain",
    title: "اقرأ النطاق قبل أن تضغط",
    summary:
      "أهم مهارة في الأمان الرقمي: تعرف أين ينتهي اسم النطاق الحقيقي وتميّز النطاقات الفرعية المخادعة.",
    duration: "قراءة سريعة",
    level: "أساسي",
    icon: "link",
    accent: "brand",
    sections: [
      {
        heading: "ابدأ من نهاية النطاق",
        body: [
          "أي رابط يتكوّن من أجزاء. الجزء الذي يحدد الوجهة الحقيقية هو النطاق: آخر اسمين قبل أول شرطة مائلة مباشرة. في الرابط https://www.example.com/login، النطاق الحقيقي هو example.com، وكل ما قبله نطاق فرعي يتحكم به مالك النطاق.",
          "المخادعة الشائعة: example.com.verify-login.xyz — هنا النطاق الحقيقي هو verify-login.xyz وليس example.com. اسم example.com مجرد نص في بداية الرابط يبدو مطمئنًا.",
        ],
        tips: [
          "ابحث عن أول «/» بعد https:// واقرأ ما قبله مباشرة.",
          "كل ما بعد «/» مجرد مسار صفحة ولا يدل أبدًا على ملكية الموقع.",
        ],
      },
      {
        heading: "علامات تستدعي التوقف",
        body: [
          "امتدادات مثل .xyz و.top و.click رخيصة وسهلة الشراء، وتكثر في حملات التصيّد. ليست كلها خبيثة، لكنها تستحق تحققًا إضافيًا.",
          "الروابط التي تحتوي @ قبل النطاق تخفي الوجهة الحقيقية: https://example.com@evil.xyz يفتح evil.xyz فعلًا.",
          "أرقام أو شرطات كثيرة أو كلمات مثل verify وlogin وsecure داخل اسم النطاق نفسه علامة خطر واضحة.",
        ],
      },
      {
        heading: "القاعدة الذهبية",
        body: [
          "لا تصل إلى حسابك من رابط وصلك. افتح التطبيق الرسمي أو اكتب النطاق بنفسك. الطريق الآمن هو الطريق الذي تبدأه أنت.",
        ],
        tips: [
          "احفظ النطاقات الرسمية للجهات التي تتعامل معها في مفضّلتك.",
          "استخدم دِرع لفحص أي رابط قبل فتحه، واقرأ الأدلة بنفسك.",
        ],
      },
    ],
    quiz: {
      question: "ما النطاق الحقيقي في هذا الرابط؟",
      url: "https://example.com.secure-login.top/verify",
      options: [
        "example.com",
        "secure-login.top",
        "verify.top",
        "example.com.secure-login.top",
      ],
      correctIndex: 1,
      explanation:
        "النطاق الحقيقي هو secure-login.top. كل ما قبله نطاق فرعي يمكن لأي شخص إعداده، واسم example.com مجرد خدعة بصرية.",
    },
  },
  {
    slug: "otp",
    title: "رمز التحقق لا يُشارك… أبدًا",
    summary:
      "أسرع عملية احتيال: شخص ينتحل صفة البنك أو الشركة ويطلب رمز التحقق تحت ضغط الاستعجال.",
    duration: "قراءة سريعة",
    level: "أساسي",
    icon: "key",
    accent: "coral",
    sections: [
      {
        heading: "لماذا يريدون الرمز؟",
        body: [
          "رمز التحقق (OTP) هو المفتاح الثاني لحسابك. عندما يطلبه شخص، فهو لا يطلب معلومة — بل يطلب الدخول إلى حسابك. الجهات الرسمية لا تطلب الرمز أبدًا.",
          "السيناريو الشائع: مكالمة أو رسالة تقول «تم رصد عملية مشبوهة، أرسل الرمز لإلغائها». الضغط النفسي جزء من الهجوم.",
        ],
      },
      {
        heading: "ماذا تفعل لو طُلب منك الرمز؟",
        body: [
          "أغلق المحادثة أو المكالمة فورًا دون جدال.",
          "افتح التطبيق الرسمي بنفسك أو اتصل بالرقم الرسمي المطبوع على بطاقتك.",
          "إذا أدخلت الرمز بالفعل: غيّر كلمة المرور الآن، وأخرج كل الجلسات، واتصل بالبنك على رقمه الرسمي.",
        ],
        tips: [
          "لا يوجد موظف بنك موثوق يطلب OTP.",
          "لا تشارك صورة الشاشة التي تظهر فيها الرموز.",
        ],
      },
      {
        heading: "قاعدة التمهّل",
        body: [
          "أي طلب عاجل + طلب بيانات أو رمز + قناة غير رسمية = توقف. العجلة هي سلاح المهاجم، والهدوء هو درعك.",
        ],
      },
    ],
    quiz: {
      question:
        "اتصل بك شخص يقول إنه من البنك ويطلب رمز التحقق لإلغاء عملية احتيال. ما التصرف الصحيح؟",
      options: [
        "أعطيه الرمز لأنه من البنك",
        "أغلق المكالمة وأتصل بالبنك على رقمه الرسمي",
        "أرسل له صورة من الرسالة فقط",
        "أخبره أن ينتظر ثم أشارك الرمز مع صديق",
      ],
      correctIndex: 1,
      explanation:
        "البنك لا يطلب رمز التحقق. أغلق المكالمة واتصل بالرقم الرسمي الموجود على بطاقتك أو موقع البنك.",
    },
  },
  {
    slug: "secure-account",
    title: "حصّن حسابك في 5 خطوات",
    summary:
      "حتى لو وصل رابط خبيث، الحساب المحصّن يصعب اختراقه. خمس خطوات عملية تنفّذها على هاتفك.",
    duration: "دليل عملي",
    level: "متوسط",
    icon: "message",
    accent: "sand",
    sections: [
      {
        heading: "1) كلمة مرور طويلة وفريدة",
        body: [
          "استخدم عبارة مرور من 4 كلمات على الأقل، ولا تعِد استخدامها في أكثر من موقع. مدير كلمات المرور يحل المشكلة بسهولة.",
        ],
      },
      {
        heading: "2) التحقق بخطوتين — ليس عبر SMS فقط",
        body: [
          "فعّل التحقق بخطوتين في كل حساب مهم. تطبيقات المصادقة أو مفاتيح المرور (Passkeys) أقوى من الرسائل النصية.",
        ],
      },
      {
        heading: "3) حدّث جهازك وتطبيقاتك",
        body: [
          "معظم الاختراقات تستغل ثغرات قديمة تم إصلاحها. التحديثات تسد هذه الثغرات فورًا.",
        ],
      },
      {
        heading: "4) راجع الأجهزة والجلسات",
        body: [
          "افتح إعدادات الأمان في حساباتك، وأخرج أي جهاز لا تعرفه. فعّل تنبيهات تسجيل الدخول.",
        ],
        tips: [
          "راجع البريد الاحتياطي ورقم الهاتف المرتبط بحسابك.",
          "لا تستخدم نفس كلمة المرور في البريد والبنك.",
        ],
      },
      {
        heading: "5) خطتك لو حدث الاختراق",
        body: [
          "غيّر كلمة المرور من جهاز موثوق، وأخرج الجلسات الأخرى، وفعّل التحقق بخطوتين، ثم أبلغ الجهة الرسمية. لا تدفع أي فدية.",
        ],
      },
    ],
    quiz: {
      question: "أي خيار يعتبر أقوى لحماية حسابك؟",
      options: [
        "كلمة مرور قصيرة وسهلة التذكر",
        "نفس كلمة المرور في كل المواقع",
        "عبارة مرور فريدة + تطبيق مصادقة",
        "الاعتماد على رمز SMS فقط",
      ],
      correctIndex: 2,
      explanation:
        "عبارة المرور الفريدة تمنع تسرب بقية حساباتك، وتطبيق المصادقة أقوى من الرسائل النصية التي قد تُعترض.",
    },
  },
];

export const lessons = lessonsFr;

export function getLessons(lang: Lang): Lesson[] {
  return lang === "ar" ? lessonsAr : lessonsFr;
}

export function getLesson(slug: string, lang: Lang = "fr"): Lesson | undefined {
  return getLessons(lang).find((lesson) => lesson.slug === slug);
}
