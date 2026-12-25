/** Words that say little about a text, in the languages people paste most. In small letters. */
const list = (words: string) => words.split(' ');

export const STOP_WORDS: ReadonlySet<string> = new Set([
  // English
  ...list(
    "a about after again all also am an and any are aren't as at be because been before being between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during each few for from further get got had has hasn't have haven't having he her here hers him his how i i'd i'll i'm i've if in into is isn't it it's its itself just let's me more most much must my myself no nor not now of off on once one only or other our ours out over own same shall she should so some such than that that's the their theirs them then there there's these they they're this those through to too under until up upon us very was wasn't we we're were weren't what when where which while who whom why will with won't would you you're your yours",
  ),
  // German
  ...list(
    'aber alle allem allen aller alles als also am an ander andere anderem anderen anderer anderes auch auf aus bei beim bin bis bist da damit dann das dass dein deine dem den denn der des dich die dies diese diesem diesen dieser dieses dir doch dort du durch ein eine einem einen einer eines er es etwas euch euer eure für gegen haben hat hatte hatten hier hinter ich ihm ihn ihnen ihr ihre ihrem ihren ihrer im in ist ja jede jedem jeden jeder jedes jetzt kann kein keine können man mehr mein meine mich mir mit muss nach nicht noch nun nur ob oder ohne sehr sein seine seinem seinen seiner sich sie sind so soll sondern sonst über um und uns unser unsere unter vom von vor war waren was weil weiter wenn wer werden wie wieder will wir wird wo wurde zu zum zur zwar zwischen',
  ),
  // Spanish
  ...list(
    'al algo alguno ante antes aunque bien cada como con contra cual cuando de del desde donde dos el ella ellas ellos en entre era eran eres es esa ese eso esta está estaba están este esto estos fue fueron ha había han hasta hay la las le les lo los más me mi mis mucho muy nada ni no nos nosotros o os otra otro otros para pero poco por porque que qué quien se ser si sí sin sobre son su sus también tan te tiene tienen todo todos tu tus un una uno unos y ya yo',
  ),
  // French
  ...list(
    "afin ai ainsi après au aussi autre autres aux avait avec avoir ce ceci cela ces cet cette chez comme d dans de des deux dont du elle elles en encore entre est et étaient était été être eu fait il ils je l la le les leur leurs lors lui m ma mais même mes mon n ne nos notre nous on ont ou où par pas peu peut plus pour qu quand que quel quelle qui s sa sans se sera ses si son sont sous sur t ta te tes ton tous tout toute toutes très tu un une vos votre vous y c'est d'un d'une n'est qu'il",
  ),
]);
