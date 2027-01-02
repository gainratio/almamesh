# The yogas AlmaMesh looks for

A yoga is a pattern the planets make in a birth chart. Old Sanskrit books name hundreds of them and say what each one
was believed to bring. This page lists every yoga AlmaMesh looks for, the exact rule it uses, and the book and verse the
rule comes from. It also lists the ones AlmaMesh does not look for, and why.

Yogas are tradition, not science. AlmaMesh can check that a pattern is in your chart. Nobody has shown that a pattern
decides what happens to you, so read the meanings as something to think about, not as a forecast.

## How many

AlmaMesh looks for **69 yogas**: 41 supportive, 13 mixed and 15 challenging.

To find gaps, we went through three books entry by entry. The full answer for every entry is at the end of this page.

### Coverage

| Book | Entries | Yes | Part of another yoga | Left out on purpose | Not yet |
| --- | ---: | ---: | ---: | ---: | ---: |
| B. V. Raman, Three Hundred Important Combinations | 300 | 52 | 14 | 97 | 137 |
| Brihat Parashara Hora Shastra, chapters 35 to 42 | 156 | 40 | 9 | 4 | 103 |
| Phaladeepika, chapter 6 | 74 | 32 | 2 | 1 | 39 |

Verse numbers follow R. Santhanam's English edition of the Brihat Parashara Hora Shastra and V. Subrahmanya Sastri's
English edition of the Phaladeepika. Other editions can number the verses differently.

The same yoga is often in more than one book, so the numbers in this table do not add up to the number of yogas.

## How to read a yoga in your chart

**Supportive, mixed or challenging.** This is what the books say about the yoga, not a verdict on your life. A mixed yoga
has good and hard sides. The app marks a challenging yoga "Asks for care" and lists it under its own heading.

**Strength.** "Shows strongly", "Shows in part" and "Shows weakly" say how clear the pattern is in your chart. AlmaMesh
looks at each planet that makes the yoga: whether its sign and house suit it, whether it is too close to the Sun, and
whether it is retrograde. Each of these adds or takes away one point. Your report prints the points, the total, and the
lowest and highest total the yoga could have, so you can check the word yourself. A total at least three quarters of the
way up that scale shows strongly. From two fifths of the way up it shows in part, and below that weakly.

A planet in good condition makes a supportive yoga stronger and a challenging one weaker. So a challenging yoga that
shows strongly is easy to see in your chart. It does not mean those planets are doing well.

**Cancelled.** Some books say what takes a challenging yoga away. If your chart has that, the app says so next to the
yoga. A cancelled yoga no longer counts, so the app does not say how clearly it shows. It does not say so for the overall
shape of the chart either: that is there or it is not.

**Old or modern.** Some names people search for today are not in the old books. The app marks those "Modern name, not in
the old books".

## What we leave out on purpose

- **Death, and how long anyone lives.**
- **Losing children, or having none.**
- **Illness and disability.**
- **Accusations**, such as being unfaithful, and comments on how someone looks.
- **Patterns that cannot happen.** A few ask Mercury or Venus to be further from the Sun than they ever get.
- **Patterns nearly everyone has.** If a rule fits more than half of all charts, it does not tell one person from another.
  Raja, Dhana and Budha-Aditya Yoga are also common. They stay because they are the ones people look for, and because
  each one names the planets that made it.
- **Mahabhagya Yoga.** Its rule is different for men and women, and AlmaMesh does not ask.

## How we check the rules

Each rule is tested against charts that should have the yoga and charts that just miss it. We also count how often each
yoga forms in 4,000 made-up births. A yoga that never forms, or forms for nearly everyone, usually means a wrong rule.
You can run that count yourself:

```bash
cd backend && uv run python -m tests.yoga_frequency
```

A test compares this page with the engine, so a yoga cannot be added or removed without this page changing too.

## The yogas

Houses are counted from the rising sign. Each house is one whole sign. "Aspect" means the full aspect used in these books: every planet aspects the 7th sign from itself, Mars also the 4th and 8th, Jupiter the 5th and 9th, and Saturn the 3rd and 10th.

Jupiter and Venus are helpful planets. So is the Moon while it is growing, and Mercury as long as no harsh planet is in its sign. The Sun, Mars, Saturn, Rahu, Ketu and the shrinking Moon are harsh.

### The five great-person yogas

One of five planets, in its own sign or its exaltation sign, in house 1, 4, 7 or 10.

| Yoga | Id | Nature | Said to mean | How it forms | Where the rule comes from |
| --- | --- | --- | --- | --- | --- |
| Ruchaka Yoga | `ruchaka` | supportive | Courage, bold action, and leading others | The planet is Mars | Phaladeepika, chapter 6, verses 1-4; B. V. Raman, Three Hundred Important Combinations, numbers 19-23 |
| Bhadra Yoga | `bhadra` | supportive | A sharp mind, speaking well, and the respect of learned people | The planet is Mercury | Phaladeepika, chapter 6, verses 1-4; B. V. Raman, Three Hundred Important Combinations, numbers 19-23 |
| Hamsa Yoga | `hamsa` | supportive | A fair, good character that people respect | The planet is Jupiter | Phaladeepika, chapter 6, verses 1-4; B. V. Raman, Three Hundred Important Combinations, numbers 19-23 |
| Malavya Yoga | `malavya` | supportive | Comfort, pleasure, learning, and a happy home | The planet is Venus | Phaladeepika, chapter 6, verses 1-4; B. V. Raman, Three Hundred Important Combinations, numbers 19-23 |
| Sasa Yoga | `sasa` | supportive | Authority and good helpers, but also wanting what others have | The planet is Saturn | Phaladeepika, chapter 6, verses 1-4; B. V. Raman, Three Hundred Important Combinations, numbers 19-23 |

### Yogas counted from the Moon

"The five" here means Mars, Mercury, Jupiter, Venus and Saturn.

| Yoga | Id | Nature | Said to mean | How it forms | Where the rule comes from |
| --- | --- | --- | --- | --- | --- |
| Gajakesari Yoga | `gajakesari` | supportive | Intelligence, a generous nature, and a good name that lasts | Jupiter is in the 1st, 4th, 7th or 10th sign from the Moon | B. V. Raman, Three Hundred Important Combinations, number 1; Phaladeepika, chapter 6, verse 14 |
| Sunapha Yoga | `sunapha` | supportive | Money and standing earned by one's own work | One or more of the five is in the 2nd sign from the Moon, and none is in the 12th | Phaladeepika, chapter 6, verse 5; Brihat Parashara Hora Shastra, chapter 37, verses 7-10 |
| Anapha Yoga | `anapha` | supportive | Good health, good manners, and a good name | One or more of the five is in the 12th sign from the Moon, and none is in the 2nd | Phaladeepika, chapter 6, verse 5; Brihat Parashara Hora Shastra, chapter 37, verses 7-10 |
| Durudhara Yoga | `durudhara` | supportive | Comfort, wealth, generosity, and loyal helpers | The five have at least one planet on each side of the Moon, in the 2nd and the 12th | Phaladeepika, chapter 6, verse 5; Brihat Parashara Hora Shastra, chapter 37, verses 7-10 |
| Kemadruma Yoga | `kemadruma` | challenging | Hard times, money worries, and little support | None of the five is in the sign before or after the Moon | Phaladeepika, chapter 6, verse 5; Brihat Parashara Hora Shastra, chapter 37, verses 11-13 |
| Adhi Yoga | `adhi` | supportive | Leading others, lasting wealth, and looking after family | Mercury, Jupiter and Venus are all in the 6th, 7th and 8th signs from the Moon | Brihat Parashara Hora Shastra, chapter 37, verse 5; Phaladeepika, chapter 6, verse 42 |

### Yogas counted from the Sun

The same five planets, this time next to the Sun. Each of these yogas has three forms. When only helpful planets form it, its name starts with Shubha. When only harsh planets form it, its name starts with Papa. When both kinds do, it has the plain name.

| Yoga | Id | Nature | Said to mean | How it forms | Where the rule comes from |
| --- | --- | --- | --- | --- | --- |
| Shubha Vesi Yoga | `shubha_vesi` | supportive | Being truthful and content, with little money | One or more of the five is in the 2nd sign from the Sun, none is in the 12th, and all of them are helpful | Brihat Parashara Hora Shastra, chapter 38, verses 1-4; Phaladeepika, chapter 6, verses 8-10 |
| Papa Vesi Yoga | `papa_vesi` | challenging | Speaking badly of others and keeping the wrong company | The same, but all of them are harsh | Brihat Parashara Hora Shastra, chapter 38, verses 1-4; Phaladeepika, chapter 6, verses 8-10 |
| Vesi Yoga | `vesi` | mixed | Being truthful and content, with little money. Helpful and harsh planets form it together, which weakens the good side | The same, but some are helpful and some are harsh | Brihat Parashara Hora Shastra, chapter 38, verses 1-4; Phaladeepika, chapter 6, verses 8-10 |
| Shubha Vasi Yoga | `shubha_vasi` | supportive | Skill, generosity, learning, and a good name | One or more of the five is in the 12th sign from the Sun, none is in the 2nd, and all of them are helpful | Brihat Parashara Hora Shastra, chapter 38, verses 1-4; Phaladeepika, chapter 6, verses 8-10 |
| Papa Vasi Yoga | `papa_vasi` | challenging | Saying one thing and doing another, and keeping the wrong company | The same, but all of them are harsh | Brihat Parashara Hora Shastra, chapter 38, verses 1-4; Phaladeepika, chapter 6, verses 8-10 |
| Vasi Yoga | `vasi` | mixed | Skill, generosity, learning, and a good name. Helpful and harsh planets form it together, which weakens the good side | The same, but some are helpful and some are harsh | Brihat Parashara Hora Shastra, chapter 38, verses 1-4; Phaladeepika, chapter 6, verses 8-10 |
| Shubha Ubhayachari Yoga | `shubha_ubhayachari` | supportive | High standing and happiness | The five have at least one planet on each side of the Sun, and all of those planets are helpful | Brihat Parashara Hora Shastra, chapter 38, verses 1-4; Phaladeepika, chapter 6, verses 8-10 |
| Papa Ubhayachari Yoga | `papa_ubhayachari` | challenging | Worry about one's good name, and little money, learning, or luck | The same, but all of them are harsh | Brihat Parashara Hora Shastra, chapter 38, verses 1-4; Phaladeepika, chapter 6, verses 8-10 |
| Ubhayachari Yoga | `ubhayachari` | mixed | High standing and happiness. Helpful and harsh planets form it together, which weakens the good side | The same, but some are helpful and some are harsh | Brihat Parashara Hora Shastra, chapter 38, verses 1-4; Phaladeepika, chapter 6, verses 8-10 |

### Two planets in one sign

| Yoga | Id | Nature | Said to mean | How it forms | Where the rule comes from |
| --- | --- | --- | --- | --- | --- |
| Budha-Aditya Yoga | `budha_aditya` | supportive | A clever, skilful mind and a good name | The Sun and Mercury are in the same sign | B. V. Raman, Three Hundred Important Combinations, number 24; Brihat Jataka, chapter 14, verse 1 |
| Chandra-Mangala Yoga | `chandra_mangala` | mixed | A gift for earning money, not always by fair means | The Moon and Mars are in the same sign | B. V. Raman, Three Hundred Important Combinations, number 6; Brihat Jataka, chapter 14, verse 2 |
| Guru-Mangala Yoga | `guru_mangala` | supportive | Leading a town or a community, and earning well | Mars and Jupiter are in the same sign | Brihat Jataka, chapter 14, verse 3 |

### Yogas made by where helpful and harsh planets sit

| Yoga | Id | Nature | Said to mean | How it forms | Where the rule comes from |
| --- | --- | --- | --- | --- | --- |
| Amala Yoga | `amala` | supportive | A kind, honest character and a good name | Only helpful planets are in the 10th house, or in the 10th sign from the Moon | Brihat Parashara Hora Shastra, chapter 36, verses 5-6; Phaladeepika, chapter 6, verse 19 |
| Shubha Kartari Yoga | `shubha_kartari` | supportive | Safety, good health, and a happy life | Houses 2 and 12 both hold planets, and all of them are helpful | Phaladeepika, chapter 6, verse 8 |
| Papa Kartari Yoga | `papa_kartari` | challenging | Pressure from all sides, money worries, and unhappiness | Houses 2 and 12 both hold planets, and all of them are harsh | Phaladeepika, chapter 6, verse 8 |
| Chatussagara Yoga | `chatussagara` | supportive | A good name that travels far, good health, and wealth | Houses 1, 4, 7 and 10 each hold at least one of the seven planets | B. V. Raman, Three Hundred Important Combinations, number 8 |
| Saraswati Yoga | `saraswati` | supportive | Learning, writing, and the arts, with respect and wealth | Mercury, Jupiter and Venus are all in houses 1, 2, 4, 5, 7, 9 or 10, with Jupiter in its own sign, its exaltation sign or a friend's sign | Phaladeepika, chapter 6, verse 26; B. V. Raman, Three Hundred Important Combinations, number 161 |

### Yogas made by house rulers

Each house is ruled by the planet that rules its sign. Houses 1, 4, 7 and 10 are the angles (kendra). Houses 1, 5 and 9 are the trines (trikona). Houses 6, 8 and 12 are the difficult houses (dusthana).

| Yoga | Id | Nature | Said to mean | How it forms | Where the rule comes from |
| --- | --- | --- | --- | --- | --- |
| Raja Yoga | `raja` | supportive | Authority, rank, and recognition | The ruler of an angle and the ruler of a trine are in one sign, or in each other's signs, or aspect each other | Brihat Parashara Hora Shastra, chapter 39, verses 33-37; Brihat Parashara Hora Shastra, chapter 41, verse 28 |
| Yogakaraka | `yogakaraka` | supportive | One planet that can bring both rank and good fortune | One planet rules both an angle (4, 7 or 10) and a trine (5 or 9) | Brihat Parashara Hora Shastra, chapter 34, verse 13 |
| Neecha Bhanga Raja Yoga | `neecha_bhanga` | supportive | A weakness that is made good, and a rise to a high position | A planet is in the sign where it is weakest (debilitated), and that weakness is cancelled. One of these is enough: the ruler of that sign is in the 1st, 4th, 7th or 10th from the rising sign or the Moon; the planet that is exalted in that sign is in one of those places; or an exalted planet shares the sign. The Moon is not counted from itself | Phaladeepika, chapter 7, verses 26-29; Jataka Parijata, chapter 7, verse 13 |
| Harsha Vipareeta Raja Yoga | `vipareeta_harsha` | supportive | Happiness, good fortune, and getting the better of rivals | The ruler of house 6 is in house 6, 8 or 12 | Phaladeepika, chapter 6, verse 57; B. V. Raman, Three Hundred Important Combinations, numbers 105-107 |
| Sarala Vipareeta Raja Yoga | `vipareeta_sarala` | supportive | Courage, learning, and finishing what one starts | The ruler of house 8 is in house 6, 8 or 12 | Phaladeepika, chapter 6, verse 57; B. V. Raman, Three Hundred Important Combinations, numbers 105-107 |
| Vimala Vipareeta Raja Yoga | `vipareeta_vimala` | supportive | Saving money, independence, and a good name | The ruler of house 12 is in house 6, 8 or 12 | Phaladeepika, chapter 6, verse 57; B. V. Raman, Three Hundred Important Combinations, numbers 105-107 |
| Maha Parivartana Yoga | `parivartana_maha` | supportive | Wealth, fine things, and influence | Two planets are in each other's signs, and neither is in house 3, 6, 8 or 12 | Phaladeepika, chapter 6, verse 32 |
| Khala Parivartana Yoga | `parivartana_khala` | mixed | Ups and downs: good fortune at some times, hardship at others | Two planets are in each other's signs, one of them in house 3 and neither in house 6, 8 or 12 | Phaladeepika, chapter 6, verse 32 |
| Dainya Parivartana Yoga | `parivartana_dainya` | challenging | Setbacks, half-finished plans, and trouble from rivals | Two planets are in each other's signs, and at least one is in house 6, 8 or 12 | Phaladeepika, chapter 6, verse 32 |
| Dhana Yoga | `dhana` | supportive | Earning money and building wealth | Two money-house rulers are in one sign or in each other's houses, or one is in the other's house. The pairs are houses 2 and 5, 2 and 9, 2 and 11, 5 and 11, and 9 and 11 | B. V. Raman, Three Hundred Important Combinations, number 133, notes |

### Rahu and Ketu

| Yoga | Id | Nature | Said to mean | How it forms | Where the rule comes from |
| --- | --- | --- | --- | --- | --- |
| Kala Sarpa Yoga (modern name) | `kala_sarpa` | challenging | Setbacks and delays, but also hard work that can lead to the top | All seven planets are on one side of the line between Rahu and Ketu | B. V. Raman, Three Hundred Important Combinations, Appendix I |

### The overall shape of the chart (Nabhasa yogas)

These look at all seven planets together, without Rahu and Ketu. "Fill houses 1 and 4" means every planet is in one of those houses and neither is empty. Every chart has at least one of these yogas.

| Yoga | Id | Nature | Said to mean | How it forms | Where the rule comes from |
| --- | --- | --- | --- | --- | --- |
| Gada Yoga | `gada` | supportive | Hard work that pays, and learning | The planets fill two neighbouring angles: 1 and 4, 4 and 7, 7 and 10, or 10 and 1 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Nabhasa Shakata Yoga | `nabhasa_shakata` | challenging | Hard work for little money, and few friends | The planets fill houses 1 and 7 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Vihaga Yoga | `vihaga` | mixed | Always being on the move, carrying messages, and quarrels | The planets fill houses 4 and 10 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Shringataka Yoga | `shringataka` | mixed | Liking a fight, with happiness and wealth | The planets fill houses 1, 5 and 9 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Hala Yoga | `hala` | challenging | Farm work, little money, and worry | The planets fill houses 2, 6 and 10, or 3, 7 and 11, or 4, 8 and 12 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Kamala Yoga | `kamala` | supportive | Wealth, a good character, and fame | The planets fill houses 1, 4, 7 and 10 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Vapi Yoga | `vapi` | supportive | Saving up wealth that lasts, and happiness | The planets fill houses 2, 5, 8 and 11, or 3, 6, 9 and 12 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Yupa Yoga | `yupa` | supportive | A spiritual life, religious duties, and respect | The planets fill houses 1 to 4 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Ishu Yoga | `ishu` | mixed | Rough trades, such as making weapons or guarding prisoners | The planets fill houses 4 to 7 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Shakti Yoga | `shakti` | challenging | Little money or success, but skill in a fight | The planets fill houses 7 to 10 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Danda Yoga | `danda` | challenging | Little money, being far from family, and serving others | The planets fill houses 10 to 1 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Nauka Yoga | `nauka` | mixed | Wealth, fame, and a living made from water, but being mean with money | The planets fill houses 1 to 7 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Koota Yoga | `koota` | challenging | Little money, cunning, and life in rough places | The planets fill houses 4 to 10 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Nabhasa Chhatra Yoga | `nabhasa_chhatra` | supportive | Kindness to one's own people, with the happiest years first and last | The planets fill houses 7 to 1 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Nabhasa Chapa Yoga | `nabhasa_chapa` | mixed | Secrets, wandering, and bad luck, but happy middle years | The planets fill houses 10 to 4 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Ardha Chandra Yoga | `ardha_chandra` | supportive | Leading others, being well liked, and wealth | The planets fill any other seven houses in a row | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Chakra Yoga | `chakra` | supportive | The highest rank, above other leaders | The planets fill houses 1, 3, 5, 7, 9 and 11 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Samudra Yoga | `samudra` | supportive | Great and lasting wealth, and being loved | The planets fill houses 2, 4, 6, 8, 10 and 12 | Brihat Parashara Hora Shastra, chapter 35, verses 9-15; Brihat Jataka, chapter 12, verses 4-9 |
| Rajju Yoga | `rajju` | mixed | Travel and earning far from home, with a hard streak | All seven planets are in movable signs (Aries, Cancer, Libra, Capricorn), in more than one of them, and no shape above fits | Brihat Parashara Hora Shastra, chapter 35, verse 7; Brihat Jataka, chapter 12, verse 2 |
| Nabhasa Musala Yoga | `nabhasa_musala` | supportive | Honour, wisdom, wealth, and a firm character | The same, in fixed signs (Taurus, Leo, Scorpio, Aquarius) | Brihat Parashara Hora Shastra, chapter 35, verse 7; Brihat Jataka, chapter 12, verse 2 |
| Nala Yoga | `nala` | supportive | Great skill, saving money, and helping family | The same, in dual signs (Gemini, Virgo, Sagittarius, Pisces) | Brihat Parashara Hora Shastra, chapter 35, verse 7; Brihat Jataka, chapter 12, verse 2 |
| Maala Yoga | `maala` | supportive | Happiness, good food, and comfort | Mercury, Jupiter and Venus hold three of houses 1, 4, 7 and 10, and the Sun, Mars and Saturn are in none of them | Brihat Parashara Hora Shastra, chapter 35, verse 8; Brihat Jataka, chapter 12, verse 2 |
| Nabhasa Sarpa Yoga | `nabhasa_sarpa` | challenging | Hardship, little money, and depending on others | The Sun, Mars and Saturn hold three of houses 1, 4, 7 and 10, and Mercury, Jupiter and Venus are in none of them | Brihat Parashara Hora Shastra, chapter 35, verse 8; Brihat Jataka, chapter 12, verse 2 |
| Gola Yoga | `gola` | challenging | Strength, but little money or learning, and sadness | No shape above fits, and the planets are in 1 sign | Brihat Parashara Hora Shastra, chapter 35, verses 16-17; Brihat Jataka, chapter 12, verse 10 |
| Yuga Yoga | `yuga` | challenging | Going against custom, little money, and being left out | No shape above fits, and the planets are in 2 signs | Brihat Parashara Hora Shastra, chapter 35, verses 16-17; Brihat Jataka, chapter 12, verse 10 |
| Shula Yoga | `shula` | mixed | Sharpness and courage, but little money | No shape above fits, and the planets are in 3 signs | Brihat Parashara Hora Shastra, chapter 35, verses 16-17; Brihat Jataka, chapter 12, verse 10 |
| Kedara Yoga | `kedara` | supportive | Being useful to many people, farming, and wealth | No shape above fits, and the planets are in 4 signs | Brihat Parashara Hora Shastra, chapter 35, verses 16-17; Brihat Jataka, chapter 12, verse 10 |
| Pasha Yoga | `pasha` | mixed | Skill at work and many helpers, but also being tied down | No shape above fits, and the planets are in 5 signs | Brihat Parashara Hora Shastra, chapter 35, verses 16-17; Brihat Jataka, chapter 12, verse 10 |
| Dama Yoga | `dama` | supportive | Helping others, and wealth earned honestly | No shape above fits, and the planets are in 6 signs | Brihat Parashara Hora Shastra, chapter 35, verses 16-17; Brihat Jataka, chapter 12, verse 10 |
| Veena Yoga | `veena` | supportive | Love of music and dance, skill, and leading others | No shape above fits, and the planets are in 7 signs | Brihat Parashara Hora Shastra, chapter 35, verses 16-17; Brihat Jataka, chapter 12, verse 10 |

## What cancels or softens a challenging yoga

For some challenging yogas, the books also say what takes the sting out. *Cancels* means the yoga then does not
count. *Softens* means it counts for less. AlmaMesh looks for these in your chart and shows them next to the yoga.

| Yoga | What weakens it | Effect | Where the rule comes from |
| --- | --- | --- | --- |
| Kemadruma Yoga | One of the five is in the same sign as the Moon | cancels | Brihat Parashara Hora Shastra, chapter 37, verses 11-13; Phaladeepika, chapter 6, verse 5; Brihat Jataka, chapter 13, verse 3 |
| Kemadruma Yoga | One of the five is in house 1, 4, 7 or 10 | cancels | Brihat Parashara Hora Shastra, chapter 37, verses 11-13; B. V. Raman, Three Hundred Important Combinations, number 5 |
| Kemadruma Yoga | One of the five is in the 4th, 7th or 10th sign from the Moon | cancels | Phaladeepika, chapter 6, verse 5; B. V. Raman, Three Hundred Important Combinations, number 5 |
| Kemadruma Yoga | The Moon itself is in house 1, 4, 7 or 10 | cancels | Phaladeepika, chapter 6, verse 5; Brihat Jataka, chapter 13, verse 3 |
| Papa Kartari Yoga | A helpful planet, or the ruler of the 1st house, is in the 1st house | softens | Phaladeepika, chapter 15, verse 1 |
| Papa Kartari Yoga | A helpful planet, or the ruler of the 1st house, aspects the 1st house | softens | Phaladeepika, chapter 15, verse 1 |
| Kala Sarpa Yoga | One of the seven planets is in the same sign as Rahu | cancels | B. V. Raman, Three Hundred Important Combinations, Appendix I |
| Kala Sarpa Yoga | One of the seven planets is in the same sign as Ketu | cancels | B. V. Raman, Three Hundred Important Combinations, Appendix I |
| Kala Sarpa Yoga | The rising sign is on the side that runs from Rahu to Ketu | softens | B. V. Raman, Three Hundred Important Combinations, Appendix I |

"The five" are Mars, Mercury, Jupiter, Venus and Saturn. For the other challenging yogas (Papa Vesi, Papa Vasi, Papa Ubhayachari, Dainya Parivartana, Nabhasa Shakata, Hala, Shakti, Danda, Koota, Nabhasa Sarpa, Gola
and Yuga) we found no such rule in these books.

These rules matter. In 4,000 made-up births, Kemadruma Yoga formed in 45 of every 100 charts, and something in the
chart cancelled it in nearly all of them.

## What we checked, entry by entry

Each row is one entry in the book. The third column says what became of it:

- **yes**: AlmaMesh looks for it, under the id given.
- **part of**: it is one way another yoga can form, so it shows up under that yoga.
- **left out**: a decision, with the reason.
- **not yet**: it could be added. A note says if something is missing first.
- **no yoga**: the verse introduces yogas, says what they bring or says how to judge them.

### B. V. Raman, Three Hundred Important Combinations

| No. | In the book | In AlmaMesh? | Id | Note |
| ---: | --- | --- | --- | --- |
| 1 | Gajakesari | yes | `gajakesari` | |
| 2 | Sunapha | yes | `sunapha` | |
| 3 | Anapha | yes | `anapha` | |
| 4 | Dhurdhura | yes | `durudhara` | |
| 5 | Kemadruma | yes | `kemadruma` | |
| 6 | Chandra Mangala | yes | `chandra_mangala` | |
| 7 | Adhi | yes | `adhi` | |
| 8 | Chatussagara | yes | `chatussagara` | |
| 9 | Vasumathi | not yet | |  |
| 10 | Rajalakshana | not yet | |  |
| 11 | Vanchana Chora Bheethi | not yet | | Two of its three forms use Gulika, which AlmaMesh does not compute |
| 12 | Sakata | not yet | |  |
| 13 | Amala | yes | `amala` | |
| 14 | Parvata | not yet | |  |
| 15 | Kahala | not yet | |  |
| 16 | Vesi | yes | `shubha_vesi`, `papa_vesi`, `vesi` | |
| 17 | Vasi | yes | `shubha_vasi`, `papa_vasi`, `vasi` | |
| 18 | Obhayachari | yes | `shubha_ubhayachari`, `papa_ubhayachari`, `ubhayachari` | |
| 19 | Hamsa | yes | `hamsa` | |
| 20 | Malavya | yes | `malavya` | |
| 21 | Sasa | yes | `sasa` | |
| 22 | Ruchaka | yes | `ruchaka` | |
| 23 | Bhadra | yes | `bhadra` | |
| 24 | Budha-Aditya | yes | `budha_aditya` | |
| 25 | Mahabhagya | left out | | Needs the person's sex, which AlmaMesh does not ask |
| 26 | Pushkala | not yet | | Asks for a "strong" planet without saying how to measure it |
| 27 | Lakshmi | not yet | |  |
| 28 | Gauri | not yet | |  |
| 29 | Bharathi | not yet | |  |
| 30 | Chapa | not yet | | Not the Chapa of no. 78 |
| 31 | Sreenatha | not yet | |  |
| 32-43 | Malika, from each of the twelve houses | part of | `nauka`, `koota`, `nabhasa_chhatra`, `nabhasa_chapa`, `ardha_chandra` | Seven planets in seven houses in a row is the same pattern as nos. 75 to 79 |
| 44 | Sankha | not yet | | Asks for a "strong" planet without saying how to measure it |
| 45 | Bheri | not yet | | Asks for a "strong" planet without saying how to measure it |
| 46 | Mridanga | not yet | | Asks for a "strong" planet without saying how to measure it |
| 47 | Parijatha | not yet | |  |
| 48 | Gaja | not yet | |  |
| 49 | Kalanidhi | not yet | |  |
| 50 | Amsavatara | not yet | |  |
| 51 | Harihara Brahma | not yet | |  |
| 52 | Kusuma | not yet | |  |
| 53 | Matsya | not yet | |  |
| 54 | Kurma | not yet | |  |
| 55 | Devendra | not yet | |  |
| 56 | Makuta | not yet | |  |
| 57 | Chandika | not yet | |  |
| 58 | Jaya | not yet | |  |
| 59 | Vidyut | not yet | |  |
| 60 | Gandharva | not yet | |  |
| 61 | Siva | not yet | |  |
| 62 | Vishnu | not yet | |  |
| 63 | Brahma | not yet | |  |
| 64 | Indra | not yet | |  |
| 65 | Ravi | not yet | |  |
| 66 | Garuda | not yet | |  |
| 67 | Go | not yet | |  |
| 68 | Gola, with a full Moon | left out | | Cannot happen: a full Moon is opposite the Sun, and Venus never is |
| 69 | Thrilochana | not yet | |  |
| 70 | Kulavardhana | left out | | Cannot happen as written: it puts Mercury and Venus five signs from the Sun |
| 71 | Yupa | yes | `yupa` | |
| 72 | Ishu | yes | `ishu` | |
| 73 | Sakti | yes | `shakti` | |
| 74 | Danda | yes | `danda` | |
| 75 | Nav | yes | `nauka` | |
| 76 | Kuta | yes | `koota` | |
| 77 | Chhatra | yes | `nabhasa_chhatra` | |
| 78 | Chapa | yes | `nabhasa_chapa` | |
| 79 | Ardha Chandra | yes | `ardha_chandra` | |
| 80 | Chakra | yes | `chakra` | |
| 81 | Gada | yes | `gada` | |
| 82 | Sakata, the shape | yes | `nabhasa_shakata` | Not the Sakata of no. 12 |
| 83 | Vihaga | yes | `vihaga` | |
| 84 | Vajra | left out | | Cannot happen: Mercury and Venus never get far enough from the Sun |
| 85 | Yava | left out | | Cannot happen: Mercury and Venus never get far enough from the Sun |
| 86 | Sringhataka | yes | `shringataka` | |
| 87 | Hala | yes | `hala` | |
| 88 | Kamala | yes | `kamala` | |
| 89 | Vapee | yes | `vapi` | |
| 90 | Samudra | yes | `samudra` | |
| 91 | Vallaki | yes | `veena` | |
| 92 | Damni | yes | `dama` | |
| 93 | Pasa | yes | `pasha` | |
| 94 | Kedara | yes | `kedara` | |
| 95 | Sula | yes | `shula` | |
| 96 | Yuga | yes | `yuga` | |
| 97 | Gola | yes | `gola` | |
| 98 | Rajju | yes | `rajju` | |
| 99 | Musala | yes | `nabhasa_musala` | |
| 100 | Nala | yes | `nala` | |
| 101 | Srik | yes | `maala` | |
| 102 | Sarpa | yes | `nabhasa_sarpa` | |
| 103 | Duryoga | not yet | |  |
| 104 | Daridra | not yet | |  |
| 105 | Harsha | yes | `vipareeta_harsha` | |
| 106 | Sarala | yes | `vipareeta_sarala` | |
| 107 | Vimala | yes | `vipareeta_vimala` | |
| 108 | Sareera Soukhya | left out | | Too common to mean anything: it forms in 65% of charts |
| 109 | Dehapushti | not yet | |  |
| 110 | Dehakashta | not yet | |  |
| 111 | Rogagrastha | left out | | About illness or a disability |
| 112-113 | Krisanga | left out | | Comments on someone's body or looks |
| 114-116 | Dehasthoulya | left out | | Comments on someone's body or looks |
| 117 | Sada Sanchara | left out | | Too common to mean anything: it forms in 51% of charts |
| 118-122 | Dhana, the 5th ruler at home | not yet | |  |
| 123-128 | Dhana, the 1st ruler at home | not yet | |  |
| 129 | Bahudravyarjana | not yet | |  |
| 130 | Swaveeryaddhana, first form | not yet | | Uses a planet's standing across ten divisional charts, not built yet |
| 131 | Swaveeryaddhana, second form | not yet | | Asks for a "strong" planet without saying how to measure it |
| 132 | Swaveeryaddhana, third form | left out | | Too common to mean anything: it forms in 55% of charts |
| 133 | Madhya Vayasi Dhana | not yet | | Asks for a "strong" planet without saying how to measure it |
| 134 | Anthya Vayasi Dhana | not yet | | Asks for a "strong" planet without saying how to measure it |
| 135 | Balya Dhana | not yet | |  |
| 136 | Bhratrumooladdhanaprapti, first form | not yet | |  |
| 137 | Bhratrumooladdhanaprapti, second form | not yet | | Uses a planet's standing across ten divisional charts, not built yet |
| 138 | Matrumooladdhana | not yet | |  |
| 139 | Putramooladdhana | not yet | | Uses a planet's standing across ten divisional charts, not built yet |
| 140 | Satrumooladdhana | not yet | | Uses a planet's standing across ten divisional charts, not built yet |
| 141 | Kalatramooladdhana | not yet | | Asks for a "strong" planet without saying how to measure it |
| 142 | Amaranantha Dhana | not yet | | The text does not say exactly which positions count |
| 143 | Ayatnadhanalabha | part of | `parivartana_maha` | The rulers of houses 1 and 2 in each other's signs |
| 144-153 | Daridra, ten forms | not yet | |  |
| 154 | Yukthi Samanwithavagmi, first form | not yet | |  |
| 155 | Yukthi Samanwithavagmi, second form | not yet | | Uses a planet's standing across ten divisional charts, not built yet |
| 156 | Parihasaka | not yet | | Uses a planet's standing across ten divisional charts, not built yet |
| 157 | Asatyavadi | not yet | | The text does not say exactly which positions count |
| 158 | Jada | not yet | |  |
| 159 | Bhaskara | not yet | |  |
| 160 | Marud | not yet | |  |
| 161 | Saraswathi | yes | `saraswati` | |
| 162 | Budha | not yet | |  |
| 163 | Mooka | left out | | About illness or a disability |
| 164 | Netranasa | left out | | About illness or a disability |
| 165 | Andha | left out | | About illness or a disability |
| 166-167 | Sumukha | left out | | Comments on someone's body or looks |
| 168-169 | Durmukha | left out | | Comments on someone's body or looks |
| 170 | Bhojana Soukhya | not yet | | Uses a planet's standing across ten divisional charts, not built yet |
| 171 | Annadana | not yet | | Uses a planet's standing across ten divisional charts, not built yet |
| 172 | Parannabhojana | not yet | |  |
| 173 | Sraddhannabhuktha | left out | | About eating food from funeral rites, a custom most readers do not share |
| 174 | Sarpaganda | left out | | About violence or injury |
| 175 | Vakchalana | left out | | About illness or a disability |
| 176 | Vishaprayoga | left out | | About violence or injury |
| 177 | Bhratruvriddhi | not yet | | Asks for a "strong" planet without saying how to measure it |
| 178 | Sodaranasa | left out | | About death, or how long someone lives |
| 179 | Ekabhagini | left out | | Claims to count brothers and sisters |
| 180 | Dwadasa Sahodara | left out | | Claims to count brothers and sisters |
| 181 | Sapthasankhya Sahodara | left out | | Claims to count brothers and sisters |
| 182 | Parakrama | not yet | |  |
| 183 | Yuddha Praveena | not yet | | The text does not say exactly which positions count |
| 184 | Yuddhatpoorvadridhachitta | not yet | |  |
| 185 | Yuddhatpaschaddrudha | not yet | | Uses the 60-part division of a sign, not built yet |
| 186 | Satkathadisravana | not yet | |  |
| 187 | Uttama Griha | not yet | |  |
| 188 | Vichitra Saudha Prakara | not yet | |  |
| 189-190 | Ayatna Griha Prapta | not yet | |  |
| 191-192 | Grihanasa | not yet | |  |
| 193 | Bandhu Pujya, first form | not yet | |  |
| 194 | Bandhu Pujya, second form | left out | | Too common to mean anything: it forms in 51% of charts |
| 195 | Bandhubhisthyaktha | left out | | Too common to mean anything: it forms in 62% of charts |
| 196-197 | Matrudeerghayur | left out | | About death, or how long someone lives |
| 198-199 | Matrunasa | left out | | About death, or how long someone lives |
| 200 | Matrugami | left out | | Accuses someone of sexual misconduct |
| 201 | Sahodareesangama | left out | | Accuses someone of sexual misconduct |
| 202-203 | Kapata, first two forms | not yet | |  |
| 204 | Kapata, third form | not yet | | Uses Gulika or Mandi, which AlmaMesh does not compute |
| 205 | Nishkapata, first form | left out | | Too common to mean anything: it forms in 72% of charts |
| 206 | Nishkapata, second form | not yet | |  |
| 207 | Matru Satrutwa | not yet | |  |
| 208 | Matru Sneha | left out | | Too common to mean anything: it forms in 96% of charts |
| 209-210 | Vahana | not yet | |  |
| 211 | Anapathya | left out | | About losing children, having none, how many or when |
| 212-215 | Sarpasapa | left out | | About losing children, having none, how many or when |
| 216 | Pitrusapa Sutakshaya | left out | | About losing children, having none, how many or when |
| 217 | Matrusapa Sutakshaya | left out | | About losing children, having none, how many or when |
| 218 | Bhratrusapa Sutakshaya | left out | | About losing children, having none, how many or when |
| 219 | Pretasapa | left out | | About losing children, having none, how many or when |
| 220-221 | Bahuputra | left out | | About losing children, having none, how many or when |
| 222-223 | Dattaputra | left out | | About losing children, having none, how many or when |
| 224 | Aputra | left out | | About losing children, having none, how many or when |
| 225 | Ekaputra | left out | | About losing children, having none, how many or when |
| 226 | Suputra | not yet | | The text does not say exactly which positions count |
| 227-228 | Kalanirdesat Putra | left out | | About losing children, having none, how many or when |
| 229-230 | Kalanirdesat Putranasa | left out | | About losing children, having none, how many or when |
| 231 | Buddhimaturya | not yet | |  |
| 232 | Theevrabuddhi | not yet | |  |
| 233 | Buddhi Jada | not yet | |  |
| 234 | Thrikalagnana | not yet | | Uses a planet's standing across ten divisional charts, not built yet |
| 235 | Putra Sukha | not yet | |  |
| 236 | Jara | left out | | Accuses someone of sexual misconduct |
| 237 | Jarajaputra | left out | | Accuses someone of sexual misconduct |
| 238 | Bahu Stree | left out | | Accuses someone of sexual misconduct |
| 239 | Satkalatra | left out | | Too common to mean anything: it forms in 67% of charts |
| 240 | Bhaga Chumbana | left out | | Accuses someone of sexual misconduct |
| 241 | Bhagya | not yet | | Asks for a "strong" planet without saying how to measure it |
| 242 | Jananatpurvam Pitru Marana | left out | | About death, or how long someone lives |
| 243 | Dhatrutwa | not yet | |  |
| 244 | Apakeerti | not yet | |  |
| 245 | Raja, three planets at home in the angles | not yet | |  |
| 246 | Raja, a weak planet turned round | not yet | | The text does not say exactly which positions count |
| 247 | Raja, two or more planets in their best direction | not yet | |  |
| 248 | Raja, Aquarius rising with Venus | not yet | | Uses the 60-part division of a sign, not built yet |
| 249 | Raja, Moon, Jupiter, Venus and Saturn | not yet | |  |
| 250 | Raja, a cancelled weakness | part of | `neecha_bhanga` | |
| 251 | Raja, the Moon aspected by Jupiter | not yet | | Asks for a "strong" planet without saying how to measure it |
| 252 | Raja, weak in the sign and exalted in the navamsa | not yet | |  |
| 253 | Raja, Jupiter rising and Mercury in an angle | not yet | |  |
| 254 | Raja, Saturn strong in an angle or trine | not yet | |  |
| 255 | Raja, Moon with Mars and Rahu in the 5th | not yet | |  |
| 256 | Raja, the 10th ruler in the 9th | not yet | | Uses a planet's standing across ten divisional charts, not built yet |
| 257 | Raja, Jupiter in the 5th | not yet | |  |
| 258 | Raja, the ruler of the Moon's navamsa | left out | | Too common to mean anything: it forms in 75% of charts |
| 259 | Raja, Taurus rising with the Moon | not yet | |  |
| 260 | Raja, a movable sign rising | not yet | |  |
| 261 | Raja, Rahu and Saturn in the 10th | not yet | |  |
| 262 | Raja, Jupiter ruling the 2nd, 5th or 11th | not yet | |  |
| 263 | Raja, a helpful planet in the 9th | not yet | |  |
| 264 | Galakarna | left out | | About illness or a disability |
| 265 | Vrana | left out | | About illness or a disability |
| 266 | Sisnavyadhi | left out | | About illness or a disability |
| 267 | Kalatrashanda | left out | | About illness or a disability |
| 268-269 | Kushtaroga | left out | | About illness or a disability |
| 270 | Kshayaroga | left out | | About illness or a disability |
| 271 | Bandhana | not yet | |  |
| 272 | Karascheda | left out | | About violence or injury |
| 273 | Sirachcheda | left out | | About violence or injury |
| 274 | Durmarana | left out | | About death, or how long someone lives |
| 275 | Yuddhe Marana | left out | | About death, or how long someone lives |
| 276-277 | Sanghataka Marana | left out | | About death, or how long someone lives |
| 278 | Peenasaroga | left out | | About illness or a disability |
| 279 | Pittaroga | left out | | About illness or a disability |
| 280 | Vikalangapatni | left out | | About illness or a disability |
| 281 | Putrakalatraheena | left out | | About losing children, having none, how many or when |
| 282 | Bharyasahavyabhichara | left out | | Accuses someone of sexual misconduct |
| 283 | Vamsacheda | left out | | About losing children, having none, how many or when |
| 284 | Guhyaroga | left out | | About illness or a disability |
| 285 | Angaheena | left out | | About illness or a disability |
| 286 | Swetakushta | left out | | About illness or a disability |
| 287 | Pisacha Grastha | left out | | Says a person is attacked by spirits |
| 288-289 | Andha | left out | | About illness or a disability |
| 290 | Vatharoga | left out | | About illness or a disability |
| 291-294 | Matibhramana | left out | | About illness or a disability |
| 295 | Khalwata | left out | | Comments on someone's body or looks |
| 296 | Nishturabhashi | not yet | |  |
| 297 | Rajabhrashta | not yet | | Uses the Arudha, Karakamsa or special rising points, which AlmaMesh does not compute |
| 298-299 | Raja Yoga Bhanga, what cancels a Raja Yoga | not yet | |  |
| 300 | Gohanta | left out | | Says the person becomes a butcher, which today is simply a job |

### Brihat Parashara Hora Shastra, chapter 35: the shape yogas

| Verse | In the book | In AlmaMesh? | Id | Note |
| ---: | --- | --- | --- | --- |
| 1-6 | Introduction and the names of the 32 yogas | no yoga | |  |
| 7 | Rajju | yes | `rajju` | |
| 7 | Musala | yes | `nabhasa_musala` | |
| 7 | Nala | yes | `nala` | |
| 8 | Maala | yes | `maala` | |
| 8 | Sarpa | yes | `nabhasa_sarpa` | |
| 9-11 | Gada | yes | `gada` | |
| 9-11 | Sakata | yes | `nabhasa_shakata` | |
| 9-11 | Vihaga | yes | `vihaga` | |
| 9-11 | Sringataka | yes | `shringataka` | |
| 9-11 | Hala | yes | `hala` | |
| 9-11 | Vajra | left out | | Cannot happen: Mercury and Venus never get far enough from the Sun |
| 9-11 | Yava | left out | | Cannot happen: Mercury and Venus never get far enough from the Sun |
| 12 | Kamala | yes | `kamala` | |
| 12 | Vapi | yes | `vapi` | |
| 13 | Yupa | yes | `yupa` | |
| 13 | Sara | yes | `ishu` | Ishu and Sara both mean arrow |
| 13 | Sakthi | yes | `shakti` | |
| 13 | Danda | yes | `danda` | |
| 14 | Nauka | yes | `nauka` | |
| 14 | Koota | yes | `koota` | |
| 14 | Chatra | yes | `nabhasa_chhatra` | |
| 14 | Chapa | yes | `nabhasa_chapa` | |
| 14 | Ardha Chandra | yes | `ardha_chandra` | Named here; the rule itself is in Brihat Jataka, chapter 12, verse 8, and is Raman's number 79 |
| 15 | Chakra | yes | `chakra` | |
| 15 | Samudra | yes | `samudra` | |
| 16-17 | Veena | yes | `veena` | |
| 16-17 | Dama | yes | `dama` | |
| 16-17 | Paasa | yes | `pasha` | |
| 16-17 | Kedara | yes | `kedara` | |
| 16-17 | Soola | yes | `shula` | |
| 16-17 | Yuga | yes | `yuga` | |
| 16-17 | Gola | yes | `gola` | |
| 18-49 | What each one was said to bring | no yoga | |  |
| 50 | These yogas are felt in every period of life | no yoga | | AlmaMesh gives them no dates for this reason |

### Brihat Parashara Hora Shastra, chapter 36: many other yogas

| Verse | In the book | In AlmaMesh? | Id | Note |
| ---: | --- | --- | --- | --- |
| 1-2 | Subha: a helpful planet in the 1st house | not yet | |  |
| 1-2 | Asubha: a harsh planet in the 1st house | not yet | |  |
| 1-2 | Subha: helpful planets in both the 2nd and the 12th | part of | `shubha_kartari` | |
| 1-2 | Asubha: harsh planets in both the 2nd and the 12th | part of | `papa_kartari` | |
| 3-4 | Gajakesari, counted from the Moon | part of | `gajakesari` | AlmaMesh uses the wider, better-known rule. This one also asks for a helpful planet with Jupiter or aspecting it |
| 3-4 | Gajakesari, counted from the rising sign | not yet | |  |
| 5-6 | Amala | yes | `amala` | |
| 7-8 | Parvata | not yet | |  |
| 9-10 | Kahala | not yet | |  |
| 11-12 | Chamara | not yet | |  |
| 13-14 | Sankha | not yet | | Asks for a "strong" planet without saying how to measure it |
| 15-16 | Bheri | not yet | | Asks for a "strong" planet without saying how to measure it |
| 17 | Mridanga | not yet | | Asks for a "strong" planet without saying how to measure it |
| 18 | Srinatha | not yet | |  |
| 19-20 | Sarada | not yet | |  |
| 21-22 | Matsya | not yet | |  |
| 23-24 | Koorma | not yet | |  |
| 25-26 | Khadga | not yet | |  |
| 27-28 | Lakshmi | not yet | |  |
| 29-30 | Kusuma | not yet | |  |
| 31-32 | Kalanidhi | not yet | |  |
| 33-34 | Kalpadruma, also called Parijata | not yet | |  |
| 35-36 | Hari | not yet | |  |
| 35-36 | Hara | not yet | |  |
| 35-36 | Brahma | not yet | |  |
| 37 | Lagnadhi | not yet | |  |
| 38-39 | What the rising sign's ruler brings by divisional standing | no yoga | |  |

### Brihat Parashara Hora Shastra, chapter 37: yogas of the Moon

| Verse | In the book | In AlmaMesh? | Id | Note |
| ---: | --- | --- | --- | --- |
| 1 | The Moon's distance from the Sun | not yet | |  |
| 2-4 | The Moon in its own or a friend's navamsa, aspected by Jupiter by day or Venus by night | not yet | |  |
| 5 | Adhi | yes | `adhi` | |
| 6 | Dhana: helpful planets in the 3rd, 6th, 10th and 11th from the Moon | not yet | |  |
| 7-10 | Sunapha | yes | `sunapha` | |
| 7-10 | Anapha | yes | `anapha` | |
| 7-10 | Duradhara | yes | `durudhara` | |
| 11-13 | Kemadruma | yes | `kemadruma` | |

### Brihat Parashara Hora Shastra, chapter 38: yogas of the Sun

| Verse | In the book | In AlmaMesh? | Id | Note |
| ---: | --- | --- | --- | --- |
| 1 | Vesi | yes | `shubha_vesi`, `papa_vesi`, `vesi` | |
| 1 | Vosi | yes | `shubha_vasi`, `papa_vasi`, `vasi` | |
| 1 | Ubhayachari | yes | `shubha_ubhayachari`, `papa_ubhayachari`, `ubhayachari` | |
| 2-3 | What each one was said to bring | no yoga | |  |
| 4 | Helpful planets bring the good results, harsh planets the opposite | no yoga | | Why AlmaMesh gives each of the three a Shubha and a Papa form |

### Brihat Parashara Hora Shastra, chapter 39: Raja yogas

| Verse | In the book | In AlmaMesh? | Id | Note |
| ---: | --- | --- | --- | --- |
| 1-2 | Introduction | no yoga | |  |
| 3-5 | Judge these from the Karakamsa and the rising sign | no yoga | |  |
| 6-7 | Maha Raja: the 1st and 5th rulers in each other's signs | part of | `raja`, `parivartana_maha` | |
| 6-7 | Maha Raja: the soul and child significators | not yet | | Uses the Jaimini significators (planets ranked by degree), not built yet |
| 8 | The 1st ruler and the soul significator in house 1, 5 or 7 | not yet | | Uses the Jaimini significators (planets ranked by degree), not built yet |
| 9-10 | Helpful planets in the 2nd, 4th and 5th from the 1st ruler | not yet | |  |
| 9-10 | Harsh planets in the 3rd and 6th from the 1st ruler | not yet | |  |
| 11 | Venus with Jupiter or the Moon at the Karakamsa | not yet | | Uses the Arudha, Karakamsa or special rising points, which AlmaMesh does not compute |
| 12 | Any one planet aspecting the rising sign | left out | | Too common to mean anything: it forms in 67% of charts |
| 13-14 | One planet linked to all six divisions of the rising sign | not yet | |  |
| 15 | Exalted planets in three rising points | not yet | | Uses the Arudha, Karakamsa or special rising points, which AlmaMesh does not compute |
| 16 | The Moon and a helpful planet in the Arudha | not yet | | Uses the Arudha, Karakamsa or special rising points, which AlmaMesh does not compute |
| 17 | Helpful planets in houses 1, 2 and 4 and a harsh one in house 3 | not yet | |  |
| 18 | The Moon, Jupiter, Venus or Mercury exalted in house 2 | not yet | |  |
| 19 | Weak planets in houses 3, 6 and 8 and a strong 1st ruler | not yet | |  |
| 20 | Weak rulers of 6, 8 and 12 and a strong 1st ruler | not yet | |  |
| 21 | The 10th ruler at home or exalted, aspecting the rising sign | not yet | |  |
| 21 | Helpful planets in the angles | not yet | |  |
| 22 | The soul significator in a helpful planet's sign | not yet | | Uses the Jaimini significators (planets ranked by degree), not built yet |
| 23 | The Arudha of houses 1 and 7 | not yet | | Uses the Arudha, Karakamsa or special rising points, which AlmaMesh does not compute |
| 24 | Exalted planets aspecting the special rising points | not yet | | Uses the Arudha, Karakamsa or special rising points, which AlmaMesh does not compute |
| 25 | One planet aspecting the special rising points | not yet | | Uses the Arudha, Karakamsa or special rising points, which AlmaMesh does not compute |
| 26-27 | An exalted planet, Jupiter or Venus in the Arudha | not yet | | Uses the Arudha, Karakamsa or special rising points, which AlmaMesh does not compute |
| 28 | A debilitated ruler of 6, 8 or 12 aspecting the rising sign | not yet | |  |
| 29-31 | Venus aspecting the 11th from the Arudha | not yet | | Uses the Arudha, Karakamsa or special rising points, which AlmaMesh does not compute |
| 29-31 | A debilitated planet in house 3, 6, 8 or 11 aspecting the rising sign | not yet | |  |
| 32 | Introduction | no yoga | |  |
| 33-34 | The 5th and 9th rulers together or aspecting each other | not yet | |  |
| 35 | The 4th and 10th rulers in each other's houses, aspected by the 5th and 9th rulers | not yet | |  |
| 36 | The rulers of 1, 4, 5 and 10 together in house 9 | part of | `raja` | |
| 37 | The 4th or 10th ruler with the 5th or 9th ruler | part of | `raja` | |
| 38 | The 5th ruler with the 1st ruler in an angle | part of | `raja` | |
| 38 | The 5th ruler with the 9th ruler in an angle | not yet | |  |
| 39 | Jupiter at home in house 9 with Venus or the 5th ruler | not yet | |  |
| 40 | Birth within an hour of midday or midnight | left out | | About the hour of birth, not a pattern of planets |
| 41 | The Moon and Venus 3rd and 11th from each other, or aspecting each other | not yet | |  |
| 42 | The Moon in the same sign in the navamsa, aspected by four planets | not yet | |  |
| 43 | The rising degree of good standing, aspected by four planets | not yet | | Uses a planet's standing across ten divisional charts, not built yet |
| 44 | One to three exalted planets | not yet | |  |
| 45 | Four or five planets exalted or in their best sign | not yet | |  |
| 46 | Six exalted planets | not yet | |  |
| 47 | Jupiter, Venus or Mercury exalted, with a helpful planet in an angle | not yet | |  |
| 48 | All helpful planets in the angles and all harsh ones in 3, 6 and 11 | not yet | |  |

### Brihat Parashara Hora Shastra, chapter 40: royal association

| Verse | In the book | In AlmaMesh? | Id | Note |
| ---: | --- | --- | --- | --- |
| 1 | The minister significator linked to the 10th ruler | not yet | | Uses the Jaimini significators (planets ranked by degree), not built yet |
| 2 | Houses 10 and 11 free of harsh planets, the 11th ruler aspecting its house | not yet | |  |
| 3 | The minister significator with the soul significator's ruler | not yet | | Uses the Jaimini significators (planets ranked by degree), not built yet |
| 4 | The minister significator strong | not yet | | Uses the Jaimini significators (planets ranked by degree), not built yet |
| 5 | The minister significator in house 1, 5 or 9 | not yet | | Uses the Jaimini significators (planets ranked by degree), not built yet |
| 6 | The soul or minister significator in an angle or trine | not yet | | Uses the Jaimini significators (planets ranked by degree), not built yet |
| 7 | Harsh planets in houses 3 and 6 | not yet | |  |
| 8 | The soul significator well placed and aspected by the 9th ruler | not yet | | Uses the Jaimini significators (planets ranked by degree), not built yet |
| 9 | The Moon's ruler as soul significator in house 1 | not yet | | Uses the Jaimini significators (planets ranked by degree), not built yet |
| 10 | The soul significator in house 5, 7, 9 or 10 with a helpful planet | not yet | | Uses the Jaimini significators (planets ranked by degree), not built yet |
| 11 | The Arudha of house 9, or the soul significator in house 9 | not yet | | Uses the Arudha, Karakamsa or special rising points, which AlmaMesh does not compute |
| 12 | The 11th ruler at home, and the soul significator with a helpful planet | not yet | | Uses the Jaimini significators (planets ranked by degree), not built yet |
| 13 | The 10th and 1st rulers in each other's signs | part of | `raja`, `parivartana_maha` | |
| 14 | Venus and the Moon in the 4th from the Karakamsa | not yet | | Uses the Arudha, Karakamsa or special rising points, which AlmaMesh does not compute |
| 15 | The 1st ruler with the 5th ruler in an angle or trine | part of | `raja` | |

### Brihat Parashara Hora Shastra, chapter 41: wealth

| Verse | In the book | In AlmaMesh? | Id | Note |
| ---: | --- | --- | --- | --- |
| 1 | Introduction | no yoga | |  |
| 2 | Venus at home in house 5, Mars in house 11 | not yet | |  |
| 3 | Mercury at home in house 5; the Moon, Mars and Jupiter in house 11 | not yet | |  |
| 4 | The Sun at home in house 5; Saturn, the Moon and Jupiter in house 11 | not yet | |  |
| 5 | Saturn at home in house 5; the Sun and Moon in house 11 | not yet | |  |
| 6 | Jupiter at home in house 5, Mercury in house 11 | not yet | |  |
| 7 | Mars at home in house 5, Venus in house 11 | not yet | |  |
| 8 | The Moon at home in house 5, Saturn in house 11 | not yet | |  |
| 9 | The Sun at home in house 1 with Mars and Jupiter | not yet | |  |
| 10 | The Moon at home in house 1 with Mercury and Jupiter | not yet | |  |
| 11 | Mars at home in house 1 with Mercury, Venus and Saturn | not yet | |  |
| 12 | Mercury at home in house 1 with Saturn and Jupiter | not yet | |  |
| 13 | Jupiter at home in house 1 with Mercury and Mars | not yet | |  |
| 14 | Venus at home in house 1 with Saturn and Mercury | not yet | |  |
| 15 | Saturn at home in house 1 with Mars and Jupiter | not yet | |  |
| 16-17 | The 5th and 9th rulers give wealth in their periods; judge by strength | no yoga | |  |
| 18-27 | What the rulers of the angles, 5 and 9 bring by divisional standing | no yoga | |  |
| 28 | Raja: the ruler of an angle linked with the ruler of a trine | yes | `raja` | |
| 29-34 | How divisional standing grades that Raja Yoga | no yoga | |  |

### Brihat Parashara Hora Shastra, chapter 42: penury

| Verse | In the book | In AlmaMesh? | Id | Note |
| ---: | --- | --- | --- | --- |
| 1 | Introduction | no yoga | |  |
| 2 | The 1st and 12th rulers in each other's houses, with a maraka ruler | not yet | |  |
| 3 | The 1st and 6th rulers in each other's houses, with a maraka ruler | not yet | |  |
| 4 | Ketu with the rising sign or the Moon, the 1st ruler in house 8 | not yet | |  |
| 5 | The 1st ruler with a harsh planet in 6, 8 or 12, the 2nd ruler badly placed | not yet | |  |
| 6 | The 1st ruler with the ruler of 6, 8 or 12 or with Saturn, no helpful aspect | not yet | |  |
| 7 | The 5th and 9th rulers in houses 6 and 12, aspected by maraka rulers | not yet | |  |
| 8 | Harsh planets in house 1 linked to maraka rulers | not yet | |  |
| 9 | The rulers' own rulers in 6, 8 and 12 with harsh planets | not yet | |  |
| 10 | The ruler of the Moon's navamsa with a maraka ruler or in its house | not yet | |  |
| 11 | The rulers of the rising sign and the rising navamsa linked to maraka rulers | not yet | |  |
| 12 | Helpful planets in bad houses and harsh planets in good ones | not yet | |  |
| 13 | A planet with the ruler of 6, 8 or 12 and no aspect from a trine ruler | not yet | |  |
| 14 | The 8th or 12th aspected by the 1st ruler and the soul significator's navamsa ruler | not yet | |  |
| 15 | House 12 aspected by the 1st ruler | not yet | |  |
| 16-18 | Mars and Saturn in house 2, unless Mercury aspects them | not yet | |  |
| 16-18 | The Sun in house 2 aspected by Saturn | not yet | |  |
| 16-18 | Saturn in house 2 aspected by the Sun | not yet | |  |

### Phaladeepika, chapter 6

| Verse | In the book | In AlmaMesh? | Id | Note |
| ---: | --- | --- | --- | --- |
| 1 | Ruchaka | yes | `ruchaka` | |
| 1 | Bhadra | yes | `bhadra` | |
| 1 | Hamsa | yes | `hamsa` | |
| 1 | Malavya | yes | `malavya` | |
| 1 | Sasa | yes | `sasa` | |
| 2-3 | What they were said to bring | no yoga | |  |
| 4 | The same five yogas counted from the Moon | not yet | |  |
| 5 | Sunapha | yes | `sunapha` | |
| 5 | Anapha | yes | `anapha` | |
| 5 | Durudhura | yes | `durudhara` | |
| 5 | Kemadruma | yes | `kemadruma` | |
| 5 | What cancels Kemadruma | yes | `kemadruma` | Shown next to the yoga |
| 6-7 | What they were said to bring | no yoga | |  |
| 8 | Vesi, helpful and harsh forms | yes | `shubha_vesi`, `papa_vesi` | With both kinds of planets, the plain `vesi` |
| 8 | Vasi, helpful and harsh forms | yes | `shubha_vasi`, `papa_vasi` | With both kinds of planets, the plain `vasi` |
| 8 | Ubhayachari, helpful and harsh forms | yes | `shubha_ubhayachari`, `papa_ubhayachari` | With both kinds of planets, the plain `ubhayachari` |
| 8 | Subhakartari | yes | `shubha_kartari` | |
| 8 | Papakartari | yes | `papa_kartari` | |
| 8 | Susubha | not yet | |  |
| 9-13 | What they were said to bring | no yoga | |  |
| 14 | Mahabhagya | left out | | Needs the person's sex, which AlmaMesh does not ask |
| 14 | Kesari | yes | `gajakesari` | |
| 14 | Sakata | not yet | |  |
| 14 | Adhama, Sama and Varishtha | not yet | |  |
| 15-18 | What they were said to bring | no yoga | |  |
| 19 | Vasumat | not yet | |  |
| 19 | Amala | yes | `amala` | |
| 19 | Pushkala | not yet | | Asks for a "strong" planet without saying how to measure it |
| 20 | What they were said to bring | no yoga | |  |
| 21 | Subhamala | not yet | |  |
| 21 | Asubhamala | not yet | |  |
| 21 | Lakshmi | not yet | |  |
| 21 | Gauri | not yet | |  |
| 22-25 | What they were said to bring | no yoga | |  |
| 26 | Saraswati | yes | `saraswati` | |
| 27 | What it was said to bring | no yoga | |  |
| 28 | Srikantha | not yet | |  |
| 28 | Srinatha | not yet | |  |
| 28 | Virinchi | not yet | |  |
| 29-31 | What they were said to bring | no yoga | |  |
| 32 | Dainya exchange | yes | `parivartana_dainya` | |
| 32 | Khala exchange | yes | `parivartana_khala` | |
| 32 | Maha exchange | yes | `parivartana_maha` | |
| 33-34 | What they were said to bring | no yoga | |  |
| 35 | Kahala | not yet | |  |
| 35 | Parvata | not yet | |  |
| 36 | What they were said to bring | no yoga | |  |
| 37 | Raja: the 9th and 10th rulers together in a good house | part of | `raja` | |
| 37 | Sankha: the rulers of an angle and a trine together in a good house | part of | `raja` | |
| 38 | What they were said to bring | no yoga | |  |
| 39 | Veena | yes | `veena` | |
| 39 | Dama | yes | `dama` | |
| 39 | Pasa | yes | `pasha` | |
| 39 | Kedara | yes | `kedara` | |
| 39 | Sula | yes | `shula` | |
| 39 | Yuga | yes | `yuga` | |
| 39 | Gola | yes | `gola` | |
| 40-41 | What they were said to bring | no yoga | |  |
| 42 | Adhi, from the Moon | yes | `adhi` | |
| 42 | Adhi, from the rising sign | not yet | |  |
| 43 | What it was said to bring | no yoga | |  |
| 44 | Chamara | not yet | |  |
| 44 | Dhenu | not yet | |  |
| 44 | Saurya | not yet | |  |
| 44 | Jaladhi | not yet | |  |
| 44 | Chhatra | not yet | |  |
| 44 | Astra | not yet | |  |
| 44 | Kama | not yet | |  |
| 44 | Asura | not yet | |  |
| 44 | Bhagya | not yet | |  |
| 44 | Khyati | not yet | |  |
| 44 | Suparijata | not yet | |  |
| 44 | Musala | not yet | |  |
| 45-56 | What they were said to bring | no yoga | |  |
| 57 | Avayoga | not yet | |  |
| 57 | Nisswa | not yet | |  |
| 57 | Mriti | not yet | |  |
| 57 | Kuhu | not yet | |  |
| 57 | Pamara | not yet | |  |
| 57 | Harsha | yes | `vipareeta_harsha` | |
| 57 | Dushkriti | not yet | |  |
| 57 | Sarala | yes | `vipareeta_sarala` | |
| 57 | Nirbhagya | not yet | |  |
| 57 | Duryoga | not yet | |  |
| 57 | Daridra | not yet | |  |
| 57 | Vimala | yes | `vipareeta_vimala` | |
| 58-69 | What they were said to bring | no yoga | |  |
| 70 | The difficult rulers strong, the good rulers weak | not yet | |  |
| 70 | The good rulers strong, the difficult rulers weak | not yet | |  |
