import type { Lang } from "../i18n";
import {
  getCategoryLabel,
  type ScanReason,
  type ScanResponse,
  type ScanSource,
} from "./types";

function translateAge(text: string): string {
  return text
    .replace(/أقل من يوم/g, "moins d'un jour")
    .replace(/(\d+)\s+يومًا/g, "$1 j")
    .replace(/(\d+)\s+شهرًا/g, "$1 mois")
    .replace(/(\d+)\s+سنة/g, "$1 an(s)");
}

function hasArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function extractDomainAge(text: string): string {
  const match = text.match(/عمر النطاق\s+(.+?)(?:\s+فقط)?(?:[.،]|$)/);
  return match ? translateAge(match[1].trim()) : "";
}

function frenchFallbackForCategory(category: ScanReason["category"]): string {
  switch (category) {
    case "threat":
      return "Une source de menace signale ce domaine ou ce lien comme dangereux.";
    case "identity":
      return "Le lien ou le domaine présente une anomalie d'identité ou d'usurpation.";
    case "infrastructure":
      return "Le domaine présente un signal d'infrastructure à risque.";
    case "content":
      return "La page présente un contenu ou un formulaire à risque.";
    case "transport":
      return "La connexion ou les en-têtes de sécurité présentent une faiblesse.";
    case "combo":
      return "Plusieurs signaux à risque se combinent.";
    default:
      return "Un signal de risque a été détecté.";
  }
}

function translateReasonText(reason: ScanReason): string {
  const { code, text } = reason;

  if (code.startsWith("threat_")) {
    const idx = text.indexOf(":");
    const detail = idx >= 0 ? translateSourceDetail(text.slice(idx + 1).trim()) : text;
    const prefix = idx >= 0 ? translateSourceLabel("", text.slice(0, idx).trim()) : "";
    return prefix ? `${prefix} : ${detail}` : detail;
  }

  switch (code) {
    case "brand_typosquat":
      return "Le nom de domaine ressemble visuellement à la marque revendiquée avec une légère altération (typosquatting).";
    case "brand_compound":
      return "Le nom de l'entité revendiquée est imbriqué dans un nom de domaine plus long qui ne lui appartient pas.";
    case "brand_mismatch_form":
    case "brand_mismatch":
      if (text.includes("بيانات حساس") || text.includes("نموذج بيانات")) {
        return "La page revendique une identité qui ne correspond pas au domaine, tout en demandant des données sensibles.";
      }
      return "Le nom affiché sur la page diffère du domaine (possible nom commercial distinct ou usurpation).";
    case "brand_lookalike": {
      const brand = text.match(/«([^»]+)»/)?.[1] ?? "";
      const official = text.match(/\(([^)]+)\)/)?.[1] ?? "";
      return `Le nom de domaine évoque la marque « ${brand} » sans être son domaine officiel${
        official ? ` (${official})` : ""
      } — usurpation probable.`;
    }
    case "userinfo":
    case "url_userinfo":
      return "Le lien contient « @ » ou des identifiants avant le nom de domaine, une technique utilisée pour masquer la vraie destination.";
    case "nested_domain": {
      const m = text.match(/\(([^)]+)\).*?الحقيقي\s+([^\s؛]+)/);
      if (m) {
        return `Le nom d'hôte contient un autre domaine (${m[1]}) avant le vrai domaine ${m[2]} — schéma d'usurpation courant.`;
      }
      return "Le nom d'hôte imbrique un autre nom de domaine avant le véritable domaine cible.";
    }
    case "embedded_domain_path":
    case "embedded_path_domain": {
      const m = text.match(/\(([^)]+)\).*?هو\s+([^\s؛،]+)\./);
      if (m) {
        return `Le chemin du lien inclut un autre domaine (${m[1]}) alors que le domaine réel est ${m[2]}.`;
      }
      return "Le chemin du lien contient un autre nom de domaine que la destination réelle.";
    }
    case "bidi_control":
    case "unicode_bidi":
      return "Le nom de domaine contient des caractères de contrôle directionnel (RTL/LTR) permettant de masquer l'extension réelle.";
    case "mixed_script":
    case "unicode_mixed_scripts":
      return "Le nom de domaine mélange plusieurs alphabets dans le même mot (attaque homographe visuelle).";
    case "zero_width":
    case "unicode_invisible":
      return "Le nom de domaine contient des caractères invisibles de largeur nulle.";
    case "unusual_port": {
      const m = text.match(/\(([^)]+)\)/);
      return `Le lien utilise un port inhabituel (${m?.[1] ?? "non standard"}) au lieu des ports web 80/443.`;
    }
    case "ip_literal":
    case "ip_host":
      return "Le lien utilise directement une adresse IP au lieu d'un nom de domaine, ce qui est rare pour les sites officiels.";
    case "many_subdomains":
    case "deep_subdomains":
      return "Le nom d'hôte comporte un nombre élevé de sous-domaines imbriqués.";
    case "many_hyphens":
      return "Le nom de domaine contient de nombreux tirets, fréquent dans les domaines d'hameçonnage.";
    case "digits_in_domain":
      return "Le nom de domaine contient des chiffres.";
    case "very_long_url":
      return "L'URL est très longue, ce qui peut servir à dissimuler la véritable destination.";
    case "long_url":
      return "L'URL est plus longue que la moyenne.";
    case "credential_path":
      return "Le chemin du lien contient des mots-clés typiques de pages de connexion ou de vérification.";
    case "nxdomain":
      return "Le domaine ne se résout pas actuellement via DNS (inexistant, supprimé ou pas encore actif).";
    case "no_address":
    case "no_dns_ip":
      return "Aucune adresse IP trouvée pour ce domaine via DNS.";
    case "domain_age_14":
    case "age_very_new": {
      const age = extractDomainAge(text);
      return age
        ? `Domaine très récent (${age}) : l'un des signaux les plus forts des sites temporaires.`
        : "Domaine très récent : l'un des signaux les plus forts des sites temporaires.";
    }
    case "domain_age_30":
    case "age_new": {
      const age = extractDomainAge(text);
      return age
        ? `Domaine récent (${age}) : prudence accrue.`
        : "Domaine récent : prudence accrue.";
    }
    case "domain_age_90":
    case "age_recent": {
      const age = extractDomainAge(text);
      return age
        ? `Domaine encore récent (${age}).`
        : "Domaine encore récent.";
    }
    case "domain_age_180":
    case "age_under_year": {
      const age = extractDomainAge(text);
      return age ? `Domaine jeune (${age}).` : "Domaine jeune.";
    }
    case "domain_age_365":
    case "age_1_2y": {
      const age = extractDomainAge(text);
      return age
        ? `Domaine âgé de moins d'un an (${age}).`
        : "Domaine âgé de moins d'un an.";
    }
    case "no_history":
    case "no_archive":
      return "Aucun historique d'archivage web connu pour ce domaine ; il peut être récent ou inutilisé auparavant.";
    case "reregistered": {
      const m = text.match(/\(([^)]+)\)/);
      return `L'enregistrement actuel est bien plus récent que la première archive (${m ? translateAge(m[1]) : "récent"}) : le domaine a peut-être changé de propriétaire.`;
    }
    case "domain_expired":
      return "La date d'expiration du domaine est dépassée.";
    case "domain_expiring":
    case "domain_expiring_soon": {
      const m = text.match(/خلال\s+(\d+)/);
      return `L'enregistrement du domaine expire dans ${m?.[1] ?? "peu de"} jours.`;
    }
    case "domain_hold":
    case "rdap_hold": {
      const m = text.match(/\(([^)]+)\)/);
      return `Statut de registre critique ou suspendu (${m?.[1] ?? "hold"}).`;
    }
    case "no_mail_auth":
      return "Le domaine demande des données sensibles sans configuration e-mail ou authentification SPF/DMARC.";
    case "no_https":
    case "plain_http":
      return "La page finale est servie en HTTP non chiffré.";
    case "private_redirect":
      return "Le site renvoie le visiteur vers une adresse locale ou privée au lieu d'afficher la page — comportement typique pour masquer le contenu aux analyseurs.";
    case "tls_error": {
      const idx = text.indexOf(":");
      const detail = idx >= 0 ? text.slice(idx + 1).trim() : "";
      const translated = translateTlsError(detail);
      return detail
        ? `Échec de validation du certificat TLS : ${
            hasArabic(translated) ? "erreur inconnue" : translated
          }`
        : "Échec de validation du certificat TLS.";
    }
    case "insecure_cookies": {
      const m = text.match(/^(\d+)/);
      return `${m?.[1] ?? "Plusieurs"} cookie(s) sans attribut Secure.`;
    }
    case "weak_headers": {
      const m = text.match(/([A-F])\)/);
      return `En-têtes de sécurité HTTP faibles (note ${m?.[1] ?? "D/F"}).`;
    }
    case "moderate_headers":
    case "medium_headers":
      return "En-têtes de sécurité HTTP moyens (note C).";
    case "cross_origin_password": {
      const m = text.match(/\(([^)]+)\)/);
      const target =
        m?.[1] === "وجهة أخرى" ? "une autre destination" : m?.[1] ?? "externe";
      return `Le formulaire de mot de passe envoie les données vers une destination hors du domaine (${target}).`;
    }
    case "password_form":
      return "La page contient un formulaire de saisie de mot de passe.";
    case "insecure_password_form":
    case "http_password_form":
      return "Le formulaire de mot de passe transmet les données sur une connexion non chiffrée.";
    case "cross_origin_email":
      return "Un formulaire d'adresse e-mail envoie les données vers un autre domaine.";
    case "card_form":
      return "La page demande des données de carte bancaire (numéro ou CVV).";
    case "seed_form":
      return "La page demande une phrase de récupération de portefeuille ou une clé privée — aucun site légitime ne doit l'exiger.";
    case "otp_form":
      return "La page demande un code de vérification (OTP) ou code de sécurité.";
    case "arabic_pressure":
      return "La page emploie une formulation de pression typique de l'hameçonnage en arabe (compte suspendu, action urgente).";
    case "hidden_iframe":
    case "hidden_iframes": {
      const m = text.match(/^(\d+)/);
      return `${m?.[1] ?? "Un ou plusieurs"} cadre(s) intégré(s) caché(s) (iframe) dans la page.`;
    }
    case "obfuscated_js": {
      const m = text.match(/\(([^)]+)\)/);
      const techniques = m?.[1]?.replace(/،/g, ", ") ?? "obfuscation";
      return `Code JavaScript obfusqué détecté sur la page (${techniques}).`;
    }
    case "waf_challenge":
      return "Le site a répondu par un défi de sécurité (WAF) ; la page réelle n'a pas pu être vérifiée.";
    case "meta_refresh_cross":
      return "La page redirige automatiquement vers un autre domaine via meta refresh.";
    case "js_redirect_cross":
      return "La page redirige vers un autre domaine via JavaScript.";
    case "download_links":
    case "executable_downloads": {
      const m = text.match(/تعرض\s+(\d+)/);
      return `La page propose ${m?.[1] ?? "un ou plusieurs"} fichier(s) exécutable(s) ou archive(s) à télécharger.`;
    }
    case "parked":
    case "parked_domain":
      return "La page ressemble à un domaine en parking ou proposé à la vente.";
    case "under_construction":
      return "La page semble en cours de construction.";
    case "canonical_mismatch": {
      const m = text.match(/\(([^)]+)\)/);
      return `Le lien canonique (canonical) pointe vers un autre domaine (${m?.[1] ?? "externe"}).`;
    }
    case "no_trust_pages":
    case "missing_trust_pages":
      return "La page demande des données sensibles sans pages À propos, Confidentialité ou Contact.";
    case "cloaking_password": {
      const translated = translateCloakingDetail(text);
      return translated && !hasArabic(translated)
        ? translated
        : "Le site affiche un formulaire de mot de passe différent selon le visiteur (cloaking).";
    }
    case "cloaking_bot_only":
    case "cloaking_evasive":
      return "Le site bloque le visiteur ordinaire mais autorise le robot d'indexation (comportement de cloaking).";
    case "cloaking_title":
      return "Le titre de la page change selon l'identité du visiteur (cloaking).";
    case "cloaking_content": {
      const translated = translateCloakingDetail(text);
      return translated && !hasArabic(translated)
        ? translated
        : "Le contenu varie fortement selon l'identité du visiteur.";
    }
    case "cloaking_blocked":
    case "bot_blocked_with_form":
      return "Le site bloque le robot d'exploration tout en affichant un formulaire de saisie à l'utilisateur.";
    case "combo_nested_credentials":
    case "combo_nested_sensitive":
      return "Combinaison critique : domaine enregistré imbriqué dans le nom d'hôte + formulaire de données sensibles (usurpation composite).";
    case "combo_bidi_credentials":
    case "combo_bidi_sensitive":
      return "Combinaison critique : caractères de contrôle directionnel + formulaire de données sensibles (dissimulation volontaire de la destination).";
    case "combo_mixed_credentials":
    case "combo_homograph_sensitive":
      return "Combinaison : mélange d'alphabets dans le domaine + formulaire de données sensibles (usurpation visuelle).";
    case "combo_cloaking_credentials":
    case "combo_cloaking_sensitive":
      return "Combinaison critique : contenu masqué selon le visiteur + formulaire de données sensibles.";
    case "combo_brand_password":
      return "Combinaison : nom d'organisme incompatible avec le domaine + formulaire de mot de passe.";
    case "combo_lookalike_password": {
      const brand = text.match(/«([^»]+)»/)?.[1] ?? "";
      return `Combinaison : domaine évoquant la marque « ${brand} » + formulaire de mot de passe.`;
    }
    case "combo_new_credentials":
    case "combo_new_sensitive":
      return "Combinaison : domaine très récent + formulaire de données sensibles.";
    case "combo_hosting_new_credentials":
    case "combo_hosting_new_sensitive":
      return "Combinaison : hébergement cloud + domaine récent + formulaire de données.";
    case "combo_parked_credentials":
    case "combo_parked_sensitive":
      return "Combinaison : page en parking ou à vendre + formulaire de données.";
    case "critical_override": {
      const idx = text.indexOf(":");
      const rawReason = idx >= 0 ? text.slice(idx + 1).trim() : text;
      const translated = translateCriticalReason(rawReason);
      return hasArabic(translated)
        ? "Règle critique : un signal de risque majeur a été détecté."
        : `Règle critique : ${translated}`;
    }
    default:
      if (!hasArabic(text)) return text;
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          `[dir3] Missing French translation for scan reason code: ${code}`,
        );
      }
      return frenchFallbackForCategory(reason.category);
  }
}

function translateCriticalReason(reason: string): string {
  const lookalike = reason.match(
    /^نطاق يوحي بعلامة «(.+?)» مع نموذج كلمة مرور\.$/,
  );
  if (lookalike) {
    return `Domaine évoquant la marque « ${lookalike[1]} » avec formulaire de mot de passe.`;
  }

  const map: Record<string, string> = {
    "مصدر تهديد موثوق يصنّف النطاق أو الرابط كخطر.":
      "Une source de menace fiable classe ce domaine ou lien comme dangereux.",
    "شهادة TLS غير سليمة أو فشل مصافحة آمن.":
      "Certificat TLS invalide ou échec de négociation sécurisée.",
    "نموذج كلمة المرور يرسل البيانات خارج النطاق.":
      "Le formulaire de mot de passe envoie les données hors du domaine.",
    "طلب عبارة استرداد المحفظة أو المفتاح الخاص.":
      "Demande de phrase de récupération de portefeuille ou clé privée.",
    "طلب بيانات بطاقة وكلمة مرور معًا.":
      "Demande simultanée de carte bancaire et de mot de passe.",
    "اسم جهة لا يطابق النطاق مع طلب بيانات حساسة.":
      "Identité affichée incompatible avec le domaine et collecte de données sensibles.",
    "نموذج كلمة مرور يُرسل عبر اتصال غير مشفّر.":
      "Formulaire de mot de passe transmis sur connexion non chiffrée.",
    "نطاق مدسوس داخل اسم المضيف مع نموذج كلمة مرور.":
      "Domaine imbriqué dans le nom d'hôte avec formulaire de mot de passe.",
    "محارف تحكم باتجاه النص مع نموذج بيانات.":
      "Caractères de contrôle directionnel avec formulaire sensible.",
    "تمويه نموذج كلمة المرور حسب هوية الزائر.":
      "Dissimulation (cloaking) du formulaire de mot de passe selon le visiteur.",
    "الرابط يحتوي على @ أو بيانات دخول قبل اسم النطاق، وهي حيلة لإخفاء الوجهة الحقيقية.":
      "Le lien contient « @ » ou des identifiants avant le nom de domaine, une technique utilisée pour masquer la vraie destination.",
    "اسم النطاق يحتوي على محارف تحكم باتجاه النص (RTL/LTR)، وهي طريقة لإخفاء الامتداد الحقيقي.":
      "Le nom de domaine contient des caractères de contrôle directionnel (RTL/LTR) permettant de masquer l'extension réelle.",
    "اسم النطاق يخلط أبجديات مختلفة داخل الكلمة نفسها، وهو أسلوب انتحال بصري (homograph).":
      "Le nom de domaine mélange plusieurs alphabets dans le même mot (attaque homographe visuelle).",
    "الرابط يستخدم عنوان IP بدل اسم نطاق، وهو نادر في المواقع الرسمية.":
      "Le lien utilise directement une adresse IP au lieu d'un nom de domaine.",
    "اسم النطاق يشبه اسم الجهة التي تعرّف بها الصفحة مع اختلاف بسيط (تشابه بصري).":
      "Le nom de domaine ressemble à la marque revendiquée avec une légère altération (typosquatting).",
    "اسم الجهة التي تعرّف بها الصفحة مدسوس داخل نطاق أطول غير مطابق.":
      "Le nom de l'entité revendiquée est imbriqué dans un nom de domaine plus long qui ne lui appartient pas.",
    "الصفحة تعرّف نفسها بجهة لا يطابق اسمها النطاق، ومعها نموذج بيانات حساس.":
      "La page revendique une identité qui ne correspond pas au domaine, tout en demandant des données sensibles.",
  };
  return map[reason] ?? reason;
}

function translateTrustReason(reason: string): string {
  if (reason.startsWith("عمر النطاق يتجاوز 10 سنوات")) {
    const m = reason.match(/\(([^)]+)\)/);
    return `Domaine ancien de plus de 10 ans (${m ? translateAge(m[1]) : "> 10 ans"}).`;
  }
  if (reason.startsWith("عمر النطاق يتجاوز 5 سنوات")) {
    const m = reason.match(/\(([^)]+)\)/);
    return `Domaine ancien de plus de 5 ans (${m ? translateAge(m[1]) : "> 5 ans"}).`;
  }
  if (reason.startsWith("عمر النطاق يتجاوز سنتين")) {
    const m = reason.match(/\(([^)]+)\)/);
    return `Domaine actif depuis plus de 2 ans (${m ? translateAge(m[1]) : "> 2 ans"}).`;
  }
  if (reason === "النطاق يدعم DNSSEC.") return "Le domaine prend en charge DNSSEC.";
  if (reason === "النطاق يطبّق SPF وDMARC للبريد.") {
    return "Le domaine applique SPF et DMARC pour la messagerie.";
  }
  if (reason.startsWith("تاريخ شهادات TLS يمتد")) {
    const m = reason.match(/يمتد\s+([^.]+)/);
    return `Historique de certificats TLS sur ${m ? translateAge(m[1]) : "longue durée"}.`;
  }
  if (reason.startsWith("شهادة TLS سليمة وترويسات حماية بتقدير")) {
    const grade = reason.match(/بتقدير\s+([A-F][+]?)/)?.[1] ?? "A";
    return `Certificat TLS valide et en-têtes de sécurité notés ${grade}.`;
  }
  if (reason === "Google Safe Browsing لا يعرف محتوى غير آمن على النطاق.") {
    return "Aucun contenu dangereux connu dans Google Safe Browsing.";
  }
  if (reason === "لا تقارير تهديد حديثة في OTX.") {
    return "Aucun signalement récent de menace dans AlienVault OTX.";
  }
  return hasArabic(reason) ? "Signal de confiance." : reason;
}

function translateAction(action: string): string {
  const exact: Record<string, string> = {
    "لا تفتح الرابط ولا تدخل أي بيانات.":
      "N'ouvrez pas ce lien et ne saisissez aucune information.",
    "إذا أدخلت بياناتك، غيّر كلمة المرور وفعّل التحقق بخطوتين فورًا، وراقب حسابك البنكي.":
      "Si vous avez déjà saisi des données, changez votre mot de passe, activez la double authentification et surveillez vos comptes.",
    "أبلغ الجهة الرسمية التي ينتحلها الموقع، ولا تعِد إرسال الرابط للآخرين.":
      "Signalez l'usurpation à l'organisme officiel concerné et ne transférez pas ce lien.",
    "لا تفتح الرابط قبل التحقق من الجهة عبر قناتها الرسمية.":
      "N'ouvrez pas ce lien avant de vérifier auprès de l'organisme via son canal officiel.",
    "افتح الموقع الرسمي بنفسك من تطبيق الجهة أو محرك البحث، لا من الرابط.":
      "Ouvrez le site officiel par vous-même (application officielle ou favoris), jamais depuis le lien reçu.",
    "لا تشارك رمز التحقق أو بيانات البطاقة أو عبارة الاسترداد.":
      "Ne partagez jamais de code OTP, de données de carte bancaire ou de phrase de récupération.",
    "تأكد أن النطاق هو النطاق الرسمي للجهة قبل إدخال أي بيانات.":
      "Vérifiez que le domaine correspond bien au domaine officiel avant toute saisie.",
    "افتح الموقع من تطبيق الجهة أو من رابط حفظته بنفسك.":
      "Accédez au service via son application officielle ou un lien que vous avez enregistré vous-même.",
    "فعّل التحقق بخطوتين لحساباتك المهمة.":
      "Activez la double authentification sur vos comptes importants.",
    "الموقع يحجب الفحص الآلي؛ النتيجة غير حاسمة، تعامل مع الرابط بحذر.":
      "Le site bloque l'inspection automatique ; le résultat n'est pas concluant, restez prudent.",
    "لم نستطع التحقق بالكامل؛ لا تعتمد على النتيجة وحدها.":
      "La vérification est incomplète : ne vous fiez pas uniquement à ce résultat.",
    "لا تفتح الرابط إذا وصل بطلب بيانات أو دفع أو رمز تحقق.":
      "N'ouvrez pas le lien s'il accompagne une demande de données, de paiement ou de code OTP.",
    "جرّب لاحقًا أو تواصل مع الجهة عبر قناتها الرسمية.":
      "Réessayez plus tard ou contactez l'organisme via son canal officiel.",
    "لا تدخل عبارة الاسترداد أو المفتاح الخاص في أي موقع؛ لا جهة شرعية تطلبها.":
      "N'entrez jamais votre phrase de récupération ou clé privée sur un site web.",
    "لا تدخل بيانات البطاقة؛ استخدم تطبيق البنك أو صفحته الرسمية.":
      "Ne saisissez pas votre carte bancaire ; passez par l'application ou le site officiel de votre banque.",
    "لا تشارك رمز التحقق (OTP) مع أي شخص أو موقع.":
      "Ne communiquez jamais un code de vérification (OTP).",
    "الموقع يعرض محتوى مختلفًا للزوار والزوار الآليين؛ هذا سلوك تمويه.":
      "Le site affiche un contenu différent selon le visiteur et les robots d'indexation (cloaking).",
    "الصفحة تبدو نطاقًا معروضًا للبيع أو غير مستخدم؛ لا تدخل بيانات.":
      "Cette page ressemble à un domaine en parking ou à vendre ; ne saisissez aucune donnée.",
    "تذكّر: غياب المؤشرات لا يعني ضمان الأمان بنسبة 100%.":
      "Rappel : l'absence d'alerte détectée ne garantit jamais une sécurité absolue.",
  };

  if (exact[action]) return exact[action];

  const lookalikeMatch = action.match(
    /^النطاق يوحي بعلامة «(.+?)» وليس نطاقها الرسمي \((.+?)\)؛/,
  );
  if (lookalikeMatch) {
    return `Le domaine évoque la marque « ${lookalikeMatch[1]} » et n'est pas son domaine officiel (${lookalikeMatch[2]}) ; saisissez l'adresse officielle vous-même.`;
  }

  const nestedMatch = action.match(/^تذكّر:\s*النطاق الحقيقي هو\s+([^\s،]+)،/);
  if (nestedMatch) {
    return `Rappel : le véritable domaine est ${nestedMatch[1]} ; tout ce qui précède n'est qu'un sous-domaine.`;
  }
  return hasArabic(action)
    ? "Consultez les recommandations de sécurité et évitez de saisir des données."
    : action;
}

function translateNote(note: string): string {
  const exact: Record<string, string> = {
    "تعذّر استعلام DNS؛ قد تكون الثقة أقل.":
      "La requête DNS a échoué ; le niveau de confiance peut être réduit.",
    "لا يوفر امتداد النطاق سجل RDAP؛ استخدمنا أرشيف الويب وشواهد أخرى لعمر النطاق.":
      "Cette extension ne fournit pas de registre RDAP ; l'ancienneté repose sur les archives web et les certificats.",
    "حد طلبات شفافية الشهادات مؤقتًا؛ قد تكون الثقة أقل.":
      "Limite temporaire atteinte sur le journal de transparence des certificats.",
    "تعذّر إكمال فتح الصفحة بسبب شهادة TLS غير سليمة؛ الحكم مبني على الشهادة والبنية والمصادر العامة.":
      "Impossible d'ouvrir la page en raison d'un certificat TLS invalide ; l'analyse s'appuie sur le certificat, la structure et les sources publiques.",
    "الموقع لا يدعم HTTPS ولم نتمكن من فتح نسخة HTTP؛ الحكم مبني على البنية والمصادر العامة.":
      "Le site ne prend pas en charge HTTPS et la version HTTP n'a pas pu être ouverte.",
    "تعذّر فتح الصفحة حيًا؛ الحكم مبني على البنية والمصادر العامة فقط.":
      "Impossible d'ouvrir la page en direct ; le verdict repose sur la structure et les sources publiques.",
    "الموقع رد برمز حماية (قد يمنع الفحص الآلي)؛ لم نتمكن من تحليل المحتوى كاملًا.":
      "Le site a renvoyé un code de protection bloquant l'inspection automatique ; le contenu n'a pas pu être entièrement analysé.",
    "الصفحة ظهرت كتحدٍّ أمني (WAF) وليست المحتوى الفعلي.":
      "La réponse obtenue correspond à un écran de protection (WAF) et non au contenu réel.",
    "عمر النطاق مبني على أول أرشفة في Wayback لأن سجل RDAP غير متاح لهذا الامتداد.":
      "L'ancienneté du domaine est estimée via la première archive Wayback faute de RDAP pour cette extension.",
    "تاريخ التسجيل الحالي أحدث من أقدم أرشفة؛ قد يكون النطاق تغيّر مالكه بعد انتهاء صلاحيته.":
      "L'enregistrement actuel est plus récent que la plus ancienne archive ; le domaine a pu changer de propriétaire.",
    "الموقع يحجب زاحف Googlebot؛ قد يكون ذلك حماية مشروعة أو تمويهًا.":
      "Le site bloque l'exploration Googlebot (protection légitime ou tentative de cloaking).",
    "لم نخزّن الرابط كاملًا؛ أعيدت لك بصمة SHA-256 فقط، وسجلّ الفحص يبقى في متصفحك.":
      "L'URL complète n'est pas stockée ; seule son empreinte SHA-256 est renvoyée et l'historique reste dans votre navigateur.",
    "النتيجة تعني غياب مؤشرات خطر في الأدلة المتاحة، وليست ضمانًا للأمان.":
      "Aucun indicateur de risque relevé dans les sources disponibles, sans garantie absolue.",
    "تعذّر استعلام Google Safe Browsing الآن؛ قد تكون الثقة أقل.":
      "Google Safe Browsing n'a pas pu être interrogé pour le moment.",
    "تعذّر استعلام OTX الآن؛ قد تكون الثقة أقل.":
      "AlienVault OTX n'a pas pu être interrogé pour le moment.",
  };

  if (exact[note]) return exact[note];

  const redirectMatch = note.match(/\(([^)]+)\)/);
  if (note.startsWith("الرابط يحوّل إلى نطاق آخر") && redirectMatch) {
    return `Le lien redirige vers un autre domaine (${redirectMatch[1]}) ; le domaine d'origine et la destination finale ont été analysés.`;
  }
  const nestedMatch = note.match(/النطاق الحقيقي هو\s+([^\s،]+)،\s*و([^\s]+)\s+مجرد/);
  if (nestedMatch) {
    return `Le domaine réel est ${nestedMatch[1]} ; ${nestedMatch[2]} n'est qu'un sous-domaine et non le propriétaire du site.`;
  }
  return hasArabic(note)
    ? "Information complémentaire indisponible en français."
    : note;
}

function translateCloakingDetail(detail: string | undefined): string | undefined {
  if (!detail) return detail;
  const exact: Record<string, string> = {
    "لا فرق": "Aucune différence",
    "وجهة غير صالحة": "Destination invalide",
    "وجهة غير مسموحة للفحص": "Destination non autorisée pour l'analyse",
    "زاحف Googlebot يُحوَّل إلى نطاق مختلف عن الزائر العادي.":
      "Googlebot est redirigé vers un domaine différent du visiteur normal.",
    "زاحف Googlebot يُحوَّل إلى مسار مختلف عن الزائر العادي.":
      "Googlebot est redirigé vers un chemin différent du visiteur normal.",
    "الموقع يحجب زاحف Googlebot.": "Le site bloque le robot Googlebot.",
    "تعذّر فحص نسخة الزاحف.": "Impossible de vérifier la vue robot.",
    "الموقع يسمح للزاحف ويمنع الطلب العادي.":
      "Le site autorise le robot d'indexation mais bloque la visite normale.",
    "استجابة الزاحف ليست صفحة HTML.": "La réponse vue par le robot n'est pas une page HTML.",
    "استجابة الزاحف فارغة.": "Réponse vide pour le robot.",
    "المحتوى مطابق تقريبًا.": "Contenu pratiquement identique.",
    "الزاحف لا يرى نموذج كلمة المرور الذي يراه المستخدم.":
      "Le robot ne voit pas le formulaire de mot de passe affiché à l'utilisateur.",
    "الزاحف يرى نموذج كلمة مرور لا يراه المستخدم العادي.":
      "Le robot voit un formulaire de mot de passe invisible pour l'utilisateur.",
    "روابط التنزيل تختلف حسب هوية الزاحف.":
      "Les liens de téléchargement diffèrent selon le visiteur.",
    "الإطارات المخفية تختلف حسب هوية الزاحف.":
      "Les iframes cachées varient selon l'identité du visiteur.",
    "المحتوى يختلف بشكل كبير حسب هوية الزاحف، مع وجود نموذج بيانات.":
      "Le contenu diffère fortement selon le visiteur, en présence d'un formulaire.",
    "العنوان والمحتوى يختلفان حسب هوية الزاحف، مع وجود نموذج بيانات.":
      "Le titre et le contenu diffèrent selon le visiteur, avec un formulaire présent.",
    "اختلاف محتوى غير حاسم؛ قد يكون عرضًا ديناميكيًا وليس تمويهًا.":
      "Différence non concluante (probable rendu dynamique légitime).",
  };
  if (exact[detail]) return exact[detail];
  if (detail.startsWith("استجابة الزاحف: HTTP")) {
    return detail.replace("استجابة الزاحف:", "Réponse robot :");
  }
  return detail;
}

function translateCloakingDetailForDisplay(
  detail: string | undefined,
): string | undefined {
  const translated = translateCloakingDetail(detail);
  return translated && hasArabic(translated)
    ? "Détail de comparaison indisponible en français."
    : translated;
}

function translateTlsError(error: string): string {
  const exact: Record<string, string> = {
    "فشل اتصال HTTPS": "Échec de connexion HTTPS",
    "فشل التحقق من شهادة TLS": "Échec de validation du certificat TLS",
    "فشل الاتصال بالموقع": "Impossible de joindre le site",
    "شهادة TLS غير صالحة (HTTP 526)": "Certificat TLS invalide (HTTP 526)",
    "فشل مصافحة TLS (HTTP 525)": "Échec de négociation TLS (HTTP 525)",
  };
  if (exact[error]) return exact[error];

  if (error.startsWith("فشل التحقق من شهادة TLS:")) {
    return `Échec de validation du certificat TLS : ${error
      .replace("فشل التحقق من شهادة TLS:", "")
      .trim()}`;
  }
  if (error.startsWith("شهادة TLS غير سليمة:")) {
    return `Certificat TLS invalide : ${error
      .replace("شهادة TLS غير سليمة:", "")
      .trim()}`;
  }

  return error;
}

function translateTlsErrorForDisplay(error: string | undefined): string | undefined {
  if (!error) return error;
  const translated = translateTlsError(error);
  return hasArabic(translated) ? "Erreur de connexion sécurisée." : translated;
}

function translateSourceLabel(name: string, currentLabel: string): string {
  const byName: Record<string, string> = {
    dns: "DNS en direct",
    rdap: "Registre (RDAP)",
    wayback: "Archives web",
    archive: "Archives web",
    certspotter: "Transparence TLS",
    certificates: "Transparence TLS",
    http: "Connexion en direct",
    html: "Analyse de page",
    content: "Analyse de page",
    cloaking: "Comparaison robot",
    google_sb: "Google Safe Browsing",
    google_transparency: "Google Safe Browsing",
    otx: "AlienVault OTX",
    urlhaus: "URLhaus",
    safe_browsing: "Google Safe Browsing API",
  };
  if (name && byName[name]) return byName[name];
  const byLabel: Record<string, string> = {
    "DNS حي": "DNS en direct",
    "سجل التسجيل (RDAP)": "Registre (RDAP)",
    "أرشيف الويب": "Archives web",
    "شفافية الشهادات": "Transparence TLS",
    "الاتصال الحي": "Connexion en direct",
    "تحليل الصفحة": "Analyse de page",
    "مقارنة الزاحف": "Comparaison robot",
  };
  const translated = byLabel[currentLabel];
  if (translated) return translated;
  return hasArabic(currentLabel) ? "Source externe" : currentLabel;
}

function translateSourceDetail(detail: string): string {
  const exact: Record<string, string> = {
    "تعذّر استعلام DNS": "Requête DNS échouée",
    "النطاق غير موجود": "Domaine inexistant",
    "استجابة غير مكتملة": "Réponse incomplète",
    "تعذّر الوصول إلى RDAP": "RDAP inaccessible",
    "الامتداد لا يوفر RDAP": "RDAP non disponible pour ce TLD",
    "مسجّل": "Enregistré",
    "تعذّر الوصول إلى الأرشيف": "Archives web inaccessibles",
    "لا أرشيف معروف": "Aucune archive connue",
    "تعذّر الوصول إلى السجل": "Journal des certificats inaccessible",
    "حد الطلبات مؤقتًا": "Limite temporaire atteinte",
    "لا شهادات معروفة في السجل العام": "Aucun certificat public trouvé",
    "لم يُنفّذ": "Non exécuté",
    "الموقع لا يدعم HTTPS": "HTTPS non pris en charge",
    "فشل الاتصال": "Connexion échouée",
    "لا محتوى HTML لتحليله": "Aucun contenu HTML à analyser",
    "صفحة تحدٍّ أمني (WAF) — لم يُحلَّل المحتوى الحقيقي":
      "Écran de protection (WAF) — le contenu réel n'a pas été analysé",
    "حجب Google الطلب الآلي": "Requête automatisée bloquée par Google",
    "استجابة غير متوقعة": "Réponse inattendue",
    "لا محتوى غير آمن معروف.": "Aucun contenu dangereux connu.",
    "الموقع مصنّف كموقع غير آمن.": "Site signalé comme dangereux.",
    "بعض صفحات الموقع مصنّفة غير آمنة.": "Certaines pages sont signalées dangereuses.",
    "الموقع يستضيف ملفات تنزيل غير شائعة.": "Le site héberge des téléchargements inhabituels.",
    "موقع كبير بمحتوى مختلط؛ لا حكم قاطع.": "Site à trafic mixte ; verdict non conclusif.",
    "لا بيانات كافية": "Données insuffisantes",
    "تعذّر الوصول إلى Google": "Impossible de joindre Google",
    "مدرج كمجال موثوق في OTX": "Domaine marqué fiable dans OTX",
    "لا تقارير تهديد": "Aucun signalement de menace",
    "تعذّر الوصول إلى OTX": "Impossible de joindre OTX",
    "غير مفعّل (يتطلب مفتاحًا اختياريًا)": "Désactivé (clé API optionnelle requise)",
    "لا نتائج": "Aucun résultat",
    "انتهت المهلة أو فشل الاتصال": "Délai dépassé ou connexion échouée",
    "بروتوكول غير مدعوم": "Protocole non pris en charge",
    "هدف داخلي أو خاص": "Cible locale ou privée",
    "تعذّر حل اسم النطاق": "Résolution DNS impossible",
    "النطاق يحل إلى عنوان داخلي": "Le domaine pointe vers une adresse interne",
    "انتهت مهلة الفحص قبل اكتمال السلسلة": "Délai dépassé lors des redirections",
    "حلقة تحويلات": "Boucle de redirections",
    "عنوان تحويل غير صالح": "URL de redirection invalide",
    "لم نستلم استجابة": "Aucune réponse reçue",
    "تحويلات ضارة": "Redirections malveillantes",
    "تثبيت برمجيات": "Installation de logiciels",
    "تصيّد": "Hameçonnage",
    "استضافة برمجيات خبيثة": "Hébergement de logiciels malveillants",
    "تنزيلات غير شائعة": "Téléchargements inhabituels",
    "نشط": "actif",
    "غير نشط": "inactif",
    "تهديد معروف": "menace connue",
  };

  if (exact[detail]) return exact[detail];

  let out = detail;
  const googleBase: Array<[string, string]> = [
    ["الموقع مصنّف كموقع غير آمن.", "Site signalé comme dangereux."],
    ["بعض صفحات الموقع مصنّفة غير آمنة.", "Certaines pages sont signalées dangereuses."],
    ["الموقع يستضيف ملفات تنزيل غير شائعة.", "Le site héberge des téléchargements inhabituels."],
    ["موقع كبير بمحتوى مختلط؛ لا حكم قاطع.", "Site à trafic mixte ; verdict non conclusif."],
    ["لا محتوى غير آمن معروف.", "Aucun contenu dangereux connu."],
  ];
  for (const [arabic, french] of googleBase) {
    if (out.startsWith(arabic)) {
      out = french + out.slice(arabic.length);
      break;
    }
  }
  out = out
    .replace(/ توجد إشارة تصيّد\./g, " Un signal d'hameçonnage est présent.")
    .replace(/ توجد إشارة برمجيات خبيثة\./g, " Un signal de logiciel malveillant est présent.")
    .replace(/ توجد تحويلات ضارة\./g, " Des redirections malveillantes sont présentes.")
    .replace(/ توجد تنزيلات غير شائعة\./g, " Des téléchargements inhabituels sont présents.");

  out = translateCloakingDetail(out) ?? out;
  out = translateTlsError(out);
  out = out.replace(/تحدٍّ أمني \(WAF\)/g, "défi de sécurité (WAF)");
  out = out.replace(
    /العمر\s+([^.·،]+)/g,
    (_, age: string) => `Âge : ${translateAge(age.trim())}`,
  );
  out = out.replace(
    /أول أرشفة\s+([^.·،]+)/g,
    (_, age: string) => `1re archive : ${translateAge(age.trim())}`,
  );

  if (/عنوان.*خادم أسماء/.test(out)) {
    const addr = out.match(/(\d+)\s+عنوان/)?.[1] ?? "0";
    const ns = out.match(/(\d+)\s+خادم أسماء/)?.[1] ?? "0";
    const dnssec = out.includes("DNSSEC") ? " · DNSSEC" : "";
    return `${addr} adresse(s) · ${ns} serveur(s) DNS${dnssec}`;
  }
  if (out.startsWith("العمر ")) {
    return `Âge : ${translateAge(out.replace("العمر ", ""))}`;
  }
  if (out.startsWith("أول أرشفة ")) {
    return `1re archive : ${translateAge(out.replace("أول أرشفة ", ""))}`;
  }
  if (/^\d+\s+شهادة/.test(out)) {
    const count = out.match(/^(\d+)/)?.[1] ?? "0";
    const oldest = out.match(/الأقدم\s+(.+)$/)?.[1];
    return oldest
      ? `${count} certificat(s) · le plus ancien : ${translateAge(oldest)}`
      : `${count} certificat(s)`;
  }
  if (out.startsWith("شهادة TLS غير سليمة:")) {
    const detail = translateTlsError(
      out.replace("شهادة TLS غير سليمة:", "").trim(),
    );
    return `Certificat TLS invalide : ${
      hasArabic(detail) ? "erreur inconnue" : detail
    }`;
  }
  if (out.startsWith("HTTP ") && out.includes("تحويل")) {
    return out.replace(/(\d+)\s+تحويل/, "$1 redirection(s)");
  }
  if (out.includes("كلمة") && out.includes("نموذج")) {
    const words = out.match(/(\d+)\s+كلمة/)?.[1] ?? "0";
    const forms = out.match(/(\d+)\s+نموذج/)?.[1] ?? "0";
    const pass = out.match(/(\d+)\s+كلمة مرور/)?.[1];
    return `${words} mots · ${forms} formulaire(s)${pass ? ` · ${pass} mot(s) de passe` : ""}`;
  }
  if (out.includes("تقريرًا استخباراتيًا")) {
    const count = out.match(/^(\d+)/)?.[1] ?? "0";
    const rest = out.includes(":")
      ? out.slice(out.indexOf(":") + 1).trim().replace(/،/g, ", ")
      : "";
    return `${count} rapport(s) OTX${rest ? ` : ${rest}` : ""}`;
  }
  if (out.includes("تقريرًا في OTX")) {
    const count = out.match(/^(\d+)/)?.[1] ?? "0";
    return `${count} rapport(s) OTX`;
  }
  if (out.includes("إشارة غير حاسمة في OTX")) {
    const count = out.match(/^(\d+)/)?.[1] ?? "0";
    return `${count} signalement(s) non conclusif(s) dans OTX`;
  }
  if (out.startsWith("إدخال تاريخي غير مؤكد (")) {
    const inner = out.replace(/^إدخال تاريخي غير مؤكد \(/, "").replace(/\)$/, "");
    return `Entrée historique non confirmée (${translateSourceDetail(inner)})`;
  }
  if (out.startsWith("تحويل مرفوض:")) {
    return `Redirection refusée : ${out.replace("تحويل مرفوض:", "").trim()}`;
  }
  const unsupportedPort = out.match(/^منفذ\s+(\S+)\s+غير مدعوم/);
  if (unsupportedPort) {
    return `Port ${unsupportedPort[1]} non pris en charge pour l'analyse en direct.`;
  }
  if (out.split(" · ").some((part) => /^(نشط|غير نشط|أضيف |آخر ظهور )/.test(part))) {
    return out
      .split(" · ")
      .map((part) => {
        if (part === "نشط") return "actif";
        if (part === "غير نشط") return "inactif";
        const added = part.match(/^أضيف\s+(.+)$/);
        if (added) return `ajouté le ${added[1]}`;
        const seen = part.match(/^آخر ظهور\s+(.+)$/);
        if (seen) return `vu pour la dernière fois le ${seen[1]}`;
        return part;
      })
      .join(" · ");
  }
  return hasArabic(out) ? "Détail indisponible en français." : out;
}

function translateSource(source: ScanSource): ScanSource {
  return {
    ...source,
    label: translateSourceLabel(source.name, source.label),
    detail: source.detail ? translateSourceDetail(source.detail) : undefined,
  };
}

export function localizeScanResponse(result: ScanResponse, lang: Lang): ScanResponse {
  if (result.localized === lang) {
    return result;
  }

  if (lang === "ar") {
    return { ...result, lang: "ar", localized: "ar" };
  }

  return {
    ...result,
    lang: "fr",
    localized: "fr",
    reasons: result.reasons.map((reason) => ({
      ...reason,
      text: translateReasonText(reason),
    })),
    actions: result.actions.map(translateAction),
    sources: result.sources.map(translateSource),
    notes: result.notes.map(translateNote),
    breakdown: result.breakdown.map((item) => ({
      ...item,
      label: getCategoryLabel(item.key, "fr"),
    })),
    trust: {
      ...result.trust,
      reasons: result.trust.reasons.map(translateTrustReason),
    },
    details: {
      ...result.details,
      cloakingDetail: translateCloakingDetailForDisplay(
        result.details.cloakingDetail,
      ),
      tlsError: translateTlsErrorForDisplay(result.details.tlsError),
    },
    disclaimer:
      "Bouclier analyse le site en direct (DNS, certificats, registre, contenu et sources publiques). Ce résultat est indicatif et ne garantit jamais une sécurité absolue.",
  };
}

export function localizeScanError(code: string | undefined, fallback: string, lang: Lang): string {
  if (lang === "ar") return fallback;

  const map: Record<string, string> = {
    empty: "Collez ou saisissez un lien d'abord.",
    too_long: "Le lien est trop long.",
    invalid_url: "Lien invalide. Vérifiez son format (jusqu'à 4096 caractères).",
    bad_scheme: "Seuls les liens http et https sont pris en charge.",
    private_host: "Les adresses locales ou privées ne sont pas analysées pour des raisons de sécurité.",
    invalid_json: "Requête invalide.",
    scan_failed: "Impossible de terminer l'analyse pour le moment. Réessayez dans un instant.",
    not_found: "Point de terminaison introuvable.",
    method_not_allowed: "Méthode POST requise.",
    payload_too_large: "Requête trop volumineuse.",
    rate_limited: "Trop de requêtes en peu de temps. Patientez une minute puis réessayez.",
  };

  if (code && map[code]) return map[code];
  return "Impossible de terminer l'analyse. Réessayez.";
}
