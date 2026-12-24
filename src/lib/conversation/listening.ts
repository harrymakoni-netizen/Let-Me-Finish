import type { Lang } from "../i18n";
import { phrase } from "../i18n/words";

/**
 * The few things the scripted partner listens for. It understands nothing else,
 * so everything here is narrow: missing one costs nothing (the scene simply
 * carries on), while hearing one that wasn't there would derail it.
 */
export interface Listening {
  /** "Could you say that again?" */
  repeat: RegExp;
  goodbye: RegExp;
  /** They mentioned that they stammer. */
  stammer: RegExp;
  /** A question only a therapist could answer. */
  clinical: RegExp;
}

const any = (...patterns: RegExp[]) => new RegExp(patterns.map((p) => p.source).join("|"), "iu");

export const LISTENING: Record<Lang, Listening> = {
  en: {
    repeat: any(
      phrase("pardon|say that again|repeat that|(?:can|could) you repeat|didn'?t (?:catch|hear)|come again|what was that"),
      /^\s*(?:sorry|what)\s*\?*\s*$/iu,
    ),
    goodbye: phrase("bye|goodbye|see you|that'?s (?:all|everything|it)|nothing else|no thanks?,? that'?s"),
    stammer: phrase("(?:stammer|stutter)\\p{L}*"),
    clinical: any(
      new RegExp(phrase("diagnos\\p{L}*|cure[ds]?|treatment|medication|therap(?:y|ist)|patholog\\p{L}+").source + ".*\\?", "iu"),
      phrase("(?:do|did|does) i (?:stammer|stutter)|how (?:bad|severe)"),
    ),
  },
  es: {
    repeat: any(
      phrase(
        "(?:puede|puedes|podría|podrías|podría usted) repetir\\p{L}*|rep[ií]te(?:lo|melo|me)|repítamelo|dilo otra vez|dímelo otra vez|cómo (?:dice|dices|ha dicho|has dicho)|qué (?:has dicho|ha dicho|dijiste|dijo)|no (?:te|le|lo) (?:he )?(?:oído|entendido|escuchado|oí|entendí|escuché)",
      ),
      /^[\s¿]*(?:perdón|perdona|perdone|disculpa|disculpe|cómo|qué|mande)[\s?]*$/iu,
    ),
    goodbye: phrase("adiós|hasta (?:luego|pronto|mañana|otra)|nos vemos|eso es todo|es todo|nada más"),
    stammer: phrase("tartamud\\p{L}*"),
    clinical: any(
      new RegExp(
        phrase("diagn[oó]stic\\p{L}*|curar?\\p{L}*|tratamiento|medicaci[oó]n|medicamento|terapia|terapeuta|logopeda|fonoaudi[oó]log\\p{L}*").source +
          ".*\\?",
        "iu",
      ),
      /¿\s*tartamudeo/iu,
    ),
  },
  fr: {
    repeat: any(
      phrase(
        "(?:pouvez-vous|peux-tu|vous pouvez|tu peux|pourriez-vous|pourrais-tu) (?:répéter|redire)|répét(?:ez|er)|redites|redis-moi|qu'est-ce que (?:vous avez|tu as) dit|je n'ai pas (?:bien )?(?:entendu|compris)|j'ai pas (?:bien )?(?:entendu|compris)",
      ),
      /^\s*(?:pardon|comment|quoi|désolée?)[\s?]*$/iu,
    ),
    goodbye: phrase("au revoir|à (?:bientôt|plus tard|demain|la prochaine)|bonne (?:journée|soirée)|(?:c'est|ce sera) tout|rien d'autre"),
    stammer: phrase("b[ée]ga[iy]\\p{L}*|bègue\\p{L}*"),
    clinical: any(
      new RegExp(phrase("diagnosti\\p{L}*|guéri\\p{L}*|traitement|médicament\\p{L}*|thérapie|thérapeute|orthophonist\\p{L}*").source + ".*\\?", "iu"),
      phrase("est-ce que je bégaie|je bégaie[\\s]*\\?"),
    ),
  },
  pt: {
    repeat: any(
      phrase(
        "(?:pode|podes|poderia|podia) repetir|repete|repita|(?:fala|diz|fale|diga) de novo|o que (?:você|vocês|o senhor|a senhora) disse|não (?:ouvi|entendi|escutei|percebi)",
      ),
      /^\s*(?:como|desculpa|desculpe|o quê|quê|perdão)[\s?]*$/iu,
      // On its own this is also a greeting, so it has to sound like a question.
      /^\s*oi\s*\?/iu,
    ),
    goodbye: phrase("tchau|adeus|até (?:logo|mais|amanhã|breve|a próxima)|é só isso|só isso|mais nada|nada mais"),
    stammer: phrase("gague\\p{L}*|gag[oa]s?"),
    clinical: any(
      new RegExp(
        phrase("diagn[oó]stic\\p{L}*|cura|curar\\p{L}*|tratamento|medica(?:ção|mento)\\p{L}*|terapia|terapeuta|fono(?:audi[oó]log\\p{L}*)?").source +
          ".*\\?",
        "iu",
      ),
      /^\s*(?:será que )?eu gaguejo[\s?]*$/iu,
    ),
  },
  it: {
    repeat: any(
      phrase("(?:può|puoi|potrebbe|potresti) (?:ripetere|ridire)|ripet[ai]|cosa ha(?:i)? detto|non ho (?:sentito|capito)|come ha(?:i)? detto"),
      /^\s*(?:scusa|scusi|come|cosa)[\s?]*$/iu,
      /^\s*prego\s*\?/iu,
    ),
    goodbye: phrase("arriveder(?:ci|la)|a (?:presto|domani|dopo|più tardi)|ci vediamo|è tutto|nient'altro|niente altro|basta così"),
    stammer: phrase("balbett\\p{L}*|balbuzie\\p{L}*|balbuzient\\p{L}*"),
    clinical: any(
      new RegExp(phrase("diagnos\\p{L}*|cura|curare|guari\\p{L}*|trattamento|farmac\\p{L}*|terapia|terapeuta|logopedist\\p{L}*").source + ".*\\?", "iu"),
      /^\s*(?:ma )?(?:io )?balbetto\s*\?+\s*$/iu,
    ),
  },
  de: {
    repeat: any(
      phrase(
        "(?:wie|was) bitte|(?:können|könnten|kannst|könntest) (?:sie|du) (?:das |es )?(?:bitte )?(?:noch ?mal |noch einmal )?(?:wiederholen|sagen)|noch ?mal,? bitte|noch einmal,? bitte|was (?:haben sie|hast du) gesagt|(?:nicht|nichts) (?:verstanden|gehört)",
      ),
      /^\s*(?:entschuldigung|was|wie|hä)[\s?]*$/iu,
      /^\s*bitte\s*\?/iu,
    ),
    goodbye: phrase("tschüss|tschüß|tschau|auf wieder(?:sehen|hören)|bis (?:dann|bald|morgen|später|nächste woche)|das (?:wär's|war's|wäre alles|war alles|ist alles)|sonst nichts|mehr nicht"),
    stammer: phrase("stotter\\p{L}*|gestottert"),
    clinical: any(
      new RegExp(phrase("diagnos\\p{L}*|heil(?:en|bar|ung)|geheilt|behandlung\\p{L}*|medikament\\p{L}*|therapie\\p{L}*|therapeut\\p{L}*|logopäd\\p{L}*").source + ".*\\?", "iu"),
      phrase("stottere ich|wie schlimm"),
    ),
  },
};
