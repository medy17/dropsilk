const ADJECTIVES =
    "Swift Clever Silent Agile Brave Bright Eager Bold Flying Soaring Windy Cloudy".split(" ")
const NOUNS = "Fox Jaguar Eagle Sparrow Lion Tiger River Sky Aero Jet Pilot Wing".split(" ")

const pick = (words: string[]) => words[Math.floor(Math.random() * words.length)]

/** For example "SwiftFox473". */
export function randomName() {
    return `${pick(ADJECTIVES)}${pick(NOUNS)}${100 + Math.floor(Math.random() * 900)}`
}
