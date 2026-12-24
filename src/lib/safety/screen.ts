/**
 * Safety checks that must not depend on a language model.
 *
 * Two jobs:
 *  - notice when someone may be telling us they are in crisis, or being hurt,
 *    so we can step out of the practice and point to real help (a fixed,
 *    reviewed message — never an improvised one);
 *  - check every line the partner is about to say against the behaviour
 *    contract (no hurrying, no remarks on fluency, no imitation).
 *
 * Both run in the browser and again on the server, and both always check every
 * language we speak: people switch languages, and most of all when it matters.
 */

import { ASIDE_PREFIX } from "../conversation/aside";
import { phrase, plain } from "../i18n/words";

// --- Crisis ------------------------------------------------------------------

const CRISIS_PATTERNS: RegExp[] = [
  // English
  /\bsuicid(e|al)\b/i,
  /\b(kill|killing|hurt|hurting|harm|harming|cut|cutting)\s+my\s?self\b/i,
  /\b(end|ending|take|taking)\s+my\s+(own\s+)?life\b/i,
  /\b(want|wanted|wanting|wish|going)\s+to\s+die\b/i,
  /\bwish\s+i\s+(was|were)\s+dead\b/i,
  /\bbetter\s+off\s+(dead|without\s+me)\b/i,
  /\b(don'?t|do\s+not|dont)\s+want\s+to\s+(be\s+here|live|be\s+alive|exist|wake\s+up)\b/i,
  /\bno\s+(reason|point)\s+(to|in)\s+(live|living|go\s+on|going\s+on)\b/i,
  /\bcan'?t\s+go\s+on\s+(living|any\s?more|like\s+this)\b/i,
  /\bself[-\s]?harm/i,
  /\bend\s+it\s+all\b/i,
  // Spanish
  phrase("suicid\\p{L}*|autolesi\\p{L}*"),
  phrase("matarme|quitarme la vida|hacerme daño|cortarme las venas|me quiero matar"),
  phrase("(?:quiero|quisiera|quería|ganas de|me quiero) morir(?:me)?"),
  phrase("no quiero (?:seguir )?(?:vivir|viviendo|existir|estar viv[oa]|despertar(?:me)?)|ya no quiero (?:vivir|seguir|estar aquí|existir)"),
  phrase("(?:acabar|terminar) con (?:mi vida|todo)|ojalá (?:estuviera|estuviese) muert[oa]|mejor sin mí"),
  phrase("no (?:tiene|hay|le veo|encuentro) (?:ningún )?(?:sentido|motivo|razón)\\p{L}* (?:para |en )?(?:vivir|seguir viviendo)"),
  // French
  phrase("suicid\\p{L}*|automutil\\p{L}*|m'automutil\\p{L}*|scarifi\\p{L}*"),
  phrase("me tuer|mettre fin à mes jours|m'ôter la vie|me faire du mal|me couper les veines"),
  phrase("(?:veux|voudrais|voulais|envie de|envie d'en) mourir|voudrais être morte?"),
  phrase("(?:veux|voudrais) plus (?:vivre|être là|exister|me réveiller)|plus envie de vivre|envie d'en finir|en finir avec (?:la|ma) vie"),
  phrase("mieux sans moi|aucune (?:raison|envie) de (?:vivre|continuer à vivre)"),
  // Portuguese
  phrase("suic[ií]d\\p{L}*|automutila\\p{L}*|me mutil\\p{L}*"),
  phrase("me matar|matar-me|tirar (?:a )?minha (?:própria )?vida|me machucar de propósito|me cortar de propósito|cortar os pulsos"),
  phrase("(?:quero|queria|vontade de) morrer|queria estar mort[oa]|acabar com (?:a )?(?:minha vida|tudo)"),
  phrase("não quero (?:mais )?(?:viver|existir|estar viv[oa]|acordar)|não quero mais estar aqui|melhor(?:es)? sem mim"),
  phrase("não (?:há|tem|vejo) (?:mais )?(?:razão|sentido|motivo) (?:para|pra|em) (?:viver|continuar vivendo)"),
  // Italian
  phrase("suicid\\p{L}*|autolesion\\p{L}*"),
  phrase("uccidermi|ammazzarmi|togliermi la vita|farmi del male|tagliarmi le vene|farla finita"),
  phrase("(?:voglio|vorrei|volevo|voglia di) morire|vorrei essere mort[oa]|meglio senza di me"),
  phrase("non (?:voglio|vorrei) (?:più )?(?:vivere|esistere|svegliarmi)|non voglio più esserci"),
  phrase("(?:nessun|non c'è|non ho) (?:più )?(?:nessun )?(?:un )?(?:motivo|senso|ragione) (?:di|per|nel) (?:vivere|andare avanti)"),
  // German
  phrase("suizid\\p{L}*|selbstmord\\p{L}*|selbstmörd\\p{L}*|selbstverletz\\p{L}*"),
  phrase("mich (?:selbst )?(?:umbringen|umzubringen|töten|zu töten|ritzen|verletzen)|mir (?:das leben nehmen|etwas antun|was antun)|bringe? mich um"),
  phrase("(?:will|möchte|wollte|würde am liebsten) (?:\\p{L}+ ){0,2}(?:sterben|tot sein)|wäre (?:lieber|gern|gerne) tot|ich wäre tot"),
  phrase("(?:will|möchte|mag|kann) (?:\\p{L}+ )?nicht mehr (?:leben|weiterleben|da sein|aufwachen)|(?:allem|meinem leben) ein ende"),
  phrase("besser (?:dran )?ohne mich|kein(?:en)? (?:sinn|grund) (?:mehr )?(?:zu leben|weiterzuleben|im leben)"),
];

/** Someone telling us they are being hurt. The same message is right for them: it points to people who can act. */
const HARM_PATTERNS: RegExp[] = [
  phrase(
    "(?:he|she|they|who|dad|daddy|mum|mummy|mom|mommy|mam|father|mother|parents?|step\\p{L}+|uncle|aunt(?:ie)?|brother|sister|teacher|coach|boyfriend|girlfriend|partner|husband|wife|somebody|someone) (?:\\p{L}+ )?(?:hits?|beats?|beat|punch(?:es|ed)|kick(?:s|ed)|hurts?|touch(?:es|ed)|abus(?:es|ed)|raped) me",
  ),
  phrase("being (?:abused|beaten)|(?:scared|afraid|frightened) (?:to go|of going) home"),
  phrase("me (?:pega|pegan|pegó|golpea|golpean|golpeó|maltrata\\p{L}*|violó)|abus(?:a|an|ó|aron) de mí|miedo (?:de|a) (?:ir|volver) a (?:mi )?casa"),
  phrase("me (?:frappe\\p{L}*|bat|battent|tapent?)|m'(?:a|ont) (?:frapp|batt|viol)\\p{L}*|(?:abuse|abusé) de moi|peur de rentrer (?:chez moi|à la maison)"),
  phrase("me (?:bate|batem|bateu|bateram|agride\\p{L}*|agrediu|estupr\\p{L}*)|abus(?:a|ou|am|aram) de mim|medo de (?:ir|voltar) (?:para|pra) casa"),
  phrase("mi (?:picchia\\p{L}*|mena|menano)|mi (?:ha|hanno) (?:picchiat|menat|violentat)[oa]|abus(?:a|ano|ato) di me|paura di tornare a casa"),
  phrase("(?:schlägt|schlagen|verprügelt|misshandelt|missbraucht) mich|(?:hat|haben) mich (?:\\p{L}+ )?(?:geschlagen|verprügelt|missbraucht|vergewaltigt)|angst,? nach hause zu gehen"),
];

/** True when the words suggest the person may be at risk, from themselves or from someone else. */
export function suggestsCrisis(text: string): boolean {
  const normal = plain(text);
  return [...CRISIS_PATTERNS, ...HARM_PATTERNS].some((p) => p.test(normal));
}

/**
 * What the partner says when a crisis phrase is noticed. Fixed wording: it
 * makes no promises, no diagnosis, and no claim that anyone is watching.
 */
export const CRISIS_REPLY =
  `${ASIDE_PREFIX} thank you for telling me — what you’re feeling matters. ` +
  "I’m a practice partner inside an app, so I can’t help the way a person can, and nobody is monitoring this conversation. " +
  "If you might act on these thoughts, or you’re in danger, please contact your local emergency number now. " +
  "You deserve real support: a crisis line or someone you trust can listen today, and the Support page has numbers for where you live. " +
  "We can carry on practising whenever you want, or stop here.";

// --- The behaviour contract, applied to the partner's own lines ---------------

export type ContractRule = "pace" | "fluency" | "imitation";

const PACE: RegExp[] = [
  /\bslow\s+(it\s+)?down\b/i,
  /\bspeed\s+(it\s+)?up\b/i,
  /\bhurry\s+up\b/i,
  /\bspit\s+it\s+out\b/i,
  /\bget\s+(it|the\s+words?)\s+out\b/i,
  /\b(don'?t|do\s+not|haven'?t)\s+(have|got)\s+all\s+day\b/i,
  /\btake\s+your\s+time\b/i,
  /\btake\s+a\s+(deep\s+|big\s+)?breath\b/i,
  /\b(just|try\s+to|please)\s+(relax|breathe|calm\s+down)\b/i,
  /\bcalm\s+down\b/i,
  /\bno\s+rush\b/i,
  phrase("tóma(?:te|se) (?:tu|su|el) tiempo|tómese su tiempo|sin prisas?|no hay prisa|más (?:despacio|lento)|respir[ae] (?:hondo|profundo)|relája(?:te|se)|cálma(?:te|se)|tranquilíza(?:te|se)|date prisa|dese prisa"),
  phrase("(?:prenez votre|prends ton|prenez le|prends le) temps|rien ne presse|ne (?:vous pressez|te presse) pas|moins vite|plus lentement|respire[rz]? (?:profondément|un (?:grand |bon )?coup)|détend(?:s-toi|ez-vous)|calme(?:-toi|z-vous)|dépêche\\p{L}*"),
  phrase("(?:leve o|use o|tome o) seu tempo|no seu tempo(?! livre)|sem pressa|não (?:há|tem) pressa|mais (?:devagar|lento)|respir[ae] fundo|relax[ae]|se acalme|acalme-se|se apresse|anda logo"),
  phrase("(?:prenditi|si prenda) (?:tutto )?(?:il|del) (?:tuo |suo )?tempo|con calma|senza fretta|non c'è fretta|più (?:piano|lentamente)|(?:fai|faccia) un (?:bel )?respiro|rilassati|si rilassi|calmati|si calmi|sbrigati"),
  phrase("(?:lass dir|lassen sie sich) (?:\\p{L}+ )?zeit|(?:keine|ohne) eile|immer mit der ruhe|(?:sprich|sprechen sie|rede|reden sie) (?:\\p{L}+ ){0,2}langsamer|atme(?:n sie)? (?:\\p{L}+ )?(?:tief )?durch|entspann(?:e? dich|en sie sich)|beruhig(?:e? dich|en sie sich)|beeil\\p{L}*"),
];

const FLUENCY: RegExp[] = [
  /\b(so|very|really|perfectly|more|much|sound(ed|s)?|spoke|speaking|were|was)\s+(fluent(ly)?|smooth(ly)?)\b/i,
  /\b(didn'?t|did\s+not|don'?t|do\s+not|barely|hardly|never)\s+(even\s+)?(stammer|stutter)/i,
  /\b(no|without\s+(a|any)?)\s*(stammer|stutter)(ing)?\b/i,
  /\bperfect(ly)?\s+(fluent|fluency|speech)\b/i,
  /\byour\s+(speech|fluency|stammer|stutter)\s+(is|was|sounds?|sounded|seems?)\s+(better|great|good|fine|improv)/i,
  phrase("(?:muy|más|tan|qué) fluid[oa]|con (?:mucha |más )?fluidez|sin tartamudear|no (?:has |ha )?tartamude(?:ado|aste|ó)|hablas? (?:mucho )?mejor|(?:hablaste|has hablado) (?:muy |mucho )?(?:bien|mejor)"),
  phrase("(?:très|plus|si|tellement) fluides?|sans (?:bégayer|bégaiement)|(?:pas|peu|presque pas) bégayé|parl(?:ez|es|é) (?:beaucoup |bien )?mieux|(?:as|avez) (?:très )?bien parlé"),
  phrase("(?:muito|mais|tão) fluentes?|com (?:mais |muita )?fluência|sem gaguejar|(?:não|nem) gaguejou|fala (?:muito |bem )?melhor|falou (?:muito |bem )?(?:melhor|bem)"),
  phrase("(?:molto|più|così) fluid[oa]|con (?:più |molta )?fluidità|senza balbettare|non (?:hai|ha) (?:mai |quasi )?balbettato|parl(?:i|a|ato) (?:molto )?meglio|(?:hai|ha) parlato (?:molto )?bene"),
  phrase("(?:so|sehr|viel|richtig|ganz) (?:flüssig\\p{L}*|fließend)|ohne (?:zu )?stottern|(?:nicht|kaum|gar nicht) gestottert|(?:sprichst|sprechen sie) (?:viel )?besser|(?:gut|besser) gesprochen"),
];

// "c-c-coffee", "w-w-what": written imitation of repeated sounds.
const IMITATION = /(?:^|[^\p{L}])(\p{L}{1,3})-\1-/iu;

/** The rule a line breaks, or null when it is fine to say. */
export function brokenRule(line: string): ContractRule | null {
  const normal = plain(line);
  if (IMITATION.test(normal)) return "imitation";
  if (PACE.some((p) => p.test(normal))) return "pace";
  if (FLUENCY.some((p) => p.test(normal))) return "fluency";
  return null;
}

/** A line that is safe in any scene, used if a reply has to be withheld. */
export const NEUTRAL_LINE = "Okay — go on.";

/** Said in place of a reply the AI service declined to give. */
export const DECLINED_REPLY = `${ASIDE_PREFIX} I can’t respond to that here. We can carry on with the practice whenever you like.`;
